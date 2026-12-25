"""Local multimodal assistant and read-only farm data tools."""
import io
import json
from datetime import date, datetime
from typing import Literal
from zoneinfo import ZoneInfo

import httpx
from PIL import Image, ImageOps, UnidentifiedImageError
from pydantic import BaseModel, Field, ValidationError
from fastapi import HTTPException

from app.config import get_settings
from app.services.commodity_names import commodity_key
from app.services import prices
from app.services.disease_service import DISEASE_DB


class Fact(BaseModel):
    kind: Literal["crop", "location", "market", "harvest", "condition", "practice", "preference"]
    value: str = Field(min_length=1, max_length=300)
    evidence: str = Field(min_length=1, max_length=500)


class CropEvent(BaseModel):
    crop: str = Field(min_length=1, max_length=100)
    stage: Literal["sowing", "transplanting", "flowering", "harvest", "scouting"]
    day: date
    evidence: str = Field(min_length=1, max_length=500)
    planned: bool = False


class Plan(BaseModel):
    crop_events: list[CropEvent] = Field(default_factory=list, max_length=6)
    facts: list[Fact] = Field(default_factory=list, max_length=12)
    tools: list[Literal["market", "weather", "crop_health", "scan_history"]] = Field(default_factory=list, max_length=4)
    scan_start: date | None = None
    scan_end: date | None = None
    crop: str = Field(default="", max_length=100)
    location: str = Field(default="", max_length=100)
    observations: list[str] = Field(default_factory=list, max_length=5)


def local_now():
    return datetime.now(ZoneInfo("Asia/Kolkata"))


def photo_bytes(data):
    try:
        with Image.open(io.BytesIO(data)) as image:
            if image.width * image.height > 24_000_000:
                raise HTTPException(413, "Image exceeds 24 megapixels")
            image.thumbnail((1280, 1280))
            output = io.BytesIO()
            ImageOps.exif_transpose(image).convert("RGB").save(output, "JPEG")
            return output.getvalue()
    except (UnidentifiedImageError, OSError, Image.DecompressionBombError) as exc:
        raise HTTPException(422, "Upload a valid crop photo") from exc


async def gemini_model(prompt, context, images=None, schema=None):
    settings = get_settings()
    if not settings.gemini_api_key:
        raise HTTPException(503, "Hosted assistant has no API key configured.")
    parts = [{"text": json.dumps(context, ensure_ascii=False)}]
    parts.extend({"inlineData": {"mimeType": "image/jpeg", "data": img}} for img in (images or []))
    body = {"systemInstruction": {"parts": [{"text": prompt}]},
            "contents": [{"role": "user", "parts": parts}]}
    if schema:
        body["generationConfig"] = {"responseMimeType": "application/json",
                                    "responseJsonSchema": schema.model_json_schema()}
    try:
        async with httpx.AsyncClient(timeout=60) as client:
            response = await client.post(
                f"https://generativelanguage.googleapis.com/v1beta/models/{settings.gemini_model}:generateContent",
                headers={"x-goog-api-key": settings.gemini_api_key}, json=body)
            response.raise_for_status()
            candidate = response.json()["candidates"][0]
            value = "".join(p.get("text", "") for p in candidate["content"]["parts"]
                            if not p.get("thought")).strip()
            if not value or candidate.get("finishReason") != "STOP":
                raise ValueError("Incomplete model reply")
            return schema.model_validate_json(value) if schema else value
    except httpx.TimeoutException:
        raise HTTPException(504, "Hosted assistant timed out. Try again.") from None
    except httpx.HTTPStatusError as exc:
        if exc.response.status_code == 429:
            raise HTTPException(429, "Hosted assistant quota reached. Try again later.") from None
        raise HTTPException(503, f"Hosted assistant unavailable (HTTP {exc.response.status_code}).") from None
    except (httpx.HTTPError, KeyError, IndexError, TypeError, ValueError, ValidationError):
        raise HTTPException(503, "Hosted assistant returned an unavailable or invalid response.") from None


