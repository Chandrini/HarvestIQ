"""Daily mandi price ingest.

One request series per state (not per commodity), filtered locally, then upserted
idempotently. Run it with:  python -m app.jobs.ingest
"""
import asyncio
import sys
from datetime import datetime, timezone

import httpx

from app.config import get_settings
from app.database import ensure_indexes, get_db
from app.services.agmarknet import _norm, parse_record
from app.services.agmarknet_fetch import fetch_state_rows, make_client, slugify
from app.services.commodity_names import commodity_key
from app.services.prices import upsert_prices


def _field(raw: dict, name: str) -> str:
    for key, value in raw.items():
        if _norm(key) == name:
            return str(value)
    return ""


async def run(db=None, client=None, base_delay: float = 3.0) -> dict:
    """Fetch, filter and store prices. Returns a summary of what happened.

    fetched  : rows for the tracked commodities
    rejected : of those, rows that failed validation (bad price, bad date, ...)
    skipped  : valid rows outside the watched markets
    new      : rows newly inserted (re-running adds 0)
    failed   : states whose fetch failed after all retries
    """
    s = get_settings()
    wanted = {commodity_key(c) for c in s.commodities}
    if not wanted:
        raise RuntimeError("TRACKED_COMMODITIES is empty: nothing to ingest")
    keywords = [slugify(m) for m in s.markets]

    db = get_db() if db is None else db
    await ensure_indexes(db)
    own_client = client is None
    client = make_client() if own_client else client

    summary = {"fetched": 0, "rejected": 0, "skipped": 0, "new": 0, "failed": []}
    try:
        for state in [s.home_state, *s.extra_state_list]:
            try:
                raw = await fetch_state_rows(
                    client, s.data_gov_api_key, state, s.agmarknet_resource_id,
                    base_delay=base_delay, verbose=True,
                )
            except httpx.HTTPStatusError as exc:
                if exc.response.status_code in (401, 403):
                    raise PermissionError("data.gov.in rejected the API key") from None
                print(f"  {state}: failed ({exc})", flush=True)
                summary["failed"].append(state)
                continue
            except httpx.HTTPError as exc:
                print(f"  {state}: failed ({type(exc).__name__})", flush=True)
                summary["failed"].append(state)
                continue

            tracked = [r for r in raw if commodity_key(_field(r, "commodity")) in wanted]
            parsed = [p for p in map(parse_record, tracked) if p]
            keep = [p for p in parsed if not keywords or any(k in slugify(p["market"]) for k in keywords)]
            newest = max((p["date"] for p in keep), default="none")
            print(f"{state}: {len(keep)} matching rows after market filters; latest report {newest}", flush=True)
            summary["fetched"] += len(tracked)
            summary["rejected"] += len(tracked) - len(parsed)
            summary["skipped"] += len(parsed) - len(keep)
            summary["new"] += await upsert_prices(db, keep)
            if keep:
                # Real data supersedes demo rows, but only for commodities that now have some.
                await db.mandi_prices.delete_many({
                    "source": "demo",
                    "commodity": {"$in": sorted({p["commodity"] for p in keep})},
                })
            await db.mandi_sync.update_one(
                {"_id": state}, {"$set": {"completed_at": datetime.now(timezone.utc).isoformat()}}, upsert=True
            )
    finally:
        if own_client:
            await client.aclose()
    return summary


if __name__ == "__main__":
    result = asyncio.run(run())
    print(result)
    if result["failed"]:
        sys.exit(75)  # Feed request failed after retries. Allow a second runner to try.