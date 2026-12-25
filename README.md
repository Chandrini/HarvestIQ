# HarvestIQ

**A context-aware farm assistant for small growers in Tamil Nadu.**

I started HarvestIQ for my family's farm to bring three everyday decisions into one place: what to check in the field, when to harvest, and where to compare selling prices. The project turns ordinary conversations into dated farm records and uses them alongside government market reports and local weather.

**Demo:** run locally using the instructions below. A public hosted demo is not yet configured.

## What it does

| Feature | Implementation |
|---|---|
| Farm assistant | English, Tamil and Tanglish input, separate saved conversations, optional crop photos and tool selection for market, weather, crop guidance and scan history. |
| Persistent memory | Farmer-reported facts with message evidence, editable values and revision checks. AI photo observations retain their own provenance. |
| Temporal awareness | Dated crop activities distinguish plans from completed work. The dashboard connects today's harvest plans with available same-day mandi quotes. |
| Market intelligence | Tamil Nadu AGMARKNET reports via data.gov.in, idempotent MongoDB upserts, report freshness, market rankings, per-kg conversion and historical trends. Older quotes are shown separately from today's ranking. |
| Crop Doctor | Multimodal leaf inspection, tentative differential possibilities, relevant reference material and follow-up observations. A separate legacy 38-class PlantVillage TFLite classifier remains accessible through the API. |
| Weather | Open-Meteo current conditions and forecasts for a saved farm location or selected place. |
| Voice | On-device speech transcription through Transformers.js, with a language selector and editable transcript. |

![HarvestIQ assistant workspace, local development screenshot](docs/assistant.png)

## Architecture

```mermaid
flowchart LR
    U[Farmer: text, voice, photo] --> F[React TypeScript / Vite]
    F --> A[FastAPI]
    A --> M[(MongoDB Atlas)]
    A --> P[Assistant planner]
    P --> L[Ollama or optional Gemini]
    P --> W[Open-Meteo]
    P --> Q[Market and scan queries]
    Q --> M
    S[Scheduled ingest] --> G[data.gov.in / AGMARKNET]
    G --> M
    A --> C[Crop inspection / TFLite endpoint]
```

The assistant separates planning from response generation. It extracts structured facts and selects tools, validates farmer evidence, retrieves data, and stores the resulting turn and memory with an optimistic revision check. For supported explicit dated English work notes, a deterministic parser records the operation directly. Other phrasing uses the model.

**Design choices:** MongoDB stores evolving farmer profiles and nested observations, while market records use indexed upserts. Local Ollama inference keeps AI requests on the host by default. An optional Gemini provider allows remote inference when explicitly configured.

## Run locally

Prerequisites: Python 3.11, Node.js 22 (22.12+), MongoDB or Atlas, and Ollama for the default assistant.

```powershell
cd backend
py -3.11 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements-dev.txt
if (!(Test-Path .env)) { Copy-Item .env.example .env }
.\.venv\Scripts\python.exe scripts/setup_invite.py
```

Edit `backend/.env` with your own MongoDB connection, a generated JWT secret, a separate `INVITE_CODE`, and (for live market ingestion) a data.gov.in key. Never commit credentials. Set `TRACKED_COMMODITIES` to exact feed names and optionally configure `WATCHED_MARKETS`.

```powershell
ollama pull gemma3:4b
.\.venv\Scripts\python.exe -m app.jobs.ingest
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --no-proxy-headers
```

In a second terminal, from the repository root:

```powershell
cd frontend
Copy-Item .env.example .env
npm ci
npm run dev
```

Open http://localhost:5173 and register the first farm owner with the invite code. Existing owners can sign in without entering it. Sign-in opens the personalized Today page. Return to Assistant to start or revisit conversations.

API docs: http://localhost:8000/docs · Health: http://localhost:8000/api/health.

### Optional hosted inference

Set `FARM_PROVIDER=gemini`, `GEMINI_API_KEY` and `GEMINI_MODEL` to an available multimodal model. With this option, chat context and uploaded crop images are sent to the configured provider. Local Ollama is the default.

## Engineering and verification

```powershell
cd backend
.\.venv\Scripts\python.exe -m pytest -q
```

```powershell
cd frontend
npm ci
npm run build
```

GitHub Actions defines backend tests and a frontend TypeScript/Vite build. Backend tests use mocked MongoDB and mocked external requests where applicable. The backend also has a Dockerfile.

**Manual acceptance example (10 December 2026):** The farmer reported transplanting cucumber yesterday and planning a coconut harvest today. HarvestIQ recorded 9 December as a completed activity and 10 December as a planned activity. The Today page displayed the plan and a reported coconut mandi quote of ₹56/kg from Chinnamanur. This is an observed local demo result, not a performance benchmark or guaranteed current market price.

## Market data operations

Run `python -m app.jobs.ingest` from the backend. The collector validates rows and updates existing records without duplication. Data coverage depends on which markets publish reports. A successful sync does not guarantee every mandi has reported today.

GitHub's hosted ingest runners have encountered upstream connection timeouts. The local Windows Task Scheduler has been used successfully; schedule `python -m app.jobs.ingest` from the backend directory at 10:00, 17:00 and 22:00 IST using the configured virtual environment. The workflow can also be dispatched manually with `MONGODB_URI` and `DATA_GOV_API_KEY` secrets and `TRACKED_COMMODITIES`, `WATCHED_MARKETS`, `DATABASE_NAME` variables.

## Scope and limitations

