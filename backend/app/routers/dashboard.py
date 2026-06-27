from fastapi import APIRouter, HTTPException
from app.services.dashboard_service import get_dashboard

router = APIRouter(
    prefix="/dashboard",
    tags=["Dashboard"]
)


@router.get("/{farmer_id}")
async def dashboard(farmer_id: str):

    result = await get_dashboard(farmer_id)

    if result is None:
        raise HTTPException(
            status_code=404,
            detail="Farmer not found"
        )

    return result