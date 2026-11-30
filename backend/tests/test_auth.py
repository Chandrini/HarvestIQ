async def test_first_user_is_owner_then_closed(client):
    r = await client.post("/api/auth/register", json={"email": "a@b.co", "password": "longenough1"})
    assert r.status_code == 201
    r2 = await client.post("/api/auth/register", json={"email": "x@y.co", "password": "longenough1"})
    assert r2.status_code == 403


async def test_login_and_me(client):
    await client.post("/api/auth/register", json={"email": "a@b.co", "password": "longenough1"})
    bad = await client.post("/api/auth/login", json={"email": "a@b.co", "password": "wrongpass12"})
    assert bad.status_code == 401
    tok = (await client.post("/api/auth/login", json={"email": "A@b.co", "password": "longenough1"})).json()
    me = await client.get("/api/auth/me", headers={"Authorization": f"Bearer {tok['access_token']}"})
    assert me.json() == {"email": "a@b.co"}
    assert (await client.get("/api/auth/me")).status_code == 401
    assert (await client.get("/api/auth/me", headers={"Authorization": "Bearer junk"})).status_code == 401


async def test_short_password_rejected(client):
    r = await client.post("/api/auth/register", json={"email": "a@b.co", "password": "short"})
    assert r.status_code == 422