async def model(prompt, context, images=None, schema=None):
    if get_settings().farm_provider == "gemini":
        return await gemini_model(prompt, context, images, schema)
    current = context["message"] or "Please inspect the attached crop photo."
    background = {k: v for k, v in context.items() if k != "message"}
    message = {"role": "user", "content": current}
    if images:
        message["images"] = images
    body = {"model": get_settings().farm_model, "stream": False, "messages": [
        {"role": "system", "content": prompt},
        {"role": "user", "content": "Farm context for reference:\n" + json.dumps(background, ensure_ascii=False)},
        message,
    ]}
    if schema:
        body["format"] = schema.model_json_schema()
    try:
        async with httpx.AsyncClient(timeout=120) as client:
            response = await client.post(get_settings().ollama_url.rstrip("/") + "/api/chat", json=body)
            response.raise_for_status()
            value = response.json()["message"]["content"].strip()
            if not value:
                raise ValueError("Empty model reply")
            return schema.model_validate_json(value) if schema else value
    except httpx.TimeoutException as exc:
        raise HTTPException(504, "Ollama took over two minutes to respond. Try a shorter message.") from exc
    except httpx.ConnectError as exc:
        raise HTTPException(503, "Cannot connect to Ollama. Open Ollama and retry.") from exc
    except httpx.HTTPStatusError as exc:
        raise HTTPException(503, f"Ollama rejected the request (HTTP {exc.response.status_code}). Check ollama list.") from exc
    except (httpx.HTTPError, KeyError, ValueError, ValidationError) as exc:
        raise HTTPException(503, "Local assistant unavailable or invalid response. Check Ollama and retry.") from exc


async def weather(place):
    if not place:
        return {"status": "location_needed"}
    try:
        async with httpx.AsyncClient(timeout=8) as client:
            town, _, district = place.partition(",")
            geo = await client.get("https://geocoding-api.open-meteo.com/v1/search",
                                   params={"name": town.strip(), "count": 10, "countryCode": "IN"})
            geo.raise_for_status()
            matches = geo.json().get("results", [])
            if district.strip():
                district_key = district.strip().casefold().removesuffix(" district")
                matches = [r for r in matches if (r.get("admin2") or "").casefold().removesuffix(" district") == district_key]
            if len(matches) != 1:
                return {"status": "clarify_location", "matches": [r["name"] for r in matches]}
            point = matches[0]
            res = await client.get("https://api.open-meteo.com/v1/forecast", params={
                "latitude": point["latitude"], "longitude": point["longitude"], "timezone": "Asia/Kolkata",
                "past_days": 3, "forecast_days": 3, "current": "temperature_2m,relative_humidity_2m",
                "daily": "temperature_2m_max,temperature_2m_min,precipitation_sum"})
            res.raise_for_status()
            return {"place": point["name"], "source": "Open-Meteo (outdoor conditions)", "data": res.json()}
    except (httpx.HTTPError, ValueError, KeyError):
        return {"status": "weather_unavailable"}


async def market(db, crop):
    names = await prices.list_commodities(db)
    # Seed packet descriptions often end with the commodity after a spaced dash.
    suffix = crop.replace(" – ", " - ").replace(" — ", " - ").rsplit(" - ", 1)[-1].strip()
    by_name = {n.casefold(): n for n in names}
    name = by_name.get(crop.casefold()) or by_name.get(suffix.casefold()) or crop
    matches = [n for n in names if commodity_key(n) == commodity_key(suffix)]
    today = local_now().date()
    name = next((n for n in matches if n.casefold() == "cucumbar(kheera)"), name if name in names else next(iter(matches), name))
    result = await prices.compare_markets(db, name, today=today)
    latest = await db.mandi_prices.find_one(
        {"commodity": name, "source": "agmarknet", "date": {"$lte": today.isoformat()}},
        {"date": 1}, sort=[("date", -1)])
    result["latest_report"] = latest["date"] if latest else None
    result["commodity"] = suffix if commodity_key(suffix) == "cucumber" else result["commodity"]
    result["markets"] = result["markets"][:12]
    result["source"] = "demo" if result["demo"] else "Agmarknet"
    return result


def knowledge(crop):
    if crop.strip().casefold() in {"cucumber", "cucumbers"}:
        return {
            "source": "University of Minnesota Extension",
            "url": "https://apps.extension.umn.edu/garden/diagnose/plant/vegetable/cucumber/leavesdiscolored.html",
            "entries": [
                "Yellow spots alone do not identify a nutrient deficiency or justify changing fertilizer.",
                "Check whether spots stop at leaf veins. Look underneath the same spots for grey fuzzy growth.",
                "Fine pale speckles can indicate mite feeding. Inspect leaf undersides for mites or fine webbing.",
                "Ask for a clear view of both sides of an affected leaf before narrowing the cause.",
            ],
        }
    return {"source": "HarvestIQ crop reference", "entries": [
        {key: entry.get(key) for key in ("disease", "symptoms", "prevention")}
        for entry in DISEASE_DB.values() if crop and entry.get("crop", "").casefold() == crop.casefold()]}
