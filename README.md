# LiveCodingTutor Placement Portal

LiveCodingTutor helps students move from recognizing an algorithmic technique to solving a problem independently and explaining their reasoning in an interview.

Students can work through 13 interactive technique lessons, solve 30 seeded problems in Python, Java or C++, view submission history and topic pass rates, and rehearse technical or behavioral interviews. Administrators add practice problems and review suggested test cases.

## How the application fits together

| Component | Responsibility |
| --- | --- |
| React portal and Monaco editor | Authenticated student and admin workspaces, interactive visualizations, coding and interview practice |
| Java 21 / Spring Boot user service | Account registration and JWT login, profile PDFs, account-specific lesson checkpoints, exercise scores and completion in MySQL `studentdb` |
| Java 21 / Spring Boot interview service | Problem catalogue, test-case moderation, grading and submission analytics in MySQL `interviewdb` |
| Code runner | Local Piston in Docker executes student code; manual deployments can use a Judge0-compatible service. The application compares output with server-supplied expected results. |
| Python / FastAPI prep service | Contextual hints, PDF text extraction, account-filtered Chroma resume retrieval, interview questions and feedback using Groq |

A lesson starts with a concept and a recognition check. Students step through an editable example, follow its Python dry run, complete a graded exercise and take a four-question assessment. Completion requires the stage checks, a fully passing guided run and at least three correct assessment answers. Students can revisit stages or open related Practice problems. Only a graded Practice submission contributes to Practice history.

The tutor uses the draft, selected practice level and last verdict when available. Reviewed lesson hints remain available during model outages. Core lesson text, traces and assessments run independently of Groq. Guided code execution requires a working code runner.

## Configuration and data

Compose reads `PORTAL_DB_PASSWORD` and `PORTAL_JWT_SECRET` from the ignored root `.env`. The setup script creates these for a new installation. Keep the signing secret consistent across all three APIs. Configure `GROQ_API_KEY` in `backend/.env` for live interview generation. Docker installs Piston runtimes on first start and retains them in a named volume. Optional overrides include `GROQ_MODEL` and `PORTAL_PORT`.

The advanced lessons use the existing schema and technique IDs. Starting Compose with demo seeding enabled populates missing catalogue titles. Existing volumes retain accounts, submissions and lesson progress. Older databases with unreviewed test-case statuses have a separate one-time procedure in [RUNNING.md](RUNNING.md).

Compose publishes the development portal on loopback. A public installation needs HTTPS at the ingress, private service and database networking, managed secrets, persistent storage and backups. Configure and capacity-test the execution and model providers for the expected submission volume. Hibernate schema updates and the supplied local Compose settings are intended for development. Review schema changes and exercise a restore before upgrading a shared database.

## Start the portal

Open PowerShell in the directory containing `compose.yaml` with Docker Desktop running in Linux container mode.

```powershell
.\setup-docker.ps1
# Set GROQ_API_KEY in backend/.env for the AI workflows.
docker compose config --quiet
docker compose up --build -d --wait --wait-timeout 1200
docker compose ps
```

Open http://localhost:3000. Local Piston runs code, Groq generates AI feedback, and the prep service uses a local embedding model for resume search. The first start downloads the model and the code runtimes. See [RUNNING.md](RUNNING.md) for Admin setup, demo rehearsal, service configuration, and manual startup.

## Checks

```powershell
npm ci
npm test -- --watchAll=false --runInBand
npm run build
```

[RUNNING.md](RUNNING.md#verify-the-core-workflow) documents the Java and Python tests and the isolated integration workflow. Compose named volumes hold MySQL records, uploaded PDFs, and the resume index. Use `docker compose stop` to preserve them between sessions.
