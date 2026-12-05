# RCKI-FarmTech (HarvestIQ)

A farm assistant built for one real farm in Tamil Nadu: mandi price comparison and plant disease
detection from a phone photo, on free-tier infrastructure only.

![CI](https://github.com/Chandrini/RCKI-FarmTech/actions/workflows/ci.yml/badge.svg)

## What works today

| Area | Details |
|---|---|
| Mandi prices | The ingest job stores Tamil Nadu Agmarknet data from data.gov.in in MongoDB. Bad rows (`NR`, zero prices, min > max) are rejected and re-runs never duplicate. |
| Market comparison | `GET /api/prices/compare` ranks markets by latest modal price, shows price per kg, difference from the median, flags your district, and leaves out stale markets. |
| Market coverage | `GET /api/prices/coverage` lists tracked crops, distinct markets with stored reports, and each crop's latest report date. |
| Price trend | `GET /api/prices/trend` returns the daily series, a 7-reading moving average and a 7-day change signal. |
| Disease detection | `POST /api/disease/predict` runs a 38-class TFLite model through a small runtime (no full TensorFlow). Below the confidence threshold it answers "uncertain, retake the photo" instead of guessing. `FARM_CROPS` limits predictions to crops actually grown on the farm. |
| Treatment advice | `diseases.json`: symptoms, organic and chemical treatment, prevention per class. |
| Auth | The first account becomes the owner, then registration closes. Argon2 hashing, JWT. |

## Architecture

```
React (Vite) ──HTTPS──> FastAPI ──> MongoDB Atlas (M0)
                          │
                          └─ TFLite model (ai-edge-litert, CPU)
GitHub Actions cron ──> data.gov.in (Agmarknet) ──> MongoDB
```

## Run locally

```bash
cd backend
python -m venv .venv && source .venv/bin/activate     # Windows: .venv\Scripts\activate
pip install -r requirements-dev.txt
cp .env.example .env                                   # fill in MONGODB_URI, JWT_SECRET, DATA_GOV_API_KEY
pytest
python scripts/probe_agmarknet.py "Tamil Nadu" Tomato  # shows live field names
python -m app.jobs.ingest
uvicorn app.main:app --reload                          # docs at /docs
```

```bash
cd frontend && cp .env.example .env && npm ci && npm run dev
```

## Scheduled mandi price ingest

GitHub runs the schedule at 10:00 and 17:00 IST once the workflow is on the default branch.
In repository **Settings → Secrets and variables → Actions**, configure these values from the
working backend environment.

| Type | Name | Value |
|---|---|---|
| Secret | `MONGODB_URI` | MongoDB connection string |
| Secret | `DATA_GOV_API_KEY` | data.gov.in API key |
| Variable | `TRACKED_COMMODITIES` | Comma-separated data.gov.in commodity names |
| Variable | `WATCHED_MARKETS` | Comma-separated market name fragments. Leave empty for all markets. |
| Variable | `DATABASE_NAME` | Target database. Defaults to `harvestiq`. |

Run **Actions → Ingest mandi prices → Run workflow** once. In the job log, confirm that
Tamil Nadu pages were fetched and the summary shows `failed: []`. On a repeat run, `new`
can be zero because existing rows are updated. Open `/api/prices/coverage` to check report dates.

## Known limits

- The disease model is trained on PlantVillage lab photos. Accuracy on field photos is lower until it
  is fine-tuned on photos from this farm.
- Herbicides treat weeds, not diseases. Weed detection is planned as a separate feature.
- Treatment advice must be checked against the product label or the local agriculture officer.

## Farm assistant

Run Ollama on the same machine as FastAPI, pull the multimodal model with
`ollama pull gemma3:4b`, and keep Ollama serving on port 11434. The backend
uses local inference without an API key. Set FARM_MODEL in backend/.env to
select another installed Ollama model supporting images and structured output.
Start MongoDB, the backend and frontend as described above. Open the home page,
sign in (or register the first owner), and send text or attach a crop photo.

Try “நான் ஒட்டன்சத்திரத்தில் வெள்ளரி பயிரிடுகிறேன்”, then ask for cucumber prices.
The assistant extracts farmer-reported facts with exact message excerpts.
Check My farm, edit a detail, and reload. The latest stored location drives
outdoor weather and stored crops drive recent mandi quotes. Lookups may have
missing coverage. Photo observations remain attributed to the AI.

Authenticated API routes under /api/farm include POST /chat (multipart message
and optional photo), GET /dashboard, GET /memory, PATCH /memory/{id} (value and
revision), and DELETE /memory/{id}?revision=N. Revisions protect concurrent
changes. Memory retains up to 500 facts and the latest 40 conversation turns.
Model failures return 503 before any turn is committed. Photos are resized for
local inference and are not persisted. Crop references currently come from the
bundled disease catalogue. Run python -m pytest -q in backend for the API tests.
