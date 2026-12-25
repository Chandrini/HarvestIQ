import asyncio
import base64
import re
from datetime import date
from uuid import uuid4

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from fastapi.concurrency import run_in_threadpool
from pydantic import BaseModel, Field

from app.config import get_settings
from app.core.limits import consume, model_call
from app.core.security import current_user_email
from app.database import get_db
from app.services import farm_agent as agent
from app.services.commodity_names import commodity_key
from app.services.field_notes import dated_notes
from app.services.scan_history import history_requested, scan_history, scan_reply

router = APIRouter(prefix="/api/farm", tags=["Farm assistant"])


async def state(db, owner):
    await db.farms.update_one({"_id": owner}, {"$setOnInsert": {
        "revision": 0, "facts": [], "history": []}}, upsert=True)
    return await db.farms.find_one({"_id": owner}, {"_id": 0})


async def save(db, owner, revision, fields):
    result = await db.farms.update_one({"_id": owner, "revision": revision},
                                       {"$set": fields, "$inc": {"revision": 1}})
    if not result.matched_count:
        raise HTTPException(409, "Farm changed during this request. Reload and retry.")


def latest(facts, kind):
    return next((f["value"] for f in reversed(facts) if f["kind"] == kind), "")


def consolidate_locations(facts, messages):
    """Combine town and district only when the farmer supplied the pair together."""
    locations = [f for f in facts if f["kind"] == "location"]
    for text in reversed(messages):
        for match in re.finditer(r"([\w -]+),\s*([\w -]+)", text.casefold()):
            left, right = (part.strip() for part in match.groups())
            towns = [f for f in locations if re.search(r"(?<!\w)" + re.escape(f["value"].casefold()) + "$", left)]
            districts = [f for f in locations if re.match(re.escape(f["value"].casefold()) + r"(?!\w)", right)]
            for combined in locations:
                parts = [v.strip().casefold() for v in combined["value"].split(",")]
                if len(parts) == 2 and left.endswith(parts[0]) and right.startswith(parts[1]):
                    for part in towns + districts:
                        if part in facts and part["source"] != "farmer_edited":
                            facts.remove(part)
                    return
            for town in towns:
                for district in districts:
                    if town is district or any(f["source"] == "farmer_edited" for f in (town, district)):
                        continue
                    town.update(value=f"{town['value']}, {district['value']}", evidence=text[:500])
                    facts.remove(district)
                    return


@router.get("/memory")
async def memory(owner=Depends(current_user_email), db=Depends(get_db)):
    return await state(db, owner)


class Correction(BaseModel):
    revision: int = Field(ge=0)
    value: str = Field(min_length=1, max_length=300)


@router.patch("/memory/{fact_id}")
async def correct(fact_id: str, body: Correction, owner=Depends(current_user_email), db=Depends(get_db)):
    farm = await state(db, owner)
    fact = next((f for f in farm["facts"] if f["id"] == fact_id), None)
    if not fact:
        raise HTTPException(404, "Unknown farm fact")
    if not body.value.strip():
        raise HTTPException(422, "Enter a farm detail")
    if body.value.strip() != fact["value"]:
        previous = {k: fact.get(k) for k in ("value", "time", "source")}
        fact["previous_values"] = [*fact.get("previous_values", []), previous]
    fact.update(value=body.value.strip(), source="farmer_edited", evidence=body.value, time=agent.local_now().isoformat())
    farm["facts"].remove(fact)
    farm["facts"].append(fact)
    await save(db, owner, body.revision, {"facts": farm["facts"]})
    return {"fact": fact, "revision": body.revision + 1}


