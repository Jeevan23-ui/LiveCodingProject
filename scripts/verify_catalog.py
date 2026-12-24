"""Check trusted seed solutions and drivers from verify_workflow's new, disposable database."""
import json
import subprocess
import sys


def fibonacci(n):
    a, b = 0, 1
    for _ in range(n):
        a, b = b, a + b
    return a


def brackets(text):
    stack = []
    for symbol in text:
        if symbol in "([{":
            stack.append(symbol)
        elif not stack or stack.pop() != {")": "(", "]": "[", "}": "{"}[symbol]:
            return 0
    return int(not stack)


def longest_run(values):
    left = zeros = best = 0
    for right, bit in enumerate(values):
        zeros += bit == 0
        while zeros > 1:
            zeros -= values[left] == 0
            left += 1
        best = max(best, right - left + 1)
    return best


def rewards(values):
    before = current = 0
    for value in values:
        before, current = current, max(current, before + value)
    return current


# Independent oracles for the original twenty problems, evaluated on small seed cases.
ORACLES = {
    "Demo Two Sum": "def two_sum(a,t): return next(([i,j] for i in range(len(a)) for j in range(i+1,len(a)) if a[i]+a[j]==t), [])",
    "Reverse String": "def solve(x): return x[::-1]",
    "Count Vowels": "def solve(x): return sum(c in 'aeiou' for c in x.lower())",
    "Factorial": "from math import factorial as solve",
    "Fibonacci Number": fibonacci,
    "Climbing Stairs": "def solve(x):\n    a,b=1,1\n    for _ in range(x): a,b=b,a+b\n    return a",
    "Palindrome Check": "def solve(x): return int(x==x[::-1])",
    "Reverse Digits": "def solve(x): return int(str(x)[::-1])",
    "Largest Array Value": "solve = max",
    "Count Even Values": "def solve(x): return sum(v%2==0 for v in x)",
    "Digit Sum": "def solve(x): return sum(map(int,str(x)))",
    "First Unique Letter": "def solve(x): return next((i for i,c in enumerate(x) if x.count(c)==1), -1)",
    "Distinct Values in Sorted Order": "def solve(x): return len(set(x))",
    "Balanced Brackets": brackets,
    "Longest Binary Run": longest_run,
    "Integer Square Root": "from math import isqrt as solve",
    "Smallest Sorted Square": "def solve(x): return min(v*v for v in x)",
    "Best Contiguous Score": "def solve(x): return max(sum(x[i:j]) for i in range(len(x)) for j in range(i+1,len(x)+1))",
    "Nonadjacent Rewards": rewards,
    "Largest Skyline Rectangle": "def solve(x): return max((j-i)*min(x[i:j]) for i in range(len(x)) for j in range(i+1,len(x)+1))",
}


def check_seeded_catalog(client, env, student, interview):
    import inspect
    query = """SELECT JSON_OBJECT('id',p.id,'title',p.title,'driver',p.driver_code,
        'reference',p.reference_solution_python,'input',t.input,'expected',t.expected_output)
        FROM interviewdb.problems p JOIN interviewdb.test_cases t ON p.id=t.problem_id
        WHERE t.status='APPROVED' ORDER BY p.id,t.id"""
    result = subprocess.run(client + ["-N", "--raw", "-e", query], env=env, capture_output=True, check=True)
    records = [json.loads(line) for line in result.stdout.splitlines()]
    titles = {row["title"] for row in records}
    assert len(titles) == 30
    for item in student.get(interview + "/problems").json():
        detail = student.get(interview + "/problems/" + str(item["id"]))
        detail.raise_for_status()
        assert detail.json()["title"] in titles
        assert not detail.json().get("referenceSolutionPython")
    # One isolated interpreter per problem. Each case gets fresh stdin, stdout and globals.
    runner = """
import contextlib, io, json, sys
programs, inputs = json.load(sys.stdin)
outputs = []
for program in programs:
    for value in inputs:
        sys.stdin = io.StringIO(value + "\\n")
        output = io.StringIO()
        with contextlib.redirect_stdout(output):
            exec(program, {"__name__": "__main__"})
        outputs.append(output.getvalue().strip())
print(json.dumps(outputs))
"""
    for title in sorted(titles):
        rows = [record for record in records if record["title"] == title]
        first = rows[0]
        source = first["reference"] or ORACLES[title]
        if callable(source):
            source = inspect.getsource(source) + "\nsolve = " + source.__name__
        incorrect = "def solve(*args): return 'incorrect'\ntwo_sum = solve"
        programs = [code + "\n" + first["driver"] for code in (source, incorrect)]
        payload = json.dumps([programs, [row["input"] for row in rows]])
        result = subprocess.run([sys.executable, "-I", "-c", runner], input=payload,
                                text=True, capture_output=True, timeout=15, check=True)
        outputs = json.loads(result.stdout)
        for index, output in enumerate(outputs):
            expected = rows[index % len(rows)]["expected"]
            assert (output.replace(", ", ",") == expected.strip().replace(", ", ",")) == (index < len(rows)), title
    print(f"PASS all 30 problem routes and Python drivers, {len(records)} approved cases with correct and incorrect outputs", flush=True)
