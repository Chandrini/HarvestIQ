from motor.motor_asyncio import AsyncIOMotorClient, AsyncIOMotorDatabase

from app.config import get_settings

_client: AsyncIOMotorClient | None = None


def get_db() -> AsyncIOMotorDatabase:
    global _client
    s = get_settings()
    if _client is None:
        _client = AsyncIOMotorClient(s.mongodb_uri, serverSelectionTimeoutMS=8000)
    return _client[s.database_name]


async def ensure_indexes(db: AsyncIOMotorDatabase) -> None:
    await db.usage.create_index("expires", expireAfterSeconds=0)
    await db.users.create_index("email", unique=True)
    await db.mandi_prices.create_index(
        [("state", 1), ("district", 1), ("market", 1), ("commodity", 1),
         ("variety", 1), ("grade", 1), ("date", 1)],
        unique=True,
    )
    await db.mandi_prices.create_index([("commodity", 1), ("date", -1)])
