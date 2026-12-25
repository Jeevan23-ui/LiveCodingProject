# Run the Placement Portal locally

## Start with Docker Desktop

Open PowerShell in the folder containing `compose.yaml`. For a new checkout,
run `.\setup-docker.ps1` once. It creates local database and token-signing
secrets in the ignored root `.env`. Keep that file with this installation.
Put your Groq key in `backend/.env`. The prep container reads it at startup.

With Docker Desktop running in Linux container mode, start from the directory containing `compose.yaml`:

```powershell
docker compose config --quiet
docker compose up --build -d --wait --wait-timeout 1200
docker compose ps
Invoke-RestMethod http://localhost:3000/prep-api/health
```

Open http://localhost:3000. The first build downloads images, dependencies,
and a CPU embedding model. The local Piston runner also downloads Python,
GCC, Java and Node runtimes on first start. Check `docker compose logs --tail=50 prep-service`
if Prep is still starting. Check `docker compose logs piston-init` if runtime
installation is still in progress. Groq and the first runtime install need internet access.
The Docker database has separate accounts and 30 starter problems. Register a student account and a separate account for the local Admin demonstration. Promote only the intended account in the local Compose database, then sign out and back in to obtain a JWT with the new role:

```powershell
@'
UPDATE users SET role = 'ADMIN' WHERE email = 'your-admin@example.com';
'@ | docker compose exec -T mysql sh -c 'export MYSQL_PWD=$MYSQL_PASSWORD; exec mysql -uportal studentdb'
```

Local MySQL data can be imported
separately if you want to bring over existing accounts or problems.

Run `docker compose down` to stop the portal and `docker compose up -d` to
start it again. Named volumes retain MySQL, uploaded PDFs, the resume index,
the model cache, and Piston language runtimes. The `-v` option to `down` deletes those volumes.
Use `docker compose up --build -d` after changing the code.

The React app uses user service (port 8080), interview service (port 8081), and the optional AI prep service (port 8082). MySQL stores users, problems, test cases, and submissions. Docker runs code with local Piston, whose packages persist in a named volume. The prep service uses Groq for the AI tutor and interview practice. The Phase 1 report's core judging module consists of the first two services and React; the report excluded the AI tutor from its Phase 1 results.

## Requirements

- Java 21, Node.js/npm, Python 3.11 or newer, and MySQL 8.
- For manual startup, access to a Judge0-compatible instance. The manual default is `https://ce.judge0.com`; set `JUDGE0_URL` to your own instance if needed. Docker Compose uses local Piston instead.
- A Groq key for AI features. The model is `openai/gpt-oss-20b`. Groq usage is subject to account limits.

## Initial setup on Windows PowerShell

Run commands from the repository root, the folder containing this guide.

1. Create the databases in a MySQL terminal (`mysql -u root -p`):

   ```sql
   CREATE DATABASE IF NOT EXISTS studentdb;
   CREATE DATABASE IF NOT EXISTS interviewdb;
   ```

2. Edit `backend/.env`. Replace `GROQ_API_KEY=paste_your_groq_api_key_here` with your key. This file is ignored by Git. `backend/.env.example` is a safe template. For manual startup, generate a random secret (at least 32 bytes). Set the same `JWT_SECRET` in both Java process environments and the prep service environment or its ignored `backend/.env`. All three services require it.

3. Install dependencies:

   ```powershell
   npm ci
   python -m venv backend\.venv
   backend\.venv\Scripts\python.exe -m pip install -r backend\requirements.txt
   ```

   The first prep service start downloads the sentence transformer embedding model. Groq replaces the language model; resume indexing still uses a local embedding model and ChromaDB.

