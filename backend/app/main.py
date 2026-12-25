import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import get_settings
from app.database import ensure_indexes, get_db
from app.routers import auth, disease, prices, farm

log = logging.getLogger("harvestiq")


@asynccontextmanager
async def lifespan(_: FastAPI):
    try:
        await ensure_indexes(get_db())
    except Exception as e:
        if get_settings().environment == "production":
            raise
        log.warning("Could not create indexes: %s", type(e).__name__)
    yield


get_settings().validate_api()
app = FastAPI(title="HarvestIQ API", version="0.2.0", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware, allow_origins=get_settings().origins, allow_credentials=False,
    allow_methods=["GET", "POST", "PATCH", "DELETE"], allow_headers=["Authorization", "Content-Type"],
)
app.include_router(auth.router)
app.include_router(farm.router)
app.include_router(prices.router)
app.include_router(disease.router)


@app.get("/api/health", tags=["Meta"])
def health():
    return {"status": "ok"}
