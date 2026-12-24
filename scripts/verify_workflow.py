"""Run against packaged services and a disposable MySQL instance. Requires requests."""
import argparse
import os
from pathlib import Path
import secrets
import shutil
import socket
import subprocess
import tempfile
import time
from contextlib import ExitStack

import requests
from verify_staged import fixture_runner, check_course
from verify_expansion import check_expansion

ROOT = Path(__file__).resolve().parents[1]
CORRECT = """def two_sum(nums, target):
    for i, a in enumerate(nums):
        for j in range(i + 1, len(nums)):
            if a + nums[j] == target:
                return [i, j]
"""


def port():
    with socket.socket() as sock:
        sock.bind(("127.0.0.1", 0))
        return sock.getsockname()[1]


def wait_for(check, process, log):
    for _ in range(120):
        if process.poll() is not None:
            raise RuntimeError(log.read_text(errors="replace")[-2500:])
        if check():
            return
        time.sleep(0.5)
    raise RuntimeError("Service readiness timed out: " + str(log))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--judge-offline", action="store_true",
                        help="Use fixed lesson fixtures and return unavailable for regular submissions")
    parser.add_argument("--lesson-only", action="store_true", help="Run the staged lesson integration checks")
    parser.add_argument("--learn-screenshots", metavar="DIRECTORY",
                        help="Check the local web build with Playwright and capture the Learn page")
    args = parser.parse_args()
    settings = subprocess.run(["java", "-XshowSettings:properties", "-version"], capture_output=True,
                              text=True, check=True).stderr.splitlines()
    java_home = next(line.split(" = ", 1)[1] for line in settings if "java.home = " in line)
    java = Path(java_home) / "bin" / ("java.exe" if os.name == "nt" else "java")
    jars = [next((ROOT / folder / "target").glob("*.jar")) for folder in
            ("UserService", "InterviewService/Interview-serivce-main")]
    with tempfile.TemporaryDirectory(prefix="portal-check-") as directory, ExitStack() as stack:
        work = Path(directory)
        db_port = port()
        password = secrets.token_hex(20)
        defaults = ["mysqld", "--no-defaults", f"--datadir={work / 'mysql'}"]
        subprocess.run(defaults + ["--initialize-insecure"], cwd=work, check=True)
        init = work / "init.sql"
        init.write_text(f"ALTER USER 'root'@'localhost' IDENTIFIED BY '{password}';\n"
                        "CREATE DATABASE studentdb;\nCREATE DATABASE interviewdb;\n")

        def launch(cmd, name, env):
            log = work / (name + ".log")
            output = stack.enter_context(log.open("w"))
            proc = subprocess.Popen(cmd, cwd=work, env=env, stdout=output, stderr=subprocess.STDOUT)
            def stop():
                if proc.poll() is None:
                    proc.terminate()
                    proc.wait(timeout=30)
            stack.callback(stop)
            return proc, log

        env = dict(os.environ, MYSQL_PWD=password)
        db, log = launch(defaults + [f"--port={db_port}", "--bind-address=127.0.0.1",
                                    "--mysqlx=OFF", f"--init-file={init}"], "db", env)
        client = ["mysql", "--no-defaults", "--protocol=TCP", "-h127.0.0.1", f"-P{db_port}", "-uroot"]
        def sql(query):
            return subprocess.run(client + ["-e", query], env=env, capture_output=True)
        wait_for(lambda: sql("USE interviewdb").returncode == 0, db, log)
        def shutdown_database():
            subprocess.run(["mysqladmin", "--no-defaults", "--protocol=TCP", "-h127.0.0.1",
                            f"-P{db_port}", "-uroot", "shutdown"], env=dict(os.environ, MYSQL_PWD=password),
                           timeout=45, check=True)
            db.wait(timeout=30)
        stack.callback(shutdown_database)
        urls = []
        jwt_secret = secrets.token_hex(32)
        service_ports = [port(), port()]
        offline_runner = fixture_runner(stack) if args.judge_offline else None
        for name, jar, service_port in zip(("studentdb", "interviewdb"), jars, service_ports):
            url = f"http://127.0.0.1:{service_port}/api"
            env = dict(env, PORT=str(service_port), DB_URL=f"jdbc:mysql://127.0.0.1:{db_port}/{name}",
                       DB_USERNAME="root", DB_PASSWORD=password, JWT_SECRET=jwt_secret,
                       RESUME_UPLOAD_DIR="./uploads/resumes", DEMO_DATA_ENABLED="true",
                       LESSON_INTERVIEW_URL=f"http://127.0.0.1:{service_ports[1]}")
            if args.judge_offline:
                env["JUDGE0_URL"] = offline_runner
            packaged = shutil.copyfile(jar, work / jar.name)
            proc, log = launch([java, "-jar", str(packaged), "--server.address=127.0.0.1"], name, env)
            def ready():
                try:
                    return requests.get(url + "/problems", timeout=2).status_code in (401, 403)
                except requests.ConnectionError:
                    return False
            wait_for(ready, proc, log)
            urls.append(url)
        user, interview = urls
        for invalid in ({}, {"email": "invalid", "name": "Student", "password": password},
                        {"email": "invalid@example.test", "name": "Student", "password": " "}):
            assert requests.post(user + "/auth/register", json=invalid, timeout=10).status_code == 400
        for name in ("student", "admin"):
            requests.post(user + "/auth/register", json=dict(name=name, email=name+"@example.test",
                          password=password), timeout=10).raise_for_status()
        sql("UPDATE studentdb.users SET role='ADMIN' WHERE email='admin@example.test'").check_returncode()

        def login(name):
            res = requests.post(user + "/auth/login", json=dict(email=name+"@example.test",
                                password=password), timeout=10)
            res.raise_for_status()
            session = requests.Session()
            session.headers["Authorization"] = "Bearer " + res.json()["token"]
            return session
        student, admin = login("student"), login("admin")
        assert student.get(interview + "/submissions/user/admin@example.test").status_code == 403
        assert student.post(interview + "/submissions", json={}).status_code == 400
        from verify_catalog import check_seeded_catalog
        check_seeded_catalog(client, env, student, interview)
        progress = user + "/user/lesson-progress"
        assert requests.get(progress).status_code in (401, 403)
        assert student.get(progress).json() == []
        if args.learn_screenshots:
            from verify_learn import check_learn
            check_learn(user, interview, password, args.learn_screenshots)
        unavailable = student.put(progress + "/unknown-course/OPENED")
        assert unavailable.status_code == 404, f"Unpublished lesson returned {unavailable.status_code}"
        check_course(user, student, admin, login)
        assert student.put(progress + "/two-pointers/OPENED").status_code == 204
        rows = login("student").get(progress).json()
        assert len(rows) == 1 and rows[0]["technique"] == "two-pointers" and rows[0]["completed"]
        assert rows[0]["lastOpened"] and admin.get(progress).json() == []
        print("PASS lesson progress survives login and replay and is isolated by account", flush=True)
        # Simulate a completion recorded before the new stage columns existed.
        sql("INSERT INTO studentdb.lesson_progress (user_id, technique, last_opened, completed) "
            "SELECT id, 'two-pointers', UTC_TIMESTAMP(), 1 FROM studentdb.users WHERE email='admin@example.test'").check_returncode()
        old = admin.post(user + "/user/lessons/two-pointers/action", json={"type": "open"}).json()["progress"]
        assert old["completed"] and not old["stages"] and old["current"] == "concept"
        print("PASS legacy completion retained without fabricated stage scores", flush=True)
        check_expansion(user, interview, student, admin, login)
        sql("INSERT INTO studentdb.lesson_progress (user_id, technique, last_opened, completed) "
            "SELECT id, 'hash-maps', UTC_TIMESTAMP(), 1 FROM studentdb.users WHERE email='admin@example.test'").check_returncode()
        legacy_map = admin.post(user + "/user/lessons/hash-maps/action", json={"type": "open"}).json()["progress"]
        assert legacy_map["completed"] and not legacy_map["stages"] and legacy_map["exerciseScore"] is None
        print("PASS prior hash map completion preserved on its original route", flush=True)
        if args.lesson_only:
            return
        pdf = b"%PDF-1.4\n% Synthetic profile upload fixture\n%%EOF"
        student.post(user + "/resume/upload", files={"file": ("profile.pdf", pdf, "application/pdf")}).raise_for_status()
        assert student.get(user + "/resume/mine").json()["fileName"] == "profile.pdf"
        assert student.get(user + "/resume/download").content == pdf
        print("PASS profile upload, metadata and identical download", flush=True)

        problems = student.get(interview + "/problems").json()
        problem = next(p for p in problems if p["title"] == "Demo Two Sum")
        cases = interview + f"/problems/{problem['id']}/testcases"
        review = interview + "/admin/testcases"
        assert len(student.get(cases).json()) == 1 and len(admin.get(cases).json()) == 3
        assert student.get(review + "/pending").status_code == 403
        def suggest(input_text, expected):
            response = student.post(cases, json={"input": input_text, "expectedOutput": expected})
            response.raise_for_status()
            row = response.json()
            assert row["status"] == "PENDING"
            return row["id"]
        keep = suggest("1 5 3\n8", "[1,2]")
        discard = suggest("4 2\n6", "[1,0]")
        assert {x["id"] for x in admin.get(review + "/pending").json()} == {keep, discard}
        print("PASS student and admin visibility and suggestion queue", flush=True)

        def grade(code, verdict, count, language="python"):
            res = student.post(interview + "/submissions", json=dict(problemId=problem["id"],
                               language=language, code=code), timeout=90)
            res.raise_for_status()
            row = res.json()
            assert row["verdict"] == verdict and count in row["output"], row["output"]
            print(f"PASS {verdict} {count}", flush=True)
        if args.judge_offline:
            res = student.post(interview + "/submissions", json=dict(problemId=problem["id"],
                               language="python", code=CORRECT), timeout=15)
            assert res.status_code == 503 and "unavailable" in res.text
            assert student.get(interview + "/submissions/analytics").json() == []
            assert student.get(interview + "/submissions/user/student@example.test").json() == []
            print("PASS unavailable runner returns HTTP 503", flush=True)
            return
        sample = student.post(interview + "/submissions", params={"sampleOnly": "true"},
                              json=dict(problemId=problem["id"], language="python", code=CORRECT), timeout=90)
        sample.raise_for_status()
        assert "Passed 1/1" in sample.json()["output"]
        assert student.get(interview + "/submissions/analytics").json() == []
        grade(CORRECT, "ACCEPTED", "Passed 3/3")
        admin.put(f"{review}/{keep}/approve").raise_for_status()
        grade(CORRECT, "ACCEPTED", "Passed 4/4")
        admin.put(f"{review}/{discard}/reject").raise_for_status()
        assert admin.get(review + "/pending").json() == []
        grade(CORRECT, "ACCEPTED", "Passed 4/4")
        grade("def two_sum(nums, target): return []", "WRONG_ANSWER", "Passed 0/4")
        stats = student.get(interview + "/submissions/analytics").json()
        assert stats[0]["attempts"] == 4 and stats[0]["passed"] == 3
        print("PASS topic analytics", flush=True)

        # Python syntax failures are typically reported as runtime errors by Judge0.
        grade("def two_sum(:", "RUNTIME_ERROR_(NZEC)", "Passed 0/4")
        java_method = ("class Solution { static int[] twoSum(int[] a, int t) {"
                       " for(int i=0;i<a.length;i++) for(int j=i+1;j<a.length;j++)"
                       " if(a[i]+a[j]==t) return new int[]{i,j}; return new int[0]; } }")
        cpp_method = ("vector<int> twoSum(vector<int>& a,int t){"
                      " for(int i=0;i<a.size();i++) for(int j=i+1;j<a.size();j++)"
                      " if(a[i]+a[j]==t) return {i,j}; return {}; }")
        for language, correct, incorrect in [
            ("java", java_method, "class Solution { static int[] twoSum(int[] a,int t){ return new int[0]; } }"),
            ("cpp", cpp_method, "vector<int> twoSum(vector<int>& a,int t){ return {}; }"),
        ]:
            grade(correct, "ACCEPTED", "Passed 4/4", language)
            grade(incorrect, "WRONG_ANSWER", "Passed 0/4", language)
            grade("invalid syntax", "COMPILATION_ERROR", "Passed 0/4", language)


if __name__ == "__main__":
    main()
