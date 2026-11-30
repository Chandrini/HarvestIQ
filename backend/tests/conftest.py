import pytest
from httpx import ASGITransport, AsyncClient
from mongomock_motor import AsyncMongoMockClient

from app.config import get_settings
from app.database import ensure_indexes, get_db
from app.main import app


@pytest.fixture(autouse=True)
def hermetic_settings(monkeypatch):
    """Tests must not depend on whatever is in the developer's local .env."""
    s = get_settings()
    for name, value in {
        "watched_markets": "", "extra_states": "", "home_state": "Tamil Nadu", "tracked_commodities": "",
    }.items():
        monkeypatch.setattr(s, name, value)

@pytest.fixture
async def db():
    d = AsyncMongoMockClient()["test"]
    await ensure_indexes(d)
    return d


@pytest.fixture
async def client(db):
    app.dependency_overrides[get_db] = lambda: db
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://t") as c:
        yield c
    app.dependency_overrides.clear()


def row(market="Chennai", district="Chennai", commodity="Tomato", date="2026-11-28",
        lo="2000", hi="2600", modal="2300", **kw):
    return {"State": "Tamil Nadu", "District": district, "Market": market, "Commodity": commodity,
            "Variety": "Local", "Grade": "FAQ", "Arrival_Date": date,
            "Min_Price": lo, "Max_Price": hi, "Modal_Price": modal, **kw}
