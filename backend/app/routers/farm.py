import asyncio
import base64
from uuid import uuid4

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from fastapi.concurrency import run_in_threadpool
from pydantic import BaseModel, Field

from app.config import get_settings
from app.core.security import current_user_email
from app.database import get_db
from app.services import farm_agent as agent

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
    fact.update(value=body.value, source="farmer_edited", evidence=body.value, time=agent.local_now().isoformat())
    farm["facts"].remove(fact)
    farm["facts"].append(fact)
    await save(db, owner, body.revision, {"facts": farm["facts"]})
    return {"fact": fact, "revision": body.revision + 1}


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
    weather, *quotes = await asyncio.gather(agent.weather(latest(farm["facts"], "location")),
                                            *(agent.market(db, crop) for crop in crops))
    return {**farm, "weather": weather, "prices": quotes, "as_of": agent.local_now().isoformat()}


@router.post("/chat")
async def chat(message: str = Form("", max_length=4000), photo: UploadFile | None = File(None),
               owner=Depends(current_user_email), db=Depends(get_db)):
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
    context = {"time": now, "facts": farm["facts"], "history": farm["history"][-6:], "message": message}
    plan = await agent.model(
        "Understand Tamil, Tanglish and English. Extract only explicit facts about the speaker's own farm "
        "from this message. Quote exact evidence. Exclude guesses, hypotheticals, questions and other farms. "
        "Use English commodity and town names for lookup. Resolve relative harvest dates against time. "
        "Save location only when the farmer explicitly identifies the farm location. A current visit or device location is not a farm fact. Use current facts over history. Select relevant tools. Describe only visible photo observations.",
        context, images, agent.Plan)
    facts = list(farm["facts"])
    added = []
    for field in plan.facts:
        if field.evidence not in message or any(f["kind"] == field.kind and f["value"] == field.value for f in facts):
            continue
        fact = {**field.model_dump(), "id": uuid4().hex, "source": "farmer_reported", "time": now}
        facts.append(fact)
        added.append(fact)
    if len(facts) > 500:
        raise HTTPException(409, "Farm memory full. Remove outdated entries.")
    crop = plan.crop or latest(facts, "crop")
    evidence = {}
    if "market" in plan.tools:
        evidence["market"] = await agent.market(db, crop)
    if "weather" in plan.tools:
        evidence["weather"] = await agent.weather(plan.location or latest(facts, "location"))
    if images or "crop_health" in plan.tools:
        evidence["crop_health"] = agent.knowledge(crop)
    observations = [s[:500] for s in plan.observations] if images else []
    reply = await agent.model(
        "You are HarvestIQ, a practical farm assistant. Reply in the farmer's language. "
        "Prefer current facts over history. Ask one relevant onboarding question if needed. "
        "Use only tool evidence for prices, weather and care guidance. State dates, source and any missing "
        "or demo data. Treat photo observations as tentative. Never invent a diagnosis or spray dose.",
        {**context, "facts": facts, "tools": evidence, "photo_observations": observations})
    turn = {"time": now, "message": message, "reply": reply[:8000], "ai_observations": observations,
            "tools": list(evidence)}
    await save(db, owner, farm["revision"], {"facts": facts, "history": (farm["history"] + [turn])[-40:]})
    return {**turn, "extracted_facts": added, "evidence": evidence, "revision": farm["revision"] + 1}
