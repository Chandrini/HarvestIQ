from fastapi import APIRouter, Depends, HTTPException, Query

from app.config import get_settings
from app.database import get_db
from app.services import prices

router = APIRouter(prefix="/api/prices", tags=["Market prices"])


@router.get("/commodities")
async def commodities(db=Depends(get_db)):
    return {"commodities": await prices.list_commodities(db)}


@router.get("/coverage")
async def coverage(db=Depends(get_db)):
    settings = get_settings()
    return await prices.coverage(db, settings.home_state, settings.commodities)


@router.get("/compare")
async def compare(
    commodity: str, district: str | None = None,
    max_age_days: int = Query(3, ge=1, le=14), db=Depends(get_db),
):
    district = district or get_settings().home_district or None
    return await prices.compare_markets(db, commodity, district, max_age_days)


@router.get("/trend")
async def trend(commodity: str, market: str | None = None,
                days: int = Query(30, ge=7, le=180), db=Depends(get_db)):
    result = await prices.price_trend(db, commodity, market, days)
    if not result["series"]:
        raise HTTPException(404, "No price history yet for this commodity")
    return result