@router.post("/memory/{fact_id}/confirm-location")
async def confirm_location(fact_id: str, revision: int, owner=Depends(current_user_email), db=Depends(get_db)):
    farm = await state(db, owner)
    locations = [f for f in farm["facts"] if f["kind"] == "location"]
    chosen = next((f for f in locations if f["id"] == fact_id), None)
    if chosen is None:
        raise HTTPException(404, "Unknown farm location")
    now = agent.local_now().isoformat()
    changes = list(farm.get("location_changes", []))
    for other in locations:
        if other["id"] != fact_id:
            changes.append({"day": now[:10], "from": other["value"], "to": chosen["value"]})
    facts = [f for f in farm["facts"] if f["kind"] != "location"] + [chosen]
    chosen.update(source="farmer_edited", time=now)
    await save(db, owner, revision, {"facts": facts, "location_changes": changes})
    return {"revision": revision + 1}


@router.delete("/memory/{fact_id}")
async def forget(fact_id: str, revision: int, owner=Depends(current_user_email), db=Depends(get_db)):
    farm = await state(db, owner)
    facts = [f for f in farm["facts"] if f["id"] != fact_id]
    if len(facts) == len(farm["facts"]):
        raise HTTPException(404, "Unknown farm fact")
    await save(db, owner, revision, {"facts": facts})
    return {"revision": revision + 1}


@router.get("/dashboard")
async def dashboard(owner=Depends(current_user_email), db=Depends(get_db)):
    farm = await state(db, owner)
    crops = list(dict.fromkeys(f["value"] for f in farm["facts"] if f["kind"] == "crop"))
    now = agent.local_now()
    for event in farm.get("crop_events", []):
        if event.get("planned") and event.get("stage") == "harvest" and event.get("day") == now.date().isoformat():
            if not any(commodity_key(c.split(" - ")[-1]) == commodity_key(event["crop"]) for c in crops):
                crops.append(event["crop"])
    location = latest(farm["facts"], "location")
    locations = {f["value"].strip().casefold() for f in farm["facts"] if f["kind"] == "location"}
    conflict = len(locations) > 1
    results = await asyncio.gather(agent.weather("" if conflict else location),
                                   scan_history(db, owner, "", None, None, now.date(), farm["history"]),
                                   *(agent.market(db, crop) for crop in crops), return_exceptions=True)
    weather, scans, *quotes = results
    prices = [q if isinstance(q, dict) else {"commodity": crop, "markets": [], "unavailable": True}
              for crop, q in zip(crops, quotes)]
    return {**farm, "location_conflict": conflict, "weather": weather if not conflict and isinstance(weather, dict) else {},
            "prices": prices, "scans": scans.get("scans", []) if isinstance(scans, dict) else [],
            "scan_unavailable": isinstance(scans, Exception), "as_of": now.isoformat()}



def merge_plan(farm, plan, message, recent, now):
    facts = [dict(f) for f in farm["facts"]]
    added = []
    for field in plan.facts:
        if field.evidence not in message or any(f["kind"] == field.kind and f["value"].casefold() == field.value.casefold() for f in facts):
            continue
        fact = {**field.model_dump(), "id": uuid4().hex, "source": "farmer_reported", "time": now}
        facts.append(fact)
        added.append(fact)
    consolidate_locations(facts, [*recent, message])
    added = [f for f in added if f in facts]
    if len(facts) > 500:
        raise HTTPException(409, "Farm memory full. Remove outdated entries.")
    events = list(farm.get("crop_events", []))
    for event in plan.crop_events:
        record = event.model_dump(mode="json")
        if event.evidence.strip() and event.evidence in message and (event.planned or record["day"] <= now[:10]):
            if not any(all(old.get(k) == record[k] for k in record) for old in events):
                events.append({**record, "recorded_at": now})
    return facts, events, added


