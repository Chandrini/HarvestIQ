from fastapi import FastAPI
from dotenv import load_dotenv
import os

from app.services.market import fetch_market_prices
from app.routers.disease import router as disease_router

load_dotenv()

API_KEY = os.getenv("DATA_GOV_API_KEY")

app = FastAPI()

from fastapi.middleware.cors import CORSMiddleware

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(
    disease_router,
    prefix="/disease",
    tags=["Disease Detection"]
)

@app.get("/")
def home():
    return {"message": "API running"}

@app.get("/market/test")
def market_test():
    return {"status": "market endpoint working"}

@app.get("/market/prices/raw")
def market_prices_raw(
    commodity: str = "Tomato",
    state: str = "Tamil Nadu"
):
    return fetch_market_prices(commodity, state)