- Designed for one farm owner; account registration closes after the first account. Public multi-tenant access is not yet implemented.
- PlantVillage has controlled-image training data. Its 38-class legacy model has no independently measured farm-specific accuracy in this repository. Crop Doctor's multimodal suggestions are tentative and require actual field validation.
- External sources may be unavailable, delayed or incomplete. The UI exposes source and report dates.
- Conversation transcripts currently share a farm document in MongoDB. A dedicated collection is planned for long-term scale.
- Long-term hosted deployment, measured latency, and broader Tamil/Tanglish voice and diagnosis evaluation remain pending.

## Stack

React · TypeScript · Vite · Tailwind CSS · FastAPI · Python · MongoDB Atlas · Ollama · optional Gemini · Transformers.js · LiteRT/TFLite · Open-Meteo · AGMARKNET · GitHub Actions.

Built for RCKI Farm, Tamil Nadu.

## Pilot checks

Set `ENVIRONMENT` explicitly. Use `development` only on a private local machine. The API refuses to
start without an environment. A blank invite disables registration in development. Existing
owners can still sign in. Production requires an invite. Run `python scripts/setup_invite.py`
from backend to fill a missing or blank invite in your local .env. The script preserves existing
codes and never prints them. Generate a separate JWT_SECRET with the following command.
Keep both out of frontend variables and Git.

```powershell
python -c "import secrets; print(secrets.token_urlsafe(48))"
```

Production requires a random JWT secret (32+ characters), a separate random invite (16+ characters),
an explicit Mongo URI, exact HTTPS origins without paths or trailing slashes, and working database
indexes. Set `GEMINI_API_KEY` for Gemini. For Ollama set `OLLAMA_URL` to a trusted base URL reachable
from the API (default `http://127.0.0.1:11434`). Keep Ollama private. Stop old API workers before
starting the new version so legacy registration cannot bypass the owner constraint.

MongoDB stores fixed-window counters in `usage` with TTL cleanup. Defaults are 5 login and 5 register
attempts per minute per IP, 12 chats per owner per minute, and 6 scans per owner per minute across
both disease routes. Only trust forwarded client addresses from your reverse proxy. Set a request
body limit at that proxy as multipart parsing precedes endpoint file checks. The daily budget is
100 model attempts across the database, reset at midnight Asia/Kolkata. A normal chat takes up to
two calls, an explicit dated note takes none. Failed provider attempts count. A 429 includes
`Retry-After` for local limits. See `backend/.env.example` for overrides.

Run `python -m pytest -q` in backend. In frontend run `npm run build`, `npm run lint`, and
`node --experimental-strip-types --test tests/pilot.test.mjs` with Node 22.12+.

### Proxy configuration

Docker trusts no forwarding proxies by default. When hosted, set `FORWARDED_ALLOW_IPS` in the
backend process environment to a comma-separated list of the verified ingress proxy addresses
or dedicated proxy CIDRs supplied by your host. Include each trusted hop. Never use a wildcard
or a network shared with untrusted clients. Ensure the edge overwrites incoming X-Forwarded-For
or appends the actual connecting IP. Restrict direct access to the origin. Without verified proxy
addresses leave the setting empty and expect clients behind one proxy to share a limit.

Use the Docker command as supplied. For a separate proxied Uvicorn launch with a local .env,
use `python -m uvicorn app.main:app --env-file .env --proxy-headers`. Loading .env in FastAPI
alone is too late for Uvicorn. Do not override the allowlist on the command line.
Before rollout, use a test database and AUTH_PER_MINUTE=1. From two different public IPs, make
one failed login each within one minute. Both should return 401. A repeated attempt from the
first IP should return 429 even with a fabricated X-Forwarded-For. Restore the limit.

### Manual verification on a disposable database

1. Remove ENVIRONMENT from both the shell and .env and confirm API startup fails. Restore it.
   Try an invalid invite, then register once. A second email must be rejected even with the code.
2. POST a multipart file without a token to each disease route and expect 401. Sign in, open Crop
   Doctor, and choose a large phone photo. Inspect the request for a bearer header and JPEG file.
   Replace farmToken in session storage with an invalid token and retry. Expect a sign-in link.
3. Set each minute limit to 1 in turn, restart, and repeat that operation within a minute. Expect
   429 on the second request. In a fresh test database set DAILY_MODEL_CALLS=1 and ask a normal
   two-call question. The second model call should be blocked. Restore defaults and use a clean test DB.
4. Sign in in two tabs. Send a photo question in one and save “I harvested coconut today” in the
   other before the reply arrives. Refresh and verify both turns, the event, and one observation list.
5. Enter “I plan to harvest gooseberry today” and check Today against a real, current, non-demo
   Amla(Nelli Kai) market row. If there is no such row, expect the buyer-confirmation fallback.

## Deployment

For a hosted demo, use a separate MongoDB database with synthetic farm data and a dedicated owner account. Configure the backend on a Docker-capable host such as Render with root directory `backend`, `ENVIRONMENT=production`, a fresh random JWT secret, the database URI, and the allowed frontend origin. Set `FARM_PROVIDER=gemini` and your own provider credentials if the host cannot run Ollama. Keep credentials server-side.

For Vercel, include files outside the root directory so the build can read `backend/app/services/crop_aliases.json`. Import the repo with root directory `frontend`, set `VITE_API_URL` to the HTTPS backend URL, and deploy the Vite build. The included SPA rewrite allows direct navigation to `/today`, `/market` and other routes. Verify the API health endpoint, CORS, login, voice permissions, and a complete dated-note workflow before publishing a demo link.