4. Start the services in four separate PowerShell windows. Set the MySQL password in **each Java window**; the commands below show the default root user. Change `DB_USERNAME` or `DB_URL` if your MySQL setup differs.

   **Window 1 — user service**

   ```powershell
   cd UserService
   $env:DB_PASSWORD = 'your_mysql_password'
   .\mvnw.cmd spring-boot:run
   ```

   **Window 2 — interview service**

   ```powershell
   cd InterviewService\Interview-serivce-main
   $env:DB_PASSWORD = 'your_mysql_password'
   $env:DEMO_DATA_ENABLED = 'true' # optional: seed the 30 starter problems
   .\mvnw.cmd spring-boot:run
   ```

   **Window 3 — AI prep service**

   ```powershell
   cd backend
   .\.venv\Scripts\python.exe -m uvicorn main:app --reload --port 8082
   ```

   **Window 4 — React**

   ```powershell
   npm start
   ```

   Open `http://localhost:3000`. The prep service reads `backend/.env` automatically.

5. If `interviewdb.test_cases` already had rows before the `status` column was introduced, run `InterviewService/Interview-serivce-main/migrations/legacy_test_case_status.sql` **after** the interview service has created the column. This marks legacy cases approved and adds a database default. Back up an existing database first.

6. Register a student in the app. To make a local admin account, register a separate user, then in MySQL run `UPDATE studentdb.users SET role='ADMIN' WHERE email='your-admin@example.com';` and log in again. The new JWT carries the admin role. The Admin link appears in the navigation for that account.

## What needs existing data

The optional catalog seeds 30 problems across beginner, intermediate, and advanced practice paths. Each has Python, Java and C++ starters, a public example, and at least two hidden grading cases. Run sample executes the public example without recording an attempt. Submit code requires at least one approved hidden case. Existing submission history is preserved. Seeding skips existing titles and repairs the original Demo Two Sum Java driver when its text exactly matches the older shipped version. Use **Admin → Add problem** to create a statement, sample and language templates. Open the new problem and use **Suggest a test case** to add a hidden grading case, which is approved immediately for an admin. The original report's 45 cases and team database dump were not supplied.


## Rehearse the DSA tutor and lessons

For the hash map demo, open **Learn → Hash maps** and trace **ABBA**. In the Python exercise, try setting every count to 1 to show why the repeated-letter check fails. Then update the existing count and run both checks again. Select **Practise First Unique Letter** to open the coding workspace. Write a partial draft, revisit the lesson from the intermediate tutor, then return and finish the solution. Run the sample and submit for grading.

1. From **Practice**, choose **Beginner** and open **Palindrome Check**.
2. Open **AI tutor**. Ask for a hint, explain it, then request the next hint before submitting code.
3. Select **Learn two pointers**. Trace RADAR, check your answer, and return to the same problem. The workspace reopens the tutor, restores the language, and loads the saved draft.
4. Use **Browse all problems** to open the full catalog. Under **Intermediate**, open **Two Sum** for a key-value lookup clue. Under **Advanced**, open **Largest Skyline Rectangle** for a clue about what happens when a shorter bar arrives.
5. Run a sample, then submit a working solution to demonstrate approved hidden-case grading.

## Rehearse the placement portal

### Phase 1 walkthrough

Use the same machine and `http://localhost:3000`
for your rehearsal and presentation. Keep separate student and admin browser
profiles open. Start the cached Docker stack before presenting.

```powershell
docker compose up -d --wait --wait-timeout 180 web
docker compose logs --tail=5 piston-init
```

Wait for “Piston runtimes are ready.” Sign in again before presenting because
sessions expire after ten hours. Open **Practice →
Two Sum**, run the public sample, submit for grading, and show the attempt and
topic pass rate on **Dashboard**. If moderating a case, use a correct expected
output, use **Refresh queue** in the admin profile, approve it, and submit again
to show the updated test count. Local grading can run offline once Docker has
cached the runtimes.
Live tutor responses and interview feedback use Groq.

Use this Two Sum solution during the walkthrough.

```python
def two_sum(nums, target):
    seen = {}
    for i, value in enumerate(nums):
        needed = target - value
        if needed in seen:
            return [seen[needed], i]
        seen[value] = i
    return []
```

### Full portal walkthrough

