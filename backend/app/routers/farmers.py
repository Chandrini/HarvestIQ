from fastapi import APIRouter

from app.models.farmer import Farmer
from app.services.farmer_service import (
    create_farmer,
    get_farmer,
)

router = APIRouter(
    prefix="/farmer",
    tags=["Farmer"]
)


@router.post("/")
async def register_farmer(farmer: Farmer):
    return await create_farmer(farmer)


@router.get("/{farmer_id}")
async def fetch_farmer(farmer_id: str):
    return await get_farmer(farmer_id)

@router.get("/")
async def fetch_all_farmers():
    return await get_all_farmers()

@router.put("/{farmer_id}")
async def edit_farmer(farmer_id: str, farmer: Farmer):

    updated = await update_farmer(farmer_id, farmer)

    if updated == 0:
        raise HTTPException(status_code=404, detail="Farmer not found")

    return {"message": "Farmer updated successfully"}


@router.delete("/{farmer_id}")
async def remove_farmer(farmer_id: str):

    deleted = await delete_farmer(farmer_id)

    if deleted == 0:
        raise HTTPException(status_code=404, detail="Farmer not found")

    return {"message": "Farmer deleted successfully"}


from fastapi import HTTPException
from app.services.farmer_service import (
    create_farmer,
    get_farmer,
    update_farmer,
    delete_farmer,
    get_all_farmers
)