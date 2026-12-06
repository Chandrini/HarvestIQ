"""Local multimodal assistant and read-only farm data tools."""
import io
import json
from datetime import datetime
from typing import Literal
from zoneinfo import ZoneInfo

import httpx
from PIL import Image, ImageOps, UnidentifiedImageError
from pydantic import BaseModel, Field, ValidationError
from fastapi import HTTPException

from app.config import get_settings
from app.services import prices
from app.services.disease_service import DISEASE_DB


class Fact(BaseModel):
    kind: Literal["crop", "location", "market", "harvest", "condition", "practice", "preference"]
    value: str = Field(min_length=1, max_length=300)
    evidence: str = Field(min_length=1, max_length=500)


class Plan(BaseModel):
    facts: list[Fact] = Field(default_factory=list, max_length=12)
    tools: list[Literal["market", "weather", "crop_health"]] = Field(default_factory=list, max_length=3)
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


async def model(prompt, context, images=None, schema=None):
    message = {"role": "user", "content": json.dumps(context, ensure_ascii=False)}
    if images:
        message["images"] = images
    body = {"model": get_settings().farm_model, "stream": False,
            "messages": [{"role": "system", "content": prompt}, message]}
    if schema:
        body["format"] = schema.model_json_schema()
    try:
        async with httpx.AsyncClient(timeout=120) as client:
            response = await client.post("http://127.0.0.1:11434/api/chat", json=body)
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
            geo = await client.get("https://geocoding-api.open-meteo.com/v1/search",
                                   params={"name": place, "count": 5, "countryCode": "IN"})
            geo.raise_for_status()
            matches = geo.json().get("results", [])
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
    name = next((n for n in names if n.casefold() == crop.casefold()), crop)
    result = await prices.compare_markets(db, name, today=local_now().date())
    result["markets"] = result["markets"][:12]
    result["source"] = "demo" if result["demo"] else "Agmarknet"
    return result


def knowledge(crop):
    return {"source": "HarvestIQ crop reference", "entries": [
        {key: entry.get(key) for key in ("disease", "symptoms", "prevention")}
        for entry in DISEASE_DB.values() if crop and entry.get("crop", "").casefold() == crop.casefold()]}
