import io

from PIL import Image

from app.services import farm_agent as agent


async def login(client):
    r = await client.post("/api/auth/register", json={"email": "farm@example.org", "password": "password123"})
    return {"Authorization": "Bearer " + r.json()["access_token"]}


async def test_chat_photo_history_dashboard_correction(client, monkeypatch):
    headers = await login(client)
    assert (await client.get("/api/farm/memory")).status_code == 401
    calls = []

    async def fake(prompt, context, images=None, schema=None):
        calls.append(context)
        if schema:
            assert images
            return agent.Plan(facts=[
                agent.Fact(kind="crop", value="Cucumber", evidence="வெள்ளரி"),
                agent.Fact(kind="crop", value="Tomato", evidence="invented")],
                tools=["market"], observations=["Pale leaf edges"])
        return "விலைத் தகவல் கிடைக்கவில்லை."

    monkeypatch.setattr(agent, "model", fake)
    out = io.BytesIO()
    Image.new("RGB", (10, 10)).save(out, "PNG")
    res = await client.post("/api/farm/chat", headers=headers, data={"message": "வெள்ளரி பயிரிடுகிறேன்"},
                            files={"photo": ("leaf.png", out.getvalue(), "image/png")})
    assert res.status_code == 200, res.text
    turn = res.json()
    assert set(turn["evidence"]) == {"market", "crop_health"}
    assert len(turn["extracted_facts"]) == 1
    dash = (await client.get("/api/farm/dashboard", headers=headers)).json()
    assert dash["prices"][0]["commodity"] == "Cucumber"
    assert dash["history"][0]["ai_observations"] == ["Pale leaf edges"]
    url = "/api/farm/memory/" + dash["facts"][0]["id"]
    change = {"revision": 1, "value": "Coconut"}
    assert (await client.patch(url, headers=headers, json=change)).status_code == 200
    assert (await client.patch(url, headers=headers, json=change)).status_code == 409
    assert (await client.get("/api/farm/dashboard", headers=headers)).json()["prices"][0]["commodity"] == "Coconut"
    assert (await client.delete(url + "?revision=2", headers=headers)).status_code == 200


async def test_invalid_photo_and_model_failure_leave_memory_intact(client, monkeypatch):
    from fastapi import HTTPException

    headers = await login(client)
    assert (await client.post("/api/farm/chat", headers=headers, files={"photo": ("x", b"junk")})).status_code == 422

    async def offline(*args):
        raise HTTPException(503, "offline")

    monkeypatch.setattr(agent, "model", offline)
    assert (await client.post("/api/farm/chat", headers=headers, data={"message": "Hello"})).status_code == 503
    assert (await client.get("/api/farm/memory", headers=headers)).json()["revision"] == 0
