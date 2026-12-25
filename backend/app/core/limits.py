"""Fixed windows shared by all API workers. TTL is for cleanup only."""
from datetime import datetime, timedelta, timezone
from ipaddress import ip_address

from fastapi import HTTPException, Request
from pymongo import ReturnDocument

from app.config import get_settings

IST = timezone(timedelta(hours=5, minutes=30))


async def consume(db, key, limit, seconds=60):
    now = int(datetime.now(IST).timestamp())
    offset = 19800 if seconds == 86400 else 0
    end = now + seconds - (now + offset) % seconds
    counter = await db.usage.find_one_and_update(
        {"_id": f"{key}:{end}"},
        {"$inc": {"count": 1}, "$setOnInsert": {"expires": datetime.fromtimestamp(end, timezone.utc)}},
        upsert=True, return_document=ReturnDocument.AFTER,
    )
    if counter["count"] > limit:
        detail = "Daily model limit reached" if seconds == 86400 else "Too many requests"
        raise HTTPException(429, detail, headers={"Retry-After": str(end - now)})


async def limit_auth(db, request: Request, action: str):
    # Use the ASGI peer. Only the server should interpret trusted proxy headers.
    try:
        address = ip_address(request.client.host) if request.client else None
        peer = str(getattr(address, "ipv4_mapped", None) or address) if address else "unknown"
    except ValueError:
        peer = "unknown"
    await consume(db, f"{action}:{peer}", get_settings().auth_per_minute)


async def model_call(db):
    await consume(db, "model", get_settings().daily_model_calls, 86400)