async def save_turn(db, owner, farm, turn, evidence, plan=None, recent=(), notes=()):
    """Reapply only this turn to fresh state after a concurrent edit. Never rerun inference."""
    now = turn["time"]
    for _ in range(8):
        if notes:
            events = list(farm.get("crop_events", []))
            for note in notes:
                if not any(all(old.get(k) == note[k] for k in ("crop", "stage", "day", "planned")) for old in events):
                    events.append({**note, "recorded_at": now})
            fields, added = {"crop_events": events}, []
        else:
            facts, events, added = merge_plan(farm, plan, turn["message"], recent, now)
            fields = {"facts": facts, "crop_events": events}
        result = await db.farms.update_one(
            {"_id": owner, "revision": farm["revision"]},
            {"$set": fields, "$push": {"history": turn}, "$inc": {"revision": 1}},
        )
        if result.matched_count:
            return {**turn, "extracted_facts": added, "evidence": evidence, "revision": farm["revision"] + 1}
        farm = await state(db, owner)
    raise HTTPException(409, "Farm is busy. Please retry.")


@router.post("/chat")
async def chat(message: str = Form("", max_length=4000), photo: UploadFile | None = File(None),
               conversation_id: str = Form("legacy", pattern=r"^(legacy|[a-f0-9-]{36})$"),
               owner=Depends(current_user_email), db=Depends(get_db)):
    await consume(db, f"chat:{owner}", get_settings().chat_per_minute)
    if not message.strip() and not photo:
        raise HTTPException(422, "Send a message or photo")
    images = []
    if photo:
        limit = get_settings().max_upload_mb * 1024 * 1024
        data = await photo.read(limit + 1)
        if len(data) > limit:
            raise HTTPException(413, "Photo too large")
        images.append(base64.b64encode(await run_in_threadpool(agent.photo_bytes, data)).decode())
    farm = await state(db, owner)
    now = agent.local_now().isoformat()
    conversation = [turn for turn in farm["history"]
                    if turn.get("conversation_id", "legacy") == conversation_id]
    notes = dated_notes(message, date.fromisoformat(now[:10])) if not images else []
    if notes:
        reply = "**Saved to your crop timeline**\n\n" + "\n".join(
            f"- {note['day']}: {note['crop'].title()} — {note['stage']} ({'planned' if note['planned'] else 'reported completed'})"
            for note in notes) + "\n\nOpen Today to review your farm priorities."
        turn = {"conversation_id": conversation_id, "time": now, "message": message, "reply": reply, "ai_observations": [], "tools": []}
        return await save_turn(db, owner, farm, turn, {}, notes=notes)
    context = {"time": now, "facts": farm["facts"], "recent_farmer_messages": [t["message"] for t in conversation[-6:]],
               "previous_photo_observations": (conversation[-1].get("ai_observations", []) if conversation else []), "message": message}
    context["recent_dialogue"] = [
        {"time": t.get("time"), "farmer": t.get("message", "")[:1000],
         "assistant": t.get("reply", "")[:1500], "tools": t.get("tools", [])}
        for t in conversation[-4:]
    ]
    context["location_changes"] = farm.get("location_changes", [])[-10:]
    context["crop_events"] = farm.get("crop_events", [])[-30:]
    photo_context = dict(context)
    if images:
        photo_context.pop("previous_photo_observations", None)
        photo_context.pop("recent_farmer_messages", None)
        photo_context.pop("recent_dialogue", None)
    await model_call(db)
    plan = await agent.model(
        "Select scan_history for questions about earlier Crop Doctor scans or changes in leaf appearance. "
        "Resolve any requested scan interval into inclusive local calendar dates scan_start and scan_end. "
        "Leave dates empty for a general comparison. "
        "Record dated farmer-reported crop work as crop_events. Resolve explicit relative dates using local time. "
        "Skip events with unknown dates or unclear crops. Flag intentions as planned. Past or planned work alone "
        "does not establish a current crop, condition or practice. Exclude historical-only claims from facts. "
        "Understand Tamil, Tanglish and English. Extract only explicit facts about the speaker's own farm "
        "from this message. Quote exact evidence. Exclude guesses, hypotheticals, questions and other farms. "
        "Use English commodity and town names for lookup. Resolve relative harvest dates against time. "
        "Save location only when the farmer explicitly identifies the farm location. A current visit or device location is not a farm fact. Use current facts over history. Resolve follow-up references using recent dialogue. Prior replies are unverified context, never farmer evidence. Re-fetch tools for follow-up requests about current prices or weather. Select tools for the latest request only. A stated location alone does not request weather. Keep a town and its district together as one location. Describe only visible photo observations. Inspect this image independently. Avoid cultivar identification and generic anatomical details. For every photo populate observations with specific visible color, spot shape and distribution, holes or missing tissue, and leaf margins when discernible. Separate visible evidence from suspected causes. If unclear, say so in observations. Use the crop stated in the current message or known farm context; leave crop empty when unclear.",
        photo_context, images, agent.Plan)
    recent = context["recent_farmer_messages"]
    facts, events, _ = merge_plan(farm, plan, message, recent, now)
    locations = [f for f in facts if f["kind"] == "location"]
    ambiguous_location = len({f["value"].casefold() for f in locations}) > 1
    crop = plan.crop or latest(facts, "crop")
    evidence = {}
    if "scan_history" in plan.tools or (not images and history_requested(message)):
        evidence["scan_history"] = await scan_history(
            db, owner, crop, plan.scan_start, plan.scan_end, date.fromisoformat(now[:10]), farm["history"])
    if "market" in plan.tools:
        evidence["market"] = await agent.market(db, crop)
    if "weather" in plan.tools:
        evidence["weather"] = ({"status": "clarify", "locations": [f["value"] for f in locations]}
                               if ambiguous_location and not plan.location else
                               await agent.weather(plan.location or latest(facts, "location")))
    if images or "crop_health" in plan.tools or re.search(r"yellow spots?|fertili[sz]ers?|fertilsers?", message, re.I):
        evidence["crop_health"] = agent.knowledge(crop)
    observations = [s[:500] for s in plan.observations] if images else []
    if "scan_history" in evidence and not images and not (set(evidence) - {"scan_history"}):
        reply = scan_reply(evidence["scan_history"])
    else:
        await model_call(db)
        reply = await agent.model(
            "You are HarvestIQ, a practical farm assistant. Reply in the farmer's language. "
            "If no image is attached, never claim to see a leaf. Discuss old symptoms only when explicitly relevant to the latest request. Answer the final user message directly. Use saved context quietly. Resolve follow-ups from recent dialogue, but never treat earlier assistant claims as verified evidence. Prefer current tool results over previous replies. Skip greetings and onboarding. For a symptom or crop photo, the UI lists observations separately. Do not repeat that list. Discuss plausible causes with uncertainty, then practical inspection and prevention steps. Use the supplied photo observations. Never assert blight or another diagnosis from spotting alone. If scan_history evidence is present, do not infer progression or recovery, and use dated records only. Ask at most one question that changes the advice. Previous photo observations are tentative and apply only if the farmer refers to that photo. Never simulate tool calls or print tool logs. If weather is unresolved, supply no readings or forecast links. "
            "Use current values for present questions. previous_values are superseded. Report crop events by date, "
            "distinguish planned work from completed work, and treat dated symptoms as observations at that time. "
            "Use only tool evidence for prices, weather and care guidance. State dates, source and any missing "
            "or demo data. Treat photo observations as tentative. Never invent a diagnosis or spray dose.",
            {**photo_context, "facts": facts, "crop_events": events[-30:], "tools": evidence, "photo_observations": observations}, images=images)
    if "scan_history" in evidence and (images or set(evidence) - {"scan_history"}):
        reply = scan_reply(evidence["scan_history"]) + "\n\n" + reply
    turn = {"conversation_id": conversation_id, "time": now, "message": message, "reply": reply[:8000], "ai_observations": observations,
            "tools": list(evidence)}
    if observations:
        turn["photo_crop"] = crop
    return await save_turn(db, owner, farm, turn, evidence, plan, recent)
