"""Resilient fetch + normalise layer for the data.gov.in daily mandi price feed.

Pure functions plus one async fetcher. There is no database code here, so it can
be unit tested offline. Run it directly for a live coverage check on real data:

    cd backend
    python -m app.services.agmarknet_fetch
"""
from __future__ import annotations

import asyncio
import os
import re
from datetime import datetime
from pathlib import Path
from urllib.parse import quote, urlencode

import httpx

DEFAULT_RESOURCE_ID = "9ef84268-d588-465a-a308-a864a43d0070"
BASE_URL = "https://api.data.gov.in/resource/{rid}"
PAGE_SIZE = 1000
RETRYABLE = {429, 500, 502, 503, 504}

# The feed files Kerala under "Keralam". Try each spelling until one has rows,
# so a future rename does not silently drop a state.
STATE_ALIASES = {"kerala": ["Keralam", "Kerala"]}

# data.gov.in hangs on httpx's default "python-httpx" User-Agent but answers curl and
# browsers in ~1s, so identify ourselves with a normal, descriptive agent string.
USER_AGENT = "Mozilla/5.0 (compatible; RCKI-FarmTech/1.0; +https://github.com/Chandrini/RCKI-FarmTech)"


def make_client() -> httpx.AsyncClient:
    """Client that gives up on a stuck request after 30s so the retry can try again."""
    return httpx.AsyncClient(
        timeout=httpx.Timeout(30.0, connect=10.0),
        headers={"User-Agent": USER_AGENT},
    )

def slugify(name: str) -> str:
    """'Tenkasi(Uzhavar Sandhai )' -> 'tenkasi-uzhavar-sandhai'.

    The feed spaces market names inconsistently, so everything keys on the slug.
    """
    return re.sub(r"[^a-z0-9]+", "-", str(name).lower()).strip("-")


def _raise_clean(resp):
    """Raise on 4xx/5xx without echoing the URL, which contains the API key."""
    if resp.is_error:
        raise httpx.HTTPStatusError(
            f"data.gov.in returned HTTP {resp.status_code}",
            request=resp.request,
            response=resp,
        )


async def _get_json(client, url, params, retries=5, base_delay=3.0):
    """GET with exponential backoff on timeouts, network errors and 429/5xx.

    Other 4xx errors (bad key, bad resource id) fail immediately.
    """
    for attempt in range(retries):
        last = attempt == retries - 1
        try:
            resp = await client.get(url, params=params)
        except (httpx.TimeoutException, httpx.TransportError):
            if last:
                raise
        else:
            if resp.status_code not in RETRYABLE:
                _raise_clean(resp)
                return resp.json()
            if last:
                _raise_clean(resp)
        await asyncio.sleep(base_delay * 2**attempt)
    raise RuntimeError("unreachable")


async def fetch_state_rows(
    client,
    api_key,
    state,
    resource_id=DEFAULT_RESOURCE_ID,
    base_delay=3.0,
    max_pages=20,
    verbose=False,
):
    """Fetch every row for a state, following pagination."""
    url = BASE_URL.format(rid=resource_id)
    for name in STATE_ALIASES.get(state.strip().lower(), [state]):
        rows = []
        for page in range(max_pages):
            params = {
                "api-key": api_key,
                "format": "json",
                "limit": PAGE_SIZE,
                "offset": page * PAGE_SIZE,
                "filters[state.keyword]": name,
            }
            # Percent-encode spaces as %20, not '+'; '+' is suspected of causing 502s.
            full_url = f"{url}?{urlencode(params, quote_via=quote)}"
            data = await _get_json(client, full_url, None, base_delay=base_delay)
            batch = data.get("records") or []
            rows.extend(batch)
            if verbose:
                print(f"  {name}: page {page + 1} done, {len(rows)} rows so far", flush=True)
            if len(batch) < PAGE_SIZE:
                break
        if rows:
            return rows
    return []


def _price(value):
    try:
        x = float(str(value).replace(",", "").strip())
    except (TypeError, ValueError):
        return None
    return x if x > 0 else None


