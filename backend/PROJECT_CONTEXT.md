# Prep Service - Complete Project Context

Historical snapshot: this file describes the earlier Ollama implementation. See
`../RUNNING.md` for the current Groq setup and run instructions.

## 1. Purpose and scope

`prep-service` is a Python backend for an interview-preparation application. It exposes
HTTP endpoints for:

1. Health and local LLM connectivity checks.
2. PDF resume text extraction and per-user resume indexing.
3. Resume-grounded technical interview question generation.
4. Resume-grounded answer scoring.
5. Behavioral interview question retrieval and feedback.
6. Socratic coding assistance: hints, failed-submission explanations, and complete
   solutions.

The repository is currently a very small backend, not a monorepo or full-stack
repository. The frontend is external; the backend explicitly allows a React
development origin at `http://localhost:3000`.

## 2. Repository layout

```text
prep-service/
├── main.py                 # FastAPI application and almost all application logic
├── llm.py                  # Separate Groq/OpenAI-compatible LLM adapter; not imported by main.py
├── chroma_db/
│   ├── chroma.sqlite3     # Chroma metadata/index database; generated runtime state
│   └── <uuid>/*.bin       # Chroma vector-index files; generated runtime state
├── venv/                   # Local Windows Python virtual environment; not source code
└── __pycache__/            # Python bytecode cache
```

There is no checked-in dependency manifest, test suite, migration system, Dockerfile,
or application configuration file visible in the repository. The installed virtual
environment is currently the only concrete dependency inventory.

## 3. Project classification

- **Type:** backend web API
- **Language:** Python
- **Framework:** FastAPI
- **Application entry point:** `main:app`
- **Typical server command:** `uvicorn main:app --reload`
- **Persistence:** local ChromaDB with SQLite metadata and an on-disk vector index
- **Authentication:** JWT bearer token, verified locally
- **External AI options present:** local Ollama in `main.py`; Groq adapter in `llm.py`
- **Frontend:** external client, expected at `http://localhost:3000`

## 4. Architecture

The application is a monolithic, single-module service:

```text
HTTP client / React frontend
        |
        v
FastAPI route handlers (main.py)
        |
        +--> JWT verification (protected routes)
        +--> PDF parsing (pypdf)
        +--> Text chunking
        +--> SentenceTransformer embeddings
        +--> ChromaDB PersistentClient
        +--> Ollama HTTP API (main.py)
        +--> Groq HTTP API (llm.py, currently disconnected)
```

There are no separate controller, service, repository, model, or configuration
packages. Route handlers directly perform validation, orchestration, persistence,
prompt construction, external HTTP calls, and response formatting.

### Startup side effects

Importing `main.py` performs expensive and stateful initialization:

- Creates a FastAPI application.
- Loads `SentenceTransformer("all-MiniLM-L6-v2")`.
- Opens or creates `./chroma_db`.
- Opens or creates the Chroma collection named `resumes`.
- Installs CORS middleware.

The relative Chroma path is resolved from the process working directory, so the
service should be started from the project directory unless the path is intentionally
changed.

## 5. Source files in detail

### `main.py`

`main.py` contains all active application behavior:

- Imports and app initialization: lines 1-30.
- JWT authentication and text chunking: lines 32-57.
- Ollama text/JSON helpers: lines 60-84.
- Health and LLM test routes: lines 87-101.
- Resume extraction and indexing: lines 103-138.
- Resume question generation: lines 141-173.
- Technical answer evaluation: lines 180-274.
- Behavioral interview feature: lines 279-318.
- Coding tutor policy, prompts, notes, and routes: lines 325-716.

### `llm.py`

`llm.py` is an alternative LLM client intended to use Groq's
OpenAI-compatible chat-completions API:

- Reads `GROQ_API_KEY` from the environment.
- Reads `GROQ_MODEL`, defaulting to `llama-3.3-70b-versatile`.
- Provides `ask_llm()` for text and `ask_llm_json()` for JSON.
- Uses a 60-second default timeout.

`main.py` does not import this module. Therefore, the running API currently uses
Ollama, not Groq. The module should be treated as dormant/alternative integration
unless the application is changed to call it.

## 6. Authentication and user isolation

`verify_token()` is used as a FastAPI dependency by protected routes. It:

