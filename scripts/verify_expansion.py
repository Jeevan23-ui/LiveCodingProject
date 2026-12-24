"""Trusted examples and authenticated checks for the nine Phase 4B lessons."""
import inspect


def total_above(values, threshold):
    return sum(x for x in values if x > threshold)


def compact_spaces(text):
    import re
    return re.sub(' +', ' ', text)


def zero_digits(number):
    return str(abs(number)).count('0')


def shared_count(first, second):
    return len(set(first) & set(second))


def matching_pairs(text):
    from collections import Counter
    return sum(n * (n - 1) // 2 for n in Counter(text).values())


def type_with_undo(keys):
    result = []
    for ch in keys:
        if ch != '#':
            result.append(ch)
        elif result:
            result.pop()
    return ''.join(result)


def insertion_index(values, target):
    from bisect import bisect_left
    return bisect_left(values, target)


def qualifying_windows(values, k, floor_sum):
    return sum(sum(values[i:i + k]) >= floor_sum for i in range(len(values) - k + 1))


def balanced_cuts(values):
    return sum(sum(values[:i]) == sum(values[i:]) for i in range(1, len(values)))


def alternate_sum(values):
    return sum(values[::2])


def minimum_removals(bookings):
    finish = None
    kept = 0
    for start, end in sorted(bookings, key=lambda pair: pair[1]):
        if finish is None or start >= finish:
            kept += 1
            finish = end
    return len(bookings) - kept


def cheapest_landing(costs):
    best = []
    for i, cost in enumerate(costs):
        best.append(cost + (min(best[-2:]) if i else 0))
    return best[-1] if best else 0


COURSES = {
    "recursion": (alternate_sum, [1, 2, 0, 1, 0, 2, 1, 0, 2]),
    "greedy": (minimum_removals, [1, 2, 0, 1, 0, 2, 1, 0, 2]),
    "dynamic-programming": (cheapest_landing, [1, 2, 0, 1, 0, 2, 1, 0, 2]),
    "traversal": (total_above, [1,0,2,1,0,2,1,0,2]),
    "strings": (compact_spaces, [2,1,0,2,1,0,2,1,0]),
    "arithmetic": (zero_digits, [0,2,1,0,2,1,0,2,1]),
    "hash-sets": (shared_count, [1,0,2,1,0,2,1,0,2]),
    "hash-maps": (matching_pairs, [2,1,0,2,1,0,2,1,0]),
    "stacks": (type_with_undo, [0,2,1,0,2,1,0,2,1]),
    "binary-search": (insertion_index, [1,0,2,1,0,2,1,0,2]),
    "sliding-window": (qualifying_windows, [2,1,0,2,1,0,2,1,0]),
    "prefix-sum": (balanced_cuts, [0,2,1,0,2,1,0,2,1]),
}


def submissions(fn):
    return [(f"def {fn.__name__}(*args): return None", lambda *args: None),
            (inspect.getsource(fn), fn)]


def fixture_functions():
    functions = {}
    for fn, _ in COURSES.values():
        driver = f"import json\nfor case in json.loads(input()):\n    print(json.dumps({fn.__name__}(*case), ensure_ascii=False))"
        for code, function in submissions(fn):
            functions[(code + "\n\n" + driver).strip()] = function
    return functions


def check_expansion(user, interview, student, other, login):
    history_url = interview + "/submissions/user/student%40example.test"
    original_history = student.get(history_url).json()
    for lesson, (reference, key) in COURSES.items():
        base = user + "/user/lessons/" + lesson

        def action(kind, **data):
            return student.post(base + "/action", json={"type": kind, **data}, timeout=15)

        assert action("open").json()["progress"]["current"] == "concept"
        assert action("finish").status_code == 409
        assert student.put(user + "/user/lesson-progress/" + lesson + "/COMPLETED").status_code == 409
        assert action("move", stage="walkthrough").json()["progress"]["current"] == "walkthrough"
        assert login("student").post(base + "/action", json={"type": "open"}).json()["progress"]["current"] == "walkthrough"
        for stage, answers in [("concept", key[:1]), ("pattern", key[1:3]), ("trace", key[3:4]),
                               ("walkthrough", key[4:5]), ("assessment", key[5:])]:
            incorrect = [(answer + 1) % 3 for answer in answers]
            failed = action("check", stage=stage, answers=incorrect).json()
            assert not any(failed["correct"]) and stage not in failed["progress"]["stages"]
            passed = action("check", stage=stage, answers=answers).json()
            assert all(passed["correct"]) and stage in passed["progress"]["stages"]
        assert action("finish").status_code == 409
        for index, (code, _) in enumerate(submissions(reference)):
            response = student.post(base + "/exercise", json={"code": code}, timeout=90)
            response.raise_for_status()
            graded = response.json()["progress"]
            assert graded["exerciseTotal"] > 0
            assert graded["exerciseScore"] == (graded["exerciseTotal"] if index else 0)
            assert ("exercise" in graded["stages"]) == bool(index)
        final = action("finish").json()["progress"]
        assert final["completed"] and final["assessmentScore"] == 4
        assert "practice" not in final["stages"]
        reopened = login("student").post(base + "/action", json={"type": "open"}).json()["progress"]
        assert set(final.pop("stages")) == set(reopened.pop("stages")) and final == reopened
        assert lesson not in [row["technique"] for row in other.get(user + "/user/lesson-progress").json()]
        print(f"PASS {lesson}: checkpoints, assessment, failed and accepted execution, finish and resume", flush=True)
    assert original_history == student.get(history_url).json()
