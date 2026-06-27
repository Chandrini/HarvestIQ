from app.database import db
from app.models.farmer import Farmer

collection = db["farmers"]


async def create_farmer(farmer: Farmer):
    await collection.insert_one(farmer.model_dump())
    return farmer


async def get_farmer(farmer_id: str):
    return await collection.find_one({"id": farmer_id})

async def update_farmer(farmer_id: str, farmer: Farmer):
    result = await collection.update_one(
        {"id": farmer_id},
        {"$set": farmer.model_dump()}
    )

    return result.modified_count

async def delete_farmer(farmer_id: str):
    result = await collection.delete_one(
        {"id": farmer_id}
    )

    return result.deleted_count

async def get_all_farmers():
    farmers = []

    async for farmer in collection.find():
        farmers.append(farmer)

    return farmers