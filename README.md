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
Copy-Item .env.example .env
```

Edit `backend/.env` with your own MongoDB connection, a generated JWT secret, and (for live market ingestion) a data.gov.in key. Never commit credentials. Set `TRACKED_COMMODITIES` to exact feed names and optionally configure `WATCHED_MARKETS`.

```powershell
ollama pull gemma3:4b
.\.venv\Scripts\python.exe -m app.jobs.ingest
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload
```

In a second terminal, from the repository root:

```powershell
cd frontend
Copy-Item .env.example .env
npm ci
npm run dev
```

Open http://localhost:5173 and register the first farm owner. Sign-in opens the personalized Today page. Return to Assistant to start or revisit conversations.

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

## Deployment

For a hosted demo, use a separate MongoDB database with synthetic farm data and a dedicated owner account. Configure the backend on a Docker-capable host such as Render with root directory `backend`, `ENVIRONMENT=production`, a fresh random JWT secret, the database URI, and the allowed frontend origin. Set `FARM_PROVIDER=gemini` and your own provider credentials if the host cannot run Ollama. Keep credentials server-side.

For Vercel, import the repo with root directory `frontend`, set `VITE_API_URL` to the HTTPS backend URL, and deploy the Vite build. The included SPA rewrite allows direct navigation to `/today`, `/market` and other routes. Verify the API health endpoint, CORS, login, voice permissions, and a complete dated-note workflow before publishing a demo link.