def normalise_row(raw):
    """Clean one raw record. Returns None when the date or modal price is unusable.

    Prices are kept exactly as the feed reports them (check the unit per commodity).
    """
    try:
        day = datetime.strptime(raw["arrival_date"].strip(), "%d/%m/%Y").date()
    except (KeyError, AttributeError, ValueError):
        return None
    modal = _price(raw.get("modal_price"))
    if modal is None:
        return None
    market = " ".join(str(raw.get("market", "")).split())
    return {
        "date": day.isoformat(),
        "state": str(raw.get("state", "")).strip(),
        "district": str(raw.get("district", "")).strip(),
        "market": market,
        "market_slug": slugify(market),
        "commodity": " ".join(str(raw.get("commodity", "")).split()),
        "variety": str(raw.get("variety", "")).strip(),
        "grade": str(raw.get("grade", "")).strip(),
        "min_price": _price(raw.get("min_price")),
        "max_price": _price(raw.get("max_price")),
        "modal_price": modal,
    }


def doc_key(row):
    """Natural key for idempotent upserts: re-running the ingest never duplicates."""
    return "|".join(
        [row["date"], row["state"], row["market_slug"], row["commodity"], row["variety"], row["grade"]]
    ).lower()


def filter_rows(rows, commodities=None, market_keywords=None):
    """Keep rows for the given commodities and/or markets (slug substring match)."""
    wanted = {" ".join(c.split()).lower() for c in commodities} if commodities else None
    keys = [slugify(k) for k in market_keywords] if market_keywords else None
    out = []
    for r in rows:
        if wanted is not None and r["commodity"].lower() not in wanted:
            continue
        if keys is not None and not any(k in r["market_slug"] for k in keys):
            continue
        out.append(r)
    return out


def coverage(rows, market_keywords):
    """Rows per wanted market keyword. Zero means no data today, shown as a gap."""
    return {k: sum(1 for r in rows if slugify(k) in r["market_slug"]) for k in market_keywords}


# ---------- live check ----------
FARM_CROPS = [
    "Cucumbar(Kheera)", "Coconut", "Tender Coconut", "Amla(Nelli Kai)", "Lemon",
    "Chikoos(Sapota)", "Banana", "Banana - Green", "Guava",
]
WATCH_MARKETS = [
    "oddanchatram", "mattuthavani", "chinnamanur", "tenkasi", "dindigul", "theni",
    "anchal", "punalur", "parassala",
]


def _read_env(path: Path) -> dict:
    env = {}
    if path.exists():
        for line in path.read_text(encoding="utf-8").splitlines():
            if "=" in line and not line.lstrip().startswith("#"):
                k, v = line.split("=", 1)
                env[k.strip()] = v.strip().strip('"').strip("'")
    return env


def test_client_does_not_send_the_default_python_user_agent():
    client = af.make_client()
    assert "python-httpx" not in client.headers["user-agent"]
    assert "RCKI-FarmTech" in client.headers["user-agent"]

async def _main():
    env = {**_read_env(Path(__file__).resolve().parents[2] / ".env"), **os.environ}
    key = env.get("DATA_GOV_API_KEY")
    if not key:
        raise SystemExit("DATA_GOV_API_KEY not found in backend/.env")
    rid = env.get("AGMARKNET_RESOURCE_ID", DEFAULT_RESOURCE_ID)
    async with make_client() as client:
        raw = []
        for state in ("Tamil Nadu", "Kerala"):
            got = await fetch_state_rows(client, key, state, rid, verbose=True)
            print(f"{state}: {len(got)} raw rows")
            raw += got
    rows = [r for r in map(normalise_row, raw) if r]
    print(f"usable rows: {len(rows)} of {len(raw)}")
    mine = filter_rows(rows, commodities=FARM_CROPS)
    print("\nYour crops, rows per commodity:")
    for c in FARM_CROPS:
        print(f"  {c:<22}{sum(1 for r in mine if r['commodity'] == c)}")
    print("\nWatched markets, rows today:")
    for k, n in coverage(rows, WATCH_MARKETS).items():
        print(f"  {k:<14}{n}")


if __name__ == "__main__":
    asyncio.run(_main())