1. Sign in as the demo student. Open a seeded problem and submit a known-good solution. Confirm the verdict and test count, then check the matching submission and topic totals on Dashboard. With Docker, this exercises local Piston. For a runner-unavailable message, check `docker compose ps -a piston piston-init interview-service` and `docker compose logs piston-init`. Manual startup uses the configured `JUDGE0_URL` and expects Judge0 CE-compatible language IDs.
2. Upload a synthetic PDF with selectable text and use it in Interview Studio. Generate questions and evaluate one answer to check indexing and Groq together. Then try one Behavioral answer and one tutor explanation on a graded attempt. Prep health confirms service readiness. The optional `/prep-api/test-llm` diagnostic requires a signed-in JWT and makes a real Groq call.
3. Suggest a test case from the student account. Switch to the demo admin and approve or reject the pending case. Approved cases are included in later submissions.
4. Verify the portal at the final demo URL and leave the named volumes in place. Keep the provider keys and root `.env` out of recordings and screenshots.

## Verify the core workflow

To check the complete curriculum and core student workflow on Windows, package both Java services with
`.\mvnw.cmd -DskipTests package` from each service directory. From the repository
root, run `backend\.venv\Scripts\python.exe scripts\verify_workflow.py`.
It requires Java 21, the MySQL 8 server and client commands on PATH, and access
to Judge0. It starts temporary services on separate local ports, checks the
profile PDF upload and download, admin moderation, grading and analytics,
and removes its temporary database when finished. Add `--judge-offline` to
verify the error response when the code runner is unavailable. Both modes run against a newly created scratch database, validate all 30 catalogue entries and check account isolation and lesson completion for all 13 techniques.

For the browser journey, build the web client with same-origin API paths. Use a Python environment containing Playwright and requests, and an installed Chromium browser.

```powershell
$env:REACT_APP_USER_API='/user-api'
$env:REACT_APP_INTERVIEW_API='/interview-api'
$env:REACT_APP_PREP_API='/prep-api'
npm run build
$env:LEARN_BROWSER_BUILD='build'
$env:PLAYWRIGHT_CHROMIUM_EXECUTABLE='C:/Program Files/Google/Chrome/Application/chrome.exe'
python scripts/verify_workflow.py --judge-offline --learn-screenshots ui-verification/phase4c
```

The offline run accepts fixed lesson and browser test submissions. Run the same workflow without `--judge-offline` to check the live Judge0 adapter. Its network calls send only the synthetic test programs and inputs. The browser hint check supplies a controlled response. The Python tests exercise the prep routes and provider failure handling independently.

To verify live Interview Studio separately, use the prep virtual environment and an existing Groq key. The command parses a synthetic PDF, embeds it with the locally cached MiniLM model, indexes it in a temporary Chroma directory, and requests technical questions, an answer review, behavioral feedback and a tutor hint.

```powershell
backend\.venv\Scripts\python.exe scripts\verify_interview.py
```

The deterministic regression suites use the existing tooling:

```powershell
npm test -- --watchAll=false --runInBand
backend\.venv\Scripts\python.exe -m unittest discover -s backend -p 'test_*.py' -v
```

Run `.\mvnw.cmd test` in each Java service directory with `DB_URL`, `DB_USERNAME`, and `DB_PASSWORD` pointed at a scratch MySQL database. The Spring context tests connect to that database, and the Judge0 adapter tests use controlled HTTP responses.

## Configuration

The Java services read `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`, `JWT_SECRET`, and `PORT` from the process environment. The interview service also reads `RUNNER_PROVIDER` (`piston` or `judge0`), `PISTON_URL`, `JUDGE0_URL`, and `DEMO_DATA_ENABLED`; Docker Compose selects local Piston. The user service reads `RESUME_UPLOAD_DIR`. For a manual frontend build, set `REACT_APP_USER_API`, `REACT_APP_INTERVIEW_API` and `REACT_APP_PREP_API` to override the local defaults (include /api for both Java services). Docker sets same-origin paths at build time.
