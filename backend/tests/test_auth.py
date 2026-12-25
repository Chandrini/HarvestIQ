async def test_first_user_is_owner_then_closed(client):
    r = await client.post("/api/auth/register", json={"invite_code": "test-invite-only", "email": "a@b.co", "password": "longenough1"})
    assert r.status_code == 201
    r2 = await client.post("/api/auth/register", json={"invite_code": "test-invite-only", "email": "x@y.co", "password": "longenough1"})
    assert r2.status_code == 403


async def test_login_and_me(client):
    await client.post("/api/auth/register", json={"invite_code": "test-invite-only", "email": "a@b.co", "password": "longenough1"})
    bad = await client.post("/api/auth/login", json={"email": "a@b.co", "password": "wrongpass12"})
    assert bad.status_code == 401
    tok = (await client.post("/api/auth/login", json={"email": "A@b.co", "password": "longenough1"})).json()
    me = await client.get("/api/auth/me", headers={"Authorization": f"Bearer {tok['access_token']}"})
    assert me.json() == {"email": "a@b.co"}
    assert (await client.get("/api/auth/me")).status_code == 401
    assert (await client.get("/api/auth/me", headers={"Authorization": "Bearer junk"})).status_code == 401


async def test_short_password_rejected(client):
    r = await client.post("/api/auth/register", json={"invite_code": "test-invite-only", "email": "a@b.co", "password": "short"})
    assert r.status_code == 422


async def test_invite_and_concurrent_registration(client, db):
    import asyncio

    body = {"email": "one@example.org", "password": "longenough1"}
    path = "/api/auth/register"
    assert (await client.post(path, json=body)).status_code == 403
    assert (await client.post(path, json={**body, "invite_code": "bad"})).status_code == 403
    body["invite_code"] = "test-invite-only"
    results = await asyncio.gather(client.post(path, json=body),
                                   client.post(path, json={**body, "email": "two@example.org"}))
    assert sorted(r.status_code for r in results) == [201, 403]
    assert await db.users.count_documents({}) == 1


async def test_legacy_user_blocks_registration(client, db):
    await db.users.insert_one({"email": "existing@example.org"})
    result = await client.post("/api/auth/register", json={
        "email": "new@example.org", "password": "longenough1", "invite_code": "test-invite-only"})
    assert result.status_code == 403


async def test_blank_invite_allows_existing_login_only(client, db, monkeypatch):
    from app.config import get_settings
    from app.core.security import hash_password

    settings = get_settings()
    monkeypatch.setattr(settings, "invite_code", " ")
    settings.validate_api()
    body = {"email": "existing@example.org", "password": "longenough1"}
    assert (await client.post("/api/auth/register", json={**body, "invite_code": " "})).status_code == 403
    await db.users.insert_one({"email": body["email"], "password_hash": hash_password(body["password"])})
    assert (await client.post("/api/auth/login", json=body)).status_code == 200
