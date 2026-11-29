import httpx

from app.config import get_settings
from app.jobs.ingest import run
from tests.conftest import row


async def test_ingest_end_to_end_with_failures(db, monkeypatch):
    monkeypatch.setattr(get_settings(), "tracked_commodities", "Tomato,Onion")

    def handler(req: httpx.Request):
        if req.url.params["filters[commodity]"] == "Onion":
            return httpx.Response(500)
        return httpx.Response(200, json={"records": [row(), row(modal="NR")]})

    async with httpx.AsyncClient(transport=httpx.MockTransport(handler)) as c:
        s = await run(db=db, client=c)
        again = await run(db=db, client=c)
    assert s == {"fetched": 2, "rejected": 1, "new": 1, "failed": ["Onion"]}
    assert again["new"] == 0


async def test_bad_key_aborts(db, monkeypatch):
    import pytest
    monkeypatch.setattr(get_settings(), "tracked_commodities", "Tomato")
    async with httpx.AsyncClient(transport=httpx.MockTransport(lambda r: httpx.Response(403))) as c:
        with pytest.raises(PermissionError):
            await run(db=db, client=c)
