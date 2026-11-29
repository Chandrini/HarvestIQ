"""python -m app.jobs.ingest   (run by GitHub Actions twice a day)"""
import asyncio
import logging

import httpx

from app.config import get_settings
from app.database import ensure_indexes, get_db
from app.services.agmarknet import fetch_rows, parse_record
from app.services.prices import upsert_prices

log = logging.getLogger("ingest")


async def run(db=None, client: httpx.AsyncClient | None = None) -> dict:
    s = get_settings()
    db = db if db is not None else get_db()
    await ensure_indexes(db)
    own = client is None
    client = client or httpx.AsyncClient()
    summary = {"fetched": 0, "rejected": 0, "new": 0, "failed": []}
    try:
        for commodity in s.commodities:
            try:
                raw = await fetch_rows(client, s.data_gov_api_key, s.agmarknet_resource_id,
                                       s.home_state, commodity)
            except PermissionError:
                raise
            except Exception as e:  # one bad commodity must not stop the rest
                log.warning("%s failed: %s", commodity, e)
                summary["failed"].append(commodity)
                continue
            clean = [r for r in (parse_record(x) for x in raw) if r]
            summary["fetched"] += len(raw)
            summary["rejected"] += len(raw) - len(clean)
            summary["new"] += await upsert_prices(db, clean)
    finally:
        if own:
            await client.aclose()
    return summary


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO)
    if not get_settings().commodities:
        raise SystemExit("Set TRACKED_COMMODITIES (comma separated). "
                         "Use scripts/probe_agmarknet.py to see exact names.")
    print(asyncio.run(run()))