1. Requires an `Authorization` header beginning with `Bearer `.
2. Decodes the token with PyJWT.
3. Uses the HS384 algorithm.
4. Uses a secret currently embedded in source code (redacted here).
5. Returns the JWT `sub` claim, documented by the code as the user's email.

Authentication failures:

- Missing or malformed header: HTTP 401, `"Missing or invalid Authorization header"`.
- Expired token: HTTP 401, `"Token expired"`.
- Other invalid token: HTTP 401, `"Invalid token"`.
- Missing `sub`: the current implementation can raise a server-side key error rather
  than returning a deliberate authentication response.

Resume records are scoped by the returned email. Chroma metadata contains
`{"email": email}` and all resume retrieval/deletion/query operations use that value.
The coding tutor and behavioral feedback also require a token, but the email is not
used for persistence in those features.

## 7. Data and persistence model

There is no relational domain schema. Chroma stores one logical collection:

- **Collection:** `resumes`
- **Record ID:** `<email>_<chunk_index>`
- **Document:** a text chunk extracted from the uploaded PDF
- **Embedding:** 384-dimensional vector from `all-MiniLM-L6-v2`
- **Metadata:** `{ "email": "<JWT sub>" }`

The current local database was inspected and contains 9 records in `resumes`.
The persisted records include resume text and email metadata; this is user data and
must not be copied into prompts, logs, or documentation unless explicitly required.

### Resume ingestion algorithm

1. Read the uploaded file entirely into memory.
2. Parse it with `PdfReader`.
3. Concatenate page text with newline separators.
4. Trim the result.
5. Split into chunks of 500 characters with 50-character overlap.
6. Generate embeddings with `SentenceTransformer`.
7. Delete all existing Chroma records for the authenticated email.
8. Add new records using deterministic email/index IDs.

This is replacement indexing, not append-only indexing. A re-upload removes the
previous user's chunks before adding the new chunks.

## 8. HTTP API contract

### Public routes

#### `GET /health`

Response:

```json
{"status": "ok"}
```

This only confirms that the FastAPI process is responding. It does not check Ollama,
the embedding model, or Chroma health.

#### `GET /test-llm`

Calls Ollama with model `llama3.2` and asks a binary-search-tree question.

Successful response:

```json
{"answer": "<ollama response>"}
```

This route does not use the shared `ask_llm()` helper, does not set an explicit
timeout, and does not convert Ollama failures into a stable API error shape.

#### `POST /extract-resume-text`

- Multipart field: `file`
- Authentication: none
- Parses every PDF page.

Response:

```json
{"text": "<extracted text>", "pages": 3}
```

This endpoint extracts text but does not store it.

#### `GET /behavioral-questions`

Returns the fixed in-memory list of eight behavioral questions. It does not call an
LLM or access the database.

### Protected routes

All protected routes require `Authorization: Bearer <JWT>`.

#### `POST /ingest-resume`

- Multipart field: `file`
- Uses the JWT `sub` as the email owner.
- Replaces that user's existing Chroma chunks.

Response:

```json
{"chunks_stored": 9, "email": "user@example.com"}
```

#### `POST /generate-questions`

- No request body.
- Loads all resume documents for the authenticated email.
- Sends resume text to Ollama as data.
- Requests exactly five JSON questions.
- Accepts the first five non-empty string questions.
- Requires at least three usable questions.

Success:

```json
{"questions": ["...", "...", "..."]}
```

No resume:

```json
{"error": "No resume found. Index your resume first."}
```

LLM/network failure:

```json
{"error": "The AI could not write questions right now. Please try again."}
```

Malformed/insufficient LLM output:

```json
{"error": "The AI gave an unusable answer. Please try again."}
```

#### `POST /evaluate-answer`

Request body:

```json
{
  "question": "string",
  "answer": "string"
}
```

Behavior:

1. Trims and caps the answer at 4,000 characters.
2. Rejects an empty answer with HTTP 400.
3. Embeds the question and retrieves up to three nearest resume chunks for the
   authenticated email.
4. Uses those chunks as grounding context for Ollama.
5. Requests four integer scores: relevance, depth, clarity, specificity.
6. Clamps each score to 0-10.
7. Averages the four scores.
8. Applies a word-count cap:
   - fewer than 10 words: maximum 2.0
   - fewer than 25 words: maximum 4.0
   - fewer than 50 words: maximum 7.0
   - 50 or more words: maximum 10.0

Success:

