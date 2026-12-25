import pytest

from app.config import get_settings
from app.core.security import create_token
from app.services import farm_agent


@pytest.mark.parametrize("action", ["login", "register"])
async def test_auth_throttle(client, monkeypatch, action):
    monkeypatch.setattr(get_settings(), "auth_per_minute", 1)
    path = "/api/auth/" + action
    body = {"email": "a@b.co", "password": "wrongpass"}
    assert (await client.post(path, json=body)).status_code in {401, 403}
    r = await client.post(path, json=body, headers={"X-Forwarded-For": "192.0.2.1"})
    assert r.status_code == 429 and 0 < int(r.headers["retry-after"]) <= 60


async def test_separate_chat_and_shared_scan_limits(client, monkeypatch):
    monkeypatch.setattr(get_settings(), "scan_per_minute", 1)
    monkeypatch.setattr(get_settings(), "chat_per_minute", 1)
    client.headers["Authorization"] = "Bearer " + create_token("a@b.co")
    files = {"file": ("x", b"invalid")}
    assert (await client.post("/api/disease/scan", files=files)).status_code == 422
    assert (await client.post("/api/disease/predict", files=files)).status_code == 429
    for status in (200, 429):
        r = await client.post("/api/farm/chat", data={"message": "I harvested cucumber today"})
        assert r.status_code == status


async def test_daily_cap_counts_both_model_calls(client, monkeypatch):
    calls = []

    async def fake(*args, **kwargs):
        calls.append(1)
        return farm_agent.Plan()

    monkeypatch.setattr(get_settings(), "daily_model_calls", 1)
    monkeypatch.setattr(farm_agent, "model", fake)
    for email in ("a@b.co", "b@c.co"):
        client.headers["Authorization"] = "Bearer " + create_token(email)
        r = await client.post("/api/farm/chat", data={"message": "Hello"})
        assert r.status_code == 429 and "Daily" in r.text
    assert len(calls) == 1


@pytest.mark.parametrize("action", ["login", "register"])
async def test_proxy_chain_isolates_clients_and_ignores_forged_prefix(client, monkeypatch, action):
    from httpx import ASGITransport, AsyncClient
    from uvicorn.middleware.proxy_headers import ProxyHeadersMiddleware

    from app.main import app

    monkeypatch.setattr(get_settings(), "auth_per_minute", 1)
    wrapped = ProxyHeadersMiddleware(app, trusted_hosts="192.0.2.1,192.0.2.16/28")
    body = {"email": "user@example.org", "password": "wrongpass"}

    async def attempt(peer, forwarded):
        transport = ASGITransport(app=wrapped, client=(peer, 1234))
        async with AsyncClient(transport=transport, base_url="http://test") as proxy:
            result = await proxy.post("/api/auth/" + action, json=body,
                                      headers={"X-Forwarded-For": forwarded})
            return result.status_code

    denied = 401 if action == "login" else 403
    assert await attempt("192.0.2.1", "198.51.100.1, 192.0.2.18") == denied
    assert await attempt("192.0.2.1", "198.51.100.2, 192.0.2.18") == denied
    assert await attempt("192.0.2.1", "203.0.113.1, 198.51.100.1, 192.0.2.18") == 429
    assert await attempt("203.0.113.2", "198.51.100.3") == denied
    assert await attempt("203.0.113.2", "198.51.100.4") == 429
