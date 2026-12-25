"""Install the runtimes needed by the portal before the interview service starts."""

import json
import os
from pathlib import Path
import time
import urllib.error
import urllib.request


BASE = "http://piston:2000/api/v2/"
PACKAGES = (
    ("python", "3.12.0"),
    ("gcc", "10.2.0"),
    ("java", "15.0.2"),
    ("node", "20.11.1"),
)
RUNTIMES = {
    "python": "3.12.0", "c": "10.2.0", "c++": "10.2.0",
    "java": "15.0.2", "javascript": "20.11.1",
}
PACKAGE_RUNTIMES = {"python": ("python",), "gcc": ("c", "c++"),
                    "java": ("java",), "node": ("javascript",)}


def api(path, payload=None, timeout=15):
    body = None if payload is None else json.dumps(payload).encode("utf-8")
    request = urllib.request.Request(
        BASE + path,
        data=body,
        headers={"Content-Type": "application/json"} if body is not None else {},
    )
    with urllib.request.urlopen(request, timeout=timeout) as response:
        return json.load(response)


for attempt in range(90):
    try:
        installed = {(item["language"], item["version"]) for item in api("runtimes", timeout=5)}
        break
    except (OSError, urllib.error.URLError):
        time.sleep(2)
else:
    raise RuntimeError("Piston API did not start")

for language, version in PACKAGES:
    if any((runtime, version) not in installed for runtime in PACKAGE_RUNTIMES[language]):
        print(f"Installing {language} {version}", flush=True)
        api("packages", {"language": language, "version": version}, timeout=900)

installed = {(item["language"], item["version"]) for item in api("runtimes")}
missing = set(RUNTIMES.items()) - installed
if missing:
    raise RuntimeError(f"Missing Piston runtimes: {sorted(missing)}")

# Piston's default Java script uses source-file mode, which runs the first
# class in the file and counts javac against the student's runtime budget.
java_dir = Path("/piston/packages/java") / RUNTIMES["java"]
for name, contents in {
    "compile": '#!/bin/bash\nexec javac -J-XX:ActiveProcessorCount=2 -J-Xmx256m "$@"\n',
    "run": '#!/bin/bash\nshift\nexec java -XX:ActiveProcessorCount=2 -Xmx128m Main "$@"\n',
}.items():
    path = java_dir / name
    if not path.exists() or path.read_text() != contents:
        temporary = path.with_name(f".portal-{name}")
        temporary.write_text(contents)
        temporary.chmod(0o755)
        os.replace(temporary, path)

smoke_programs = {
    "python": ("main.py", "print(1)"),
    "java": ("Main.java", "class Solution {}\nclass Main {"
             " public static void main(String[] args) { System.out.println(1); } }"),
    "c++": ("main.cpp", '#include <cstdio>\nint main() { puts("1"); }'),
}
for language, (name, code) in smoke_programs.items():
    result = api(
        "execute",
        {
            "language": language,
            "version": RUNTIMES[language],
            "files": [{"name": name, "content": code}],
            "compile_timeout": 10000,
            "run_timeout": 3000,
            "run_cpu_time": 2000,
            "run_memory_limit": 256000000,
        },
        timeout=30,
    )
    run = result.get("run", {})
    if run.get("stdout") != "1\n" or run.get("code") != 0:
        raise RuntimeError(f"Piston {language} execution check failed: {result}")

print("Piston runtimes are ready", flush=True)
