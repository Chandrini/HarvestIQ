# from fastapi import FastAPI
# from app.database import db

# app = FastAPI(title="HarvestIQ API")


# @app.get("/")
# async def root():
#     collections = await db.list_collection_names()

#     return {
#         "message": "MongoDB Connected!",
#         "collections": collections
#     }

from fastapi import FastAPI
from app.routers.farmer import router as farmer_router

app = FastAPI(title="HarvestIQ API")

app.include_router(farmer_router)

from app.routers.dashboard import router as dashboard_router

app.include_router(dashboard_router)

@app.get("/")
async def root():
    return {"message": "HarvestIQ Backend Running"}