import asyncio

import httpx
import pytest

from app.services import agmarknet_fetch as af


def raw(**over):
    base = {
        "state": "Tamil Nadu", "district": "Tenkasi",
        "market": "Tenkasi(Uzhavar Sandhai )", "commodity": "Banana",
        "variety": "Other", "grade": "FAQ", "arrival_date": "29/11/2026",
        "min_price": 1000, "max_price": 1400, "modal_price": 1200,
    }
    base.update(over)
    return base


def client_for(handler):
    return httpx.AsyncClient(transport=httpx.MockTransport(handler))


def test_slugify_ignores_inconsistent_spacing():
    assert af.slugify("Tenkasi(Uzhavar Sandhai )") == "tenkasi-uzhavar-sandhai"
    assert af.slugify("Gandhigramam(Uzhavar Sandhai)") == "gandhigramam-uzhavar-sandhai"
    assert af.slugify("Valakom  VFPCK Market") == "valakom-vfpck-market"


def test_normalise_row_cleans_valid_record():
    row = af.normalise_row(raw())
    assert row["date"] == "2026-11-29"
    assert row["market_slug"] == "tenkasi-uzhavar-sandhai"
    assert row["modal_price"] == 1200.0


@pytest.mark.parametrize(
    "bad",
    [{"arrival_date": "2026-11-29"}, {"arrival_date": None}, {"modal_price": "NA"}, {"modal_price": 0}],
)
def test_normalise_row_rejects_unusable_records(bad):
    assert af.normalise_row(raw(**bad)) is None


def test_missing_min_max_is_kept_as_none():
    row = af.normalise_row(raw(min_price="NA", max_price=""))
    assert row["min_price"] is None and row["max_price"] is None


def test_doc_key_is_stable_across_spacing():
    a = af.normalise_row(raw(market="Tenkasi(Uzhavar Sandhai )"))
    b = af.normalise_row(raw(market="Tenkasi(Uzhavar Sandhai)"))
    assert af.doc_key(a) == af.doc_key(b)


def test_pagination_collects_all_pages():
    calls = []

    def handler(request):
        offset = int(request.url.params["offset"])
        calls.append(offset)
        n = 1000 if offset == 0 else 5
        return httpx.Response(200, json={"records": [raw()] * n})

    async def go():
        async with client_for(handler) as c:
            return await af.fetch_state_rows(c, "k", "Tamil Nadu", base_delay=0)

    rows = asyncio.run(go())
    assert len(rows) == 1005 and calls == [0, 1000]


def test_retries_on_503_then_succeeds():
    attempts = {"n": 0}

    def handler(request):
        attempts["n"] += 1
        if attempts["n"] == 1:
            return httpx.Response(503)
        return httpx.Response(200, json={"records": [raw()]})

    async def go():
        async with client_for(handler) as c:
            return await af.fetch_state_rows(c, "k", "Tamil Nadu", base_delay=0)

    assert len(asyncio.run(go())) == 1 and attempts["n"] == 2


def test_retries_on_timeout_then_succeeds():
    attempts = {"n": 0}

    def handler(request):
        attempts["n"] += 1
        if attempts["n"] < 3:
            raise httpx.ReadTimeout("slow", request=request)
        return httpx.Response(200, json={"records": [raw()]})

    async def go():
        async with client_for(handler) as c:
            return await af.fetch_state_rows(c, "k", "Tamil Nadu", base_delay=0)

    assert len(asyncio.run(go())) == 1 and attempts["n"] == 3


def test_gives_up_after_retries():
    def handler(request):
        return httpx.Response(503)

    async def go():
        async with client_for(handler) as c:
            return await af.fetch_state_rows(c, "k", "Tamil Nadu", base_delay=0)

    with pytest.raises(httpx.HTTPStatusError):
        asyncio.run(go())


def test_bad_key_fails_fast_without_retry():
    attempts = {"n": 0}

    def handler(request):
        attempts["n"] += 1
        return httpx.Response(401)

    async def go():
        async with client_for(handler) as c:
            return await af.fetch_state_rows(c, "bad", "Tamil Nadu", base_delay=0)

    with pytest.raises(httpx.HTTPStatusError):
        asyncio.run(go())
    assert attempts["n"] == 1


def test_kerala_alias_falls_back_when_first_spelling_is_empty():
    seen = []

    def handler(request):
        name = request.url.params["filters[state.keyword]"]
        seen.append(name)
        return httpx.Response(200, json={"records": [raw(state=name)] if name == "Kerala" else []})

    async def go():
        async with client_for(handler) as c:
            return await af.fetch_state_rows(c, "k", "Kerala", base_delay=0)

    rows = asyncio.run(go())
    assert seen == ["Keralam", "Kerala"] and rows[0]["state"] == "Kerala"


def test_filter_rows_and_coverage():
    rows = [
        af.normalise_row(raw()),
        af.normalise_row(raw(commodity="Tomato")),
        af.normalise_row(raw(market="Anchal Market", commodity="Banana")),
    ]
    mine = af.filter_rows(rows, commodities=["banana"])
    assert len(mine) == 2
    only_tenkasi = af.filter_rows(rows, market_keywords=["tenkasi"])
    assert len(only_tenkasi) == 2
    cov = af.coverage(rows, ["tenkasi", "anchal", "oddanchatram"])
    assert cov == {"tenkasi": 2, "anchal": 1, "oddanchatram": 0}



async def test_client_does_not_send_the_default_python_user_agent(monkeypatch):
    monkeypatch.setenv("NO_PROXY", "*")
    monkeypatch.setenv("no_proxy", "*")
    async with af.make_client() as client:
        assert "python-httpx" not in client.headers["user-agent"]
        assert "RCKI-FarmTech" in client.headers["user-agent"]
