# RCKI-FarmTech (HarvestIQ)

A farm assistant built for one real farm in Tamil Nadu: mandi price comparison and plant disease
detection from a phone photo, on free-tier infrastructure only.

![CI](https://github.com/Chandrini/RCKI-FarmTech/actions/workflows/ci.yml/badge.svg)

## What works today

| Area | Details |
|---|---|
| Mandi prices | Agmarknet data from data.gov.in is ingested twice a day by a GitHub Actions cron into MongoDB. Bad rows (`NR`, zero prices, min > max) are rejected and re-runs never duplicate. |
| Market comparison | `GET /api/prices/compare` ranks markets by latest modal price, shows price per kg, difference from the median, flags your district, and leaves out stale markets. |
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
cd frontend && cp .env.example .env && npm install && npm run dev
```

## Known limits

- The disease model is trained on PlantVillage lab photos. Accuracy on field photos is lower until it
  is fine-tuned on photos from this farm.
- Herbicides treat weeds, not diseases. Weed detection is planned as a separate feature.
- Treatment advice must be checked against the product label or the local agriculture officer.