```json
{
  "fallback": false,
  "overall": 7.5,
  "scores": {
    "relevance": 8,
    "depth": 7,
    "clarity": 8,
    "specificity": 7
  },
  "strengths": "...",
  "improvements": "...",
  "length_capped": false
}
```

If retrieval fails, the service silently uses an empty context and continues. If
Ollama or JSON parsing fails, it returns:

```json
{
  "fallback": true,
  "message": "The AI could not score this right now. Check that Ollama is running and try again."
}
```

#### `POST /behavioral-feedback`

Parameters are FastAPI scalar parameters (`question` and `answer`), so clients
should send them as query parameters or form-compatible scalar inputs rather than
assuming a JSON object body.

The endpoint asks Ollama for concise feedback organized around:

1. Situation-Task-Action-Result structure.
2. Specificity.
3. One concrete improvement suggestion.

Success:

```json
{"feedback": "<ollama response>"}
```

Unlike the technical evaluation route, this handler does not catch Ollama failures
or enforce a timeout.

#### `POST /tutor/hint`

Request body:

```json
{
  "problem_title": "Two Sum",
  "problem_description": "string",
  "language": "python",
  "code": "string",
  "level": 1,
  "last_verdict": "optional string",
  "last_output": "optional string"
}
```

The level is clamped to 1-4 and code is capped at 20,000 characters.

Hint levels:

- Level 1: one guiding question and relevant concept; no algorithm steps/code.
- Level 2: overall approach and edge cases; no exact condition/formula/code.
- Level 3: one approach step and at most two pseudo-code lines; no loops/returns.
- Level 4: identify the faulty line and a breaking input; do not provide replacement
  code or the algorithm name.

The generated response is checked by `violates_policy()`. If it violates policy,
the model is called again with a stricter prompt. A second violation returns a
static fallback hint.

Success:

```json
{"hint": "...", "level": 1, "fallback": false}
```

#### `POST /tutor/explain-error`

Request body:

```json
{
  "problem_title": "Two Sum",
  "problem_description": "string",
  "language": "python",
  "code": "string",
  "verdict": "WRONG ANSWER",
  "output": "optional string"
}
```

If the verdict is `ACCEPTED`, it returns a fixed no-error explanation without
calling the model. Otherwise it asks for a plain-language explanation, forbids code,
and applies the same retry/policy/fallback pattern as hints.

The helper `verdict_help()` maps verdict text containing `COMPIL`, `TIME`, `RUNTIME`,
`ERROR`, or `WRONG` to a user-facing explanation.

#### `POST /tutor/solution`

Request body:

```json
{
  "problem_title": "Two Sum",
  "problem_description": "string",
  "language": "python",
  "starter_code": "string"
}
```

The model is explicitly allowed to provide a complete solution. It must use these
headings in order:

1. Approach
2. Solution
3. Why it works
4. Time and space complexity
5. Edge cases

The solution prompt requires the starter function/method signature to remain intact
and forbids input reading/printing.

## 9. Coding tutor knowledge and policy

`TUTOR_NOTES` contains private reference notes for a fixed set of coding problems,
including Two Sum, Maximum Subarray, stock profit, palindrome/anagram, dynamic
programming, graph traversal, and string problems. These notes are inserted into
prompts as private guidance and are not supposed to be returned verbatim.

The tutor has two separate safeguards:

- Forbidden phrases reject answers that claim to provide a complete/corrected
  solution when the endpoint is supposed to provide guidance.
- Markdown code blocks are counted and checked against the level-specific limit.

These are prompt/output checks, not a sandbox or static code analysis system. The
service never executes the student's code.

## 10. External integrations

### Ollama

Active integration used by `main.py`:

- URL: `http://localhost:11434/api/generate`
- Model: `llama3.2`
- Text requests use `stream: false`.
- JSON requests use `format: "json"` and temperature `0.2`.

Ollama must be running locally and have the model available. Most AI features depend
on it.

### Groq

The unused `llm.py` adapter targets:

- URL: `https://api.groq.com/openai/v1/chat/completions`
- API key: `GROQ_API_KEY`
- Model: `GROQ_MODEL`, default `llama-3.3-70b-versatile`

It is not part of the current runtime path because `main.py` defines its own Ollama
helpers and never imports `llm.py`. Before enabling it, verify the authorization
header construction in `llm.py` and decide whether one provider should replace or
coexist with Ollama.

### Hugging Face / Sentence Transformers

