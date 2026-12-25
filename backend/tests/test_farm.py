import io

from PIL import Image

from app.services import farm_agent as agent


async def login(client):
    r = await client.post("/api/auth/register", json={"invite_code": "test-invite-only", "email": "farm@example.org", "password": "password123"})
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
    assert "Pale leaf edges" not in turn["reply"]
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
        assert context["recent_dialogue"][-1]["assistant"] == "Tool: fabricated forecast"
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


async def test_scan_history_in_chat(client, db, monkeypatch):
    from datetime import date

    headers = await login(client)
    for owner, crop, day in [
        ("farm@example.org", "Cucumber", 1), ("farm@example.org", "Cucumber", 2),
        ("farm@example.org", "Cucumber", 3), ("other@example.org", "Cucumber", 3),
        ("farm@example.org", "Coconut", 3), ("farm@example.org", "Cucumber", 4),
    ]:
        await db.crop_scans.insert_one({"owner": owner, "crop": crop,
            "time": f"2025-12-{day:02d}T22:00:00+05:30", "observations": [owner + crop]})

    async def model(prompt, context, images=None, schema=None):
        if schema:
            return agent.Plan(tools=["scan_history"], crop="cucumber",
                              scan_start=date(2025, 12, 1), scan_end=date(2025, 12, 3))
        rows = context["tools"]["scan_history"]["scans"]
        assert [row["time"][8:10] for row in rows] == ["02", "03"]
        assert all(row["observations"] == ["farm@example.orgCucumber"] for row in rows)
        return "Both scans have a dated observation."

    monkeypatch.setattr(agent, "model", model)
    result = await client.post("/api/farm/chat", headers=headers, data={"message": "Compare my cucumber scans"})
    assert result.status_code == 200
    assert result.json()["evidence"]["scan_history"]["status"] == "two_observations"
    assert "02 Dec 2025" in result.json()["reply"]
    assert "03 Dec 2025" in result.json()["reply"]
    assert "other@example.org" not in result.json()["reply"]


async def test_scan_history_routes_without_model_tool(client, db, monkeypatch):
    headers = await login(client)
    await db.farms.insert_one({"_id": "farm@example.org", "revision": 0, "facts": [],
        "history": [
            {"time": "2025-12-01T10:00:00+05:30", "message": "", "reply": "",
             "ai_observations": ["Irregular holes"], "photo_crop": ""},
            {"time": "2025-12-02T10:00:00+05:30", "message": "", "reply": "",
             "ai_observations": ["Yellow spots"], "photo_crop": "Cucumber"}]})

    async def model(prompt, context, images=None, schema=None):
        assert schema is agent.Plan
        return agent.Plan(crop="Cucumber")

    monkeypatch.setattr(agent, "model", model)
    response = await client.post("/api/farm/chat", headers=headers,
        data={"message": "What changed between my last two cucumber scans?"})
    assert response.status_code == 200, response.text
    reply = response.json()["reply"]
    for item in ("Irregular holes", "Yellow spots", "Crop unconfirmed", "01 Dec 2025", "02 Dec 2025"):
        assert item in reply

async def test_dated_notes_saved_with_conversation(client):
    headers = await login(client)
    thread = "12345678-1234-4234-8234-123456789abc"
    response = await client.post("/api/farm/chat", headers=headers, data={
        "message": "I transplanted cucumber yesterday. I plan to harvest coconut today.",
        "conversation_id": thread,
    })
    assert response.status_code == 200, response.text
    memory = (await client.get("/api/farm/memory", headers=headers)).json()
    assert memory["history"][-1]["conversation_id"] == thread
    assert [event["planned"] for event in memory["crop_events"]] == [False, True]
    assert "Saved to your crop timeline" in response.json()["reply"]


async def test_chat_merges_concurrent_note_and_edit_without_repeating_model(client, db, monkeypatch):
    headers = await login(client)
    await db.farms.insert_one({"_id": "farm@example.org", "revision": 0, "history": [],
        "facts": [{"id": "old", "kind": "crop", "value": "Cucumber", "source": "farmer_reported"}]})
    calls = []

    async def fake(prompt, context, images=None, schema=None):
        calls.append(schema)
        if schema:
            return agent.Plan(facts=[agent.Fact(kind="crop", value="Amla", evidence="Amla")])
        edit = await client.patch("/api/farm/memory/old", headers=headers,
                                  json={"revision": 0, "value": "Coconut"})
        assert edit.status_code == 200
        other = await client.post("/api/farm/chat", headers=headers,
                                  data={"message": "I harvested coconut today"})
        assert other.status_code == 200
        return "Recorded."

    monkeypatch.setattr(agent, "model", fake)
    r = await client.post("/api/farm/chat", headers=headers, data={"message": "I grow Amla"})
    assert r.status_code == 200 and r.json()["revision"] == 3
    memory = (await client.get("/api/farm/memory", headers=headers)).json()
    assert [f["value"] for f in memory["facts"]] == ["Coconut", "Amla"]
    assert len(memory["crop_events"]) == 1
    assert [t["message"] for t in memory["history"]] == ["I harvested coconut today", "I grow Amla"]
    assert calls == [agent.Plan, None]
