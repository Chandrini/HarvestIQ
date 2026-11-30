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