`SentenceTransformer("all-MiniLM-L6-v2")` loads the embedding model, potentially
downloading model assets on first startup. The generated embedding size observed in
the local Chroma data is 384.

### PDF parsing

`pypdf.PdfReader` reads uploaded PDF bytes in memory. There is no file upload
directory or permanent original-PDF storage.

## 11. Runtime configuration and secrets

Current configuration is mostly hardcoded:

- Ollama URL and model are constants in `main.py`.
- JWT secret is hardcoded in `main.py` and should be treated as a security-sensitive
  deployment problem.
- CORS allows only `http://localhost:3000`.
- Chroma path is the relative directory `./chroma_db`.
- Groq model/key are environment-configurable in `llm.py`, but that module is inactive.

Do not copy actual JWT secrets, API keys, resume text, or email addresses into future
LLM context files. Use placeholders and refer to environment variables.

## 12. Error-handling behavior

The service mixes explicit fallback responses with uncaught failures:

- `generate_questions`, `evaluate_answer`, and tutor endpoints catch selected request
  and JSON errors and return stable fallback JSON.
- `evaluate_answer` catches every exception around vector retrieval and proceeds with
  no context, which can hide database/model problems.
- `/test-llm` and `/behavioral-feedback` do not provide equivalent error handling.
- PDF parsing errors, upload size problems, malformed files, Chroma failures, and
  many unexpected exceptions can become FastAPI 500 responses.
- The API does not define shared response models or a global exception handler.

## 13. Important implementation risks and inconsistencies

These are observations for future maintainers, not redesign decisions:

1. **Two LLM implementations exist.** `main.py` uses Ollama while `llm.py` uses
   Groq and is not imported.
2. **Secret management is inconsistent.** The active JWT secret is in source; Groq
   expects an environment variable.
3. **No dependency manifest exists.** Reproducing the environment currently requires
   the virtual environment or manually reconstructing packages.
4. **No tests are present.** Route contracts, prompt policy, chunking, scoring caps,
   authentication, and Chroma isolation are unverified by automated tests.
5. **The service loads ML resources during import.** This makes startup expensive and
   complicates tests and process workers.
6. **Async routes perform blocking work.** PDF parsing, embedding, Chroma calls, and
   synchronous `requests.post()` calls occur inside `async def` handlers.
7. **PDF extraction assumes `page.extract_text()` returns a string.** A PDF page
   returning `None` can cause concatenation failure.
8. **Resume text is inserted into prompts.** The prompts instruct the model to treat
   it as data, but the application still needs output/privacy controls.
9. **No upload validation is visible.** File type, file size, page count, and extracted
   text limits are not enforced.
10. **Authentication is not authorization beyond email scoping.** Any valid token
    with a chosen `sub` can address that subject's records if the token issuer is
    not controlled elsewhere.
11. **Behavioral feedback uses scalar parameters.** A frontend sending a JSON object
    may not match the endpoint's generated FastAPI contract.
12. **Local Chroma state is runtime data.** It should not normally be committed,
    copied between environments, or used as a source of truth for application code.

## 14. Recommended mental model for another LLM

When modifying this project, treat `main.py` as the executable contract:

1. Preserve route paths, HTTP methods, authentication requirements, and response
   shapes unless the task explicitly changes the API.
2. Preserve email filtering for all resume reads, writes, deletes, and vector queries.
3. Preserve the chunking parameters and embedding model when compatibility with
   existing Chroma records matters.
4. Preserve fallback behavior and tutor disclosure limits.
5. Do not assume `llm.py` is active; confirm imports and call sites before changing
   provider behavior.
6. Do not treat `chroma_db` binary files as source code. Inspect them through Chroma
   APIs or migration tooling.
7. Keep secrets and personal resume data out of generated documentation and prompts
   unless the task explicitly requires controlled handling.
8. Before changing behavior, check the exact route implementation and the relevant
   helper/prompt builder in `main.py`, because there is no separate service layer.

## 15. Verification performed while creating this context

- Inventory found two application Python files plus Chroma runtime files.
- The installed environment contains FastAPI, Uvicorn, ChromaDB, Sentence Transformers,
  PyPDF, PyJWT, Requests, and their transitive dependencies.
- `python -m py_compile main.py llm.py` completed successfully.
- Chroma inspection found collection `resumes` with 9 records and 384-dimensional
  embeddings.

