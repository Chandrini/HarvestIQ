"""Client + parser for the Agmarknet daily mandi price feed on data.gov.in.

Field names on data.gov.in have changed over the years (min_price / Min_x0020_Price /
Min Price), so keys are normalised before lookup instead of hard-coded.
"""
import re
from datetime import date, datetime

import httpx

BASE = "https://api.data.gov.in/resource"
PAGE = 500


def _norm(key: str) -> str:
    return re.sub(r"[^a-z0-9]", "", key.lower().replace("_x0020_", ""))

def clean_market(name: str) -> str:
    """'Tenkasi(Uzhavar Sandhai )' -> 'Tenkasi(Uzhavar Sandhai)'.

    The feed spaces market names inconsistently. The market name is part of the
    upsert key, so without this a spacing change would create a duplicate market.
    """
    s = " ".join(str(name).split())
    s = re.sub(r"\s*\(\s*", "(", s)
    return re.sub(r"\s*\)", ")", s)


def _price(v) -> float | None:
    try:
        f = float(str(v).replace(",", "").strip())
    except (TypeError, ValueError):
        return None  # "NR", "", None
    return f if f > 0 else None


def _date(v) -> date | None:
    for fmt in ("%d/%m/%Y", "%Y-%m-%d", "%d-%m-%Y"):
        try:
            return datetime.strptime(str(v).strip(), fmt).date()
        except ValueError:
            continue
    return None


def parse_record(raw: dict) -> dict | None:
    """Return a clean record, or None if the row is unusable."""
    r = {_norm(k): v for k, v in raw.items()}
    market, commodity = clean_market(r.get("market", "")), str(r.get("commodity", "")).strip()   
    lo, hi, modal = _price(r.get("minprice")), _price(r.get("maxprice")), _price(r.get("modalprice"))
    d = _date(r.get("arrivaldate"))
    if not (market and commodity and d and lo and hi and modal) or lo > hi:
        return None
    if not (lo <= modal <= hi):
        return None
    return {
        "state": str(r.get("state", "")).strip(),
        "district": str(r.get("district", "")).strip(),
        "market": market,
        "commodity": commodity,
        "variety": str(r.get("variety", "")).strip() or "Other",
        "grade": str(r.get("grade", "")).strip() or "FAQ",
        "date": d.isoformat(),
        "min_price": lo,  # Rs per quintal
        "max_price": hi,
        "modal_price": modal,
    }


async def fetch_rows(
    client: httpx.AsyncClient, api_key: str, resource_id: str, state: str, commodity: str
) -> list[dict]:
    rows: list[dict] = []
    offset = 0
    while True:
        resp = await client.get(
            f"{BASE}/{resource_id}",
            params={
                "api-key": api_key, "format": "json", "limit": PAGE, "offset": offset,
                "filters[state]": state, "filters[commodity]": commodity,
            },
            timeout=45,
        )
        if resp.status_code in (401, 403):
            raise PermissionError("data.gov.in rejected the API key")
        resp.raise_for_status()
        batch = resp.json().get("records", [])
        rows += batch
        if len(batch) < PAGE:
            return rows
        offset += PAGE
