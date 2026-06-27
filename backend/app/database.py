print("Loading database.py...")

try:
    from motor.motor_asyncio import AsyncIOMotorClient
    from app.config import MONGO_URI, DATABASE_NAME

    print("MONGO_URI:", MONGO_URI)
    print("DATABASE_NAME:", DATABASE_NAME)

    client = AsyncIOMotorClient(MONGO_URI)
    db = client[DATABASE_NAME]

    print("Database initialized successfully!")

except Exception as e:
    print("ERROR in database.py:")
    print(type(e).__name__, e)
    raise