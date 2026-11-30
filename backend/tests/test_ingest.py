import httpx
import pytest

from app.config import get_settings
from app.jobs.ingest import run
from tests.conftest import row


def configure(monkeypatch, tracked="Tomato,Onion", extra="", markets=""):
    s = get_settings()
    monkeypatch.setattr(s, "tracked_commodities", tracked)
    monkeypatch.setattr(s, "home_state", "Tamil Nadu")
    monkeypatch.setattr(s, "extra_states", extra)
    monkeypatch.setattr(s, "watched_markets", markets)


def feed(rows_by_state, fail=()):
    """Mock data.gov.in: the fetcher asks once per state, filtered by state name."""
    def handler(req: httpx.Request):
        state = req.url.params["filters[state.keyword]"]
        if state in fail:
            return httpx.Response(500)
        return httpx.Response(200, json={"records": rows_by_state.get(state, [])})
    return handler


async def go(db, handler):
    async with httpx.AsyncClient(transport=httpx.MockTransport(handler)) as c:
        return await run(db=db, client=c, base_delay=0)


async def test_ingest_is_idempotent_and_counts_rejects(db, monkeypatch):
    configure(monkeypatch)
    rows = {"Tamil Nadu": [row(), row(modal="NR"), row(commodity="Banana")]}
    first = await go(db, feed(rows))
    again = await go(db, feed(rows))
    assert first == {"fetched": 2, "rejected": 1, "skipped": 0, "new": 1, "failed": []}
    assert again["new"] == 0


async def test_failed_state_is_reported_but_others_still_load(db, monkeypatch):
    configure(monkeypatch, extra="Kerala")
    rows = {"Tamil Nadu": [row()], "Keralam": [row(market="Anchal Market", State="Keralam")]}
    summary = await go(db, feed(rows, fail=("Keralam",)))
    assert summary["new"] == 1 and summary["failed"] == ["Kerala"]


async def test_kerala_spelling_alias_is_followed(db, monkeypatch):
    configure(monkeypatch, extra="Kerala")
    rows = {"Tamil Nadu": [row()], "Keralam": [row(market="Anchal Market", State="Keralam")]}
    summary = await go(db, feed(rows))
    assert summary["new"] == 2 and summary["failed"] == []


async def test_only_watched_markets_are_stored(db, monkeypatch):
    configure(monkeypatch, markets="tenkasi")
    rows = {"Tamil Nadu": [row(market="Tenkasi(Uzhavar Sandhai )"), row(market="Chennai")]}
    summary = await go(db, feed(rows))
    assert summary["new"] == 1 and summary["skipped"] == 1


async def test_market_name_spacing_cannot_create_duplicates(db, monkeypatch):
    configure(monkeypatch)
    await go(db, feed({"Tamil Nadu": [row(market="Tenkasi(Uzhavar Sandhai )")]}))
    again = await go(db, feed({"Tamil Nadu": [row(market="Tenkasi(Uzhavar Sandhai)")]}))
    assert again["new"] == 0
    assert await db.mandi_prices.count_documents({}) == 1


async def test_bad_key_aborts(db, monkeypatch):
    configure(monkeypatch, tracked="Tomato")
    handler = lambda r: httpx.Response(403)  # noqa: E731
    with pytest.raises(PermissionError):
        await go(db, handler)


async def test_empty_tracked_commodities_is_an_error_not_a_silent_noop(db, monkeypatch):
    configure(monkeypatch, tracked="")
    with pytest.raises(RuntimeError, match="TRACKED_COMMODITIES"):
        await go(db, feed({}))