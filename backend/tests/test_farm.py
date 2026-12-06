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
    persisted = (await client.get("/api/farm/memory", headers=headers)).json()
    assert persisted["facts"][0]["source"] == "farmer_edited"
    assert (await client.delete(url + "?revision=1", headers=headers)).status_code == 409
    assert (await client.delete(url + "?revision=2", headers=headers)).status_code == 200
    assert (await client.get("/api/farm/memory", headers=headers)).json()["facts"] == []
    assert (await client.get("/api/farm/dashboard", headers=headers)).json()["prices"] == []


async def test_invalid_photo_and_model_failure_leave_memory_intact(client, monkeypatch):
    from fastapi import HTTPException

    headers = await login(client)
    assert (await client.post("/api/farm/chat", headers=headers, files={"photo": ("x", b"junk")})).status_code == 422

    async def offline(*args):
        raise HTTPException(503, "offline")

    monkeypatch.setattr(agent, "model", offline)
    assert (await client.post("/api/farm/chat", headers=headers, data={"message": "Hello"})).status_code == 503
    assert (await client.get("/api/farm/memory", headers=headers)).json()["revision"] == 0


async def test_symptom_followup_uses_current_turn_without_replaying_old_reply(client, db, monkeypatch):
    headers = await login(client)
    await db.farms.insert_one({
        "_id": "farm@example.org", "revision": 1,
        "facts": [{"id": str(i), "kind": kind, "value": value, "source": "farmer_reported"}
                  for i, (kind, value) in enumerate([
                      ("crop", "Cucumber"), ("location", "Vadipatti"), ("location", "Madurai")])],
        "history": [{"message": "I'm in Vadipatti, Madurai", "reply": "Tool: fabricated forecast",
                     "ai_observations": ["Pale areas on leaf"]}],
    })
    message = "I'm working in polyhouse. My cucumber has yellow spots. What fertilsers should I use?"

    async def fake(prompt, context, images=None, schema=None):
        assert context["message"] == message
        assert "fabricated forecast" not in str(context)
        if schema:
            return agent.Plan()
        assert context["tools"]["crop_health"]["entries"]
        assert context["previous_photo_observations"] == ["Pale areas on leaf"]
        return "Check the underside of the spotted leaf."

    monkeypatch.setattr(agent, "model", fake)
    response = await client.post("/api/farm/chat", headers=headers, data={"message": message})
    assert response.status_code == 200, response.text
    facts = (await client.get("/api/farm/memory", headers=headers)).json()["facts"]
    assert [f["value"] for f in facts if f["kind"] == "location"] == ["Vadipatti, Madurai"]
