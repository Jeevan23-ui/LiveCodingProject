"""Checks for the staged lesson in verify_workflow's disposable account and database."""
from verify_expansion import fixture_functions
import base64
import inspect
import json
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer


def count_below(values, limit):
    left, right, count = 0, len(values) - 1, 0
    while left < right:
        if values[left] + values[right] < limit:
            count += right - left
            left += 1
        else:
            right -= 1
    return count


REFERENCE = inspect.getsource(count_below)
WRONG = "def count_below(values, limit): return 0"
DRIVER = "import json\nfor case in json.loads(input()):\n    print(count_below(*case))"


def fixture_runner(stack):
    """Accept only the exact trusted test submissions when Judge0 is offline."""
    class Handler(BaseHTTPRequestHandler):
        def log_message(self, *_):
            pass

        def reply(self, data):
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.end_headers()
            self.wfile.write(json.dumps(data).encode())

        def do_POST(self):
            payload = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
            source = base64.b64decode(payload["source_code"]).decode().replace("\r\n", "\n").strip()
            functions = {(code + "\n\n" + DRIVER).strip(): fn for code, fn in
                         [(REFERENCE, count_below), (WRONG, lambda values, limit: 0)]}
            factorial_sources = {
                "def solve(value): return 0": lambda n: 0,
                "from math import factorial as solve": __import__("math").factorial,
            }
            for code, fn in factorial_sources.items():
                if source == code + "\n\nprint(solve(int(input())))" and payload["language_id"] == 71:
                    value = int(base64.b64decode(payload["stdin"]))
                    self.server.output = base64.b64encode(str(fn(value)).encode()).decode()
                    self.reply({"token": "fixture"})
                    return
            expansion = fixture_functions()
            functions.update(expansion)
            # Editors may normalize the trailing newline between the function and driver.
            if source not in functions:
                for known in functions:
                    if source.splitlines() != known.splitlines() and [line for line in source.splitlines() if line] == [line for line in known.splitlines() if line]:
                        source = known
                        break
            if source not in functions or payload["language_id"] != 71:
                self.send_error(503)
                return
            cases = json.loads(base64.b64decode(payload["stdin"]))
            answers = [functions[source](*case) for case in cases]
            lines = [json.dumps(answer, ensure_ascii=False) if source in expansion else str(answer) for answer in answers]
            self.server.output = base64.b64encode("\n".join(lines).encode()).decode()
            self.reply({"token": "fixture"})

        def do_GET(self):
            self.reply({"status": {"id": 3, "description": "Accepted"}, "stdout": self.server.output})

    server = ThreadingHTTPServer(("127.0.0.1", 0), Handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    stack.callback(server.server_close)
    stack.callback(server.shutdown)
    return f"http://127.0.0.1:{server.server_port}"


def check_course(user, session, other, login):
    base = user + "/user/lessons/two-pointers"
    def post(kind, **body):
        return session.post(base + "/action", json={"type": kind, **body}, timeout=10)

    assert post("open").status_code == 200
    assert post("finish").status_code == 409
    assert session.put(user + "/user/lesson-progress/two-pointers/COMPLETED").status_code == 409
    assert post("move", stage="trace").json()["progress"]["current"] == "trace"
    assert login("student").post(base + "/action", json={"type": "open"}).json()["progress"]["current"] == "trace"
    for stage, answers in [("concept", [1]), ("pattern", [2, 0]), ("trace", [1]), ("walkthrough", [0])]:
        assert all(post("check", stage=stage, answers=answers).json()["correct"])
    failed = post("check", stage="assessment", answers=[0, 1, 0, 1]).json()["progress"]
    assert failed["assessmentScore"] == 0 and "assessment" not in failed["stages"]
    passed = post("check", stage="assessment", answers=[2, 0, 1, 0]).json()["progress"]
    assert passed["assessmentScore"] == 3 and "assessment" in passed["stages"]
    assert post("finish").status_code == 409
    for code, expected in ((WRONG, False), (REFERENCE, True)):
        response = session.post(base + "/exercise", json={"code": code}, timeout=50)
        response.raise_for_status()
        snapshot = response.json()["progress"]
        assert (snapshot["exerciseScore"] == snapshot["exerciseTotal"]) == expected
        assert ("exercise" in snapshot["stages"]) == expected
    final = post("finish").json()["progress"]
    assert final["completed"] and "practice" not in final["stages"]
    assert other.get(user + "/user/lesson-progress").json() == []
    reopened = login("student").post(base + "/action", json={"type": "open"}).json()["progress"]
    assert sorted(reopened.pop("stages")) == sorted(final.pop("stages")) and reopened == final
    print("PASS stage resume, account isolation, checkpoints, graded exercise, assessment retries and completion", flush=True)
