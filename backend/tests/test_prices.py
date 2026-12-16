from datetime import date

from app.services.agmarknet import parse_record
from app.services.prices import compare_markets, price_trend, upsert_prices
from tests.conftest import row

TODAY = date(2026, 11, 29)
def rec(**kw):
    return parse_record(row(**kw))


async def test_upsert_is_idempotent(db):
    batch = [rec(), rec(market="Salem", district="Salem")]
    assert await upsert_prices(db, batch) == 2
    assert await upsert_prices(db, batch) == 0
    assert await db.mandi_prices.count_documents({}) == 2


async def test_compare_ranks_flags_and_drops_stale(db):
    await upsert_prices(db, [
        rec(market="Chennai", date=TODAY.isoformat(), modal="2300"),
        rec(market="Salem", district="Salem", date=TODAY.isoformat(), lo="2400", hi="3000", modal="2700"),
        rec(market="Madurai", district="Madurai", date=TODAY.isoformat(), lo="1500", hi="2100", modal="1800"),
        rec(market="Old", district="Old", date="2026-11-01", modal="9000", hi="9500", lo="8000"),
    ])
    out = await compare_markets(db, "Tomato", district="Salem", today=TODAY)
    names = [m["market"] for m in out["markets"]]
    assert names == ["Salem", "Chennai", "Madurai"]  # best price first, stale excluded
    assert out["median_per_quintal"] == 2300
    assert out["markets"][0]["is_home_district"] is True
    assert out["markets"][0]["modal_per_kg"] == 27.0
    assert out["markets"][2]["vs_median_pct"] < 0


async def test_compare_empty(db):
    out = await compare_markets(db, "Nothing", today=TODAY)
    assert out["markets"] == []


async def test_trend_signal_and_ma(db):
    prices = [1000, 1000, 1000, 1000, 1000, 1000, 1000, 1200]  # last 8 days, spike at the end
    days = [f"2026-11-{22 + i:02d}" for i in range(8)]
    await upsert_prices(db, [rec(date=d, lo="500", hi="2000", modal=str(p)) for d, p in zip(days, prices)])
    t = await price_trend(db, "Tomato", today=TODAY)
    assert t["change_7d_pct"] == 20.0 and t["signal"] == "rising"
    assert t["series"][-1]["ma7"] < 1200  # smoothed


async def test_trend_needs_history(db):
    await upsert_prices(db, [rec()])
    assert (await price_trend(db, "Tomato", today=TODAY))["signal"] == "insufficient data"


async def test_api_endpoints(client, db):
    await upsert_prices(db, [rec(date=date.today().isoformat())])
    r = await client.get("/api/prices/commodities")
    assert r.json() == {"commodities": ["Tomato"]}
    r = await client.get("/api/prices/compare", params={"commodity": "Tomato"})
    assert r.status_code == 200 and r.json()["markets"][0]["market"] == "Chennai"
    assert (await client.get("/api/prices/trend", params={"commodity": "Rice"})).status_code == 404


async def test_demo_flag_and_replacement_by_real_data(db, monkeypatch):
    import httpx

    from app.config import get_settings
    from app.jobs.ingest import run
    demo = dict(rec(date=date.today().isoformat()), source="demo", market="Fake", variety="Local")
    await upsert_prices(db, [demo])
    assert (await compare_markets(db, "Tomato", today=date.today()))["demo"] is True

    monkeypatch.setattr(get_settings(), "tracked_commodities", "Tomato")
    handler = lambda r: httpx.Response(200, json={"records": [row(date=date.today().strftime("%d/%m/%Y"))]})  # noqa: E731
    async with httpx.AsyncClient(transport=httpx.MockTransport(handler)) as c:
        await run(db=db, client=c)
    out = await compare_markets(db, "Tomato", today=date.today())
    assert out["demo"] is False and [m["market"] for m in out["markets"]] == ["Chennai"]

async def test_coverage_reports_distinct_home_state_markets(client, db, monkeypatch):
    from app.config import get_settings

    monkeypatch.setattr(get_settings(), "tracked_commodities", "tomato,Rice")
    await upsert_prices(db, [
        rec(date="2026-11-27"),
        rec(date="2026-11-29"),
        rec(market="Salem", district="Salem"),
        dict(rec(market="Preview", date="2026-11-30"), source="demo"),
        dict(rec(market="Kochi", date="2026-11-30"), state="Kerala"),
    ])
    response = await client.get("/api/prices/coverage")
    assert response.status_code == 200
    assert response.json() == {
        "state": "Tamil Nadu",
        "last_successful_sync": None,
        "commodities": [
            {"commodity": "Rice", "market_count": 0, "latest_date": None},
            {"commodity": "Tomato", "market_count": 2, "latest_date": "2026-11-29"},
        ],
    }


async def test_coverage_empty_without_configured_commodities(client):
    response = await client.get("/api/prices/coverage")
    assert response.status_code == 200
    assert response.json() == {"state": "Tamil Nadu", "commodities": [], "last_successful_sync": None}


async def test_two_recent_quotes_do_not_imply_a_weekly_change(db):
    await upsert_prices(db, [rec(date="2026-11-27"), rec(date="2026-11-29")])
    trend = await price_trend(db, "Tomato", today=TODAY)
    assert trend["change_7d_pct"] is None


async def test_compare_separates_older_reports_and_excludes_future_quotes(db):
    await upsert_prices(db, [
        rec(market="Chennai", date=TODAY.isoformat()),
        rec(market="Salem", district="Salem", date="2026-11-28", modal="2400", hi="3000"),
        rec(market="Future", date="2026-11-30"),
    ])
    out = await compare_markets(db, "Tomato", today=TODAY)
    assert [m["market"] for m in out["markets"]] == ["Chennai"]
    assert [m["market"] for m in out["older_markets"]] == ["Salem"]
    assert out["report_date"] == TODAY.isoformat()
    trend = await price_trend(db, "Tomato", today=TODAY)
    assert [p["date"] for p in trend["series"]] == ["2026-11-28", TODAY.isoformat()]
