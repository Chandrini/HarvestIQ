from datetime import date, datetime, timedelta, timezone
from statistics import mean, median

from pymongo import UpdateOne

KEY = ("state", "district", "market", "commodity", "variety", "grade", "date")


async def upsert_prices(db, records: list[dict]) -> int:
    """Idempotent: re-running never duplicates. Returns number of new rows."""
    if not records:
        return 0
    ops = [
        UpdateOne({k: r[k] for k in KEY}, {"$set": {"source": "agmarknet", **r}}, upsert=True)
        for r in records
    ]
    res = await db.mandi_prices.bulk_write(ops, ordered=False)
    return res.upserted_count


async def list_commodities(db) -> list[str]:
    return sorted(await db.mandi_prices.distinct("commodity"))


async def coverage(db, state: str, commodities: list[str]) -> dict:
    """Summarize stored Agmarknet reports by commodity in the home state."""
    groups = db.mandi_prices.aggregate([
        {"$match": {"state": state, "source": "agmarknet"}},
        {"$group": {
            "_id": "$commodity",
            "markets": {"$addToSet": {"district": "$district", "market": "$market"}},
            "latest_date": {"$max": "$date"},
        }},
    ])
    reported = {
        row["_id"].casefold(): {
            "commodity": row["_id"],
            "market_count": len(row["markets"]),
            "latest_date": row["latest_date"],
        }
        async for row in groups
    }
    if commodities:
        rows = [
            reported.get(key, {"commodity": name, "market_count": 0, "latest_date": None})
            for key, name in {name.casefold(): name for name in commodities}.items()
        ]
    else:
        rows = list(reported.values())
    sync = await db.mandi_sync.find_one({"_id": state})
    return {"state": state, "last_successful_sync": sync.get("completed_at") if sync else None,
            "commodities": sorted(rows, key=lambda row: row["commodity"].casefold())}


async def compare_markets(
    db, commodity: str, district: str | None = None, max_age_days: int = 3,
    today: date | None = None,
) -> dict:
    """Rank markets by latest modal price. Stale markets are excluded, not averaged in."""
    today = today or datetime.now(timezone(timedelta(hours=5, minutes=30))).date()
    cutoff = (today - timedelta(days=max_age_days)).isoformat()
    docs = await db.mandi_prices.find(
        {"commodity": commodity, "date": {"$gte": cutoff, "$lte": today.isoformat()}}
    ).to_list(5000)

    latest: dict[tuple, str] = {}
    for d in docs:
        k = (d["district"], d["market"])
        latest[k] = max(latest.get(k, ""), d["date"])
    by_market: dict[tuple, list[float]] = {}
    for d in docs:
        k = (d["district"], d["market"])
        if d["date"] == latest[k]:
            by_market.setdefault(k, []).append(d["modal_price"])

    rows = [
        {"market": m, "district": dist, "date": latest[(dist, m)],
         "modal_per_quintal": round(mean(p), 2), "modal_per_kg": round(mean(p) / 100, 2),
         "is_home_district": bool(district) and dist.lower() == district.lower()}
        for (dist, m), p in by_market.items()
    ]
    older = sorted((r for r in rows if r["date"] != today.isoformat()),
                   key=lambda r: (r["date"], r["modal_per_quintal"]), reverse=True)
    rows = [r for r in rows if r["date"] == today.isoformat()]
    if not rows:
        return {
            "commodity": commodity, "median_per_quintal": None,
            "demo": any(d.get("source") == "demo" for d in docs),
            "markets": [], "older_markets": older, "report_date": today.isoformat(),
        }
    med = median(r["modal_per_quintal"] for r in rows)
    for r in rows:
        r["vs_median_pct"] = round((r["modal_per_quintal"] - med) / med * 100, 1)
    rows.sort(key=lambda r: r["modal_per_quintal"], reverse=True)
    for i, r in enumerate(rows, 1):
        r["rank"] = i
    demo = any(d.get("source") == "demo" for d in docs)
    return {"commodity": commodity, "median_per_quintal": round(med, 2), "demo": demo, "markets": rows,
            "older_markets": older, "report_date": today.isoformat()}


async def price_trend(db, commodity: str, market: str | None = None, days: int = 30,
                      today: date | None = None) -> dict:
    today = today or datetime.now(timezone(timedelta(hours=5, minutes=30))).date()
    q: dict = {
        "commodity": commodity,
        "date": {"$gte": (today - timedelta(days=days)).isoformat(), "$lte": today.isoformat()},
    }
    if market:
        q["market"] = market
    docs = await db.mandi_prices.find(q).to_list(20000)
    daily: dict[str, list[float]] = {}
    for d in docs:
        daily.setdefault(d["date"], []).append(d["modal_price"])
    dates = sorted(daily)
    series = [{"date": d, "modal_per_quintal": round(mean(daily[d]), 2)} for d in dates]
    for i, p in enumerate(series):
        window = [s["modal_per_quintal"] for s in series[max(0, i - 6): i + 1]]
        p["ma7"] = round(mean(window), 2)

    change = None
    signal = "insufficient data"
    if len(series) >= 2:
        last = series[-1]
        base_date = (date.fromisoformat(last["date"]) - timedelta(days=7)).isoformat()
        ref = next((s for s in series if s["date"] == base_date), None)
        if ref is not None:
            change = round((last["modal_per_quintal"] - ref["modal_per_quintal"])
                           / ref["modal_per_quintal"] * 100, 1)
            signal = "rising" if change > 3 else "falling" if change < -3 else "steady"
    demo = any(d.get("source") == "demo" for d in docs)
    return {"commodity": commodity, "market": market, "series": series,
            "change_7d_pct": change, "signal": signal, "demo": demo}
