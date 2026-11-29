import os
import requests

import json
import os

CACHE_PATH = os.path.join(os.path.dirname(__file__), "../data/market_cache.json")


def load_cache():
    with open(CACHE_PATH, "r") as f:
        return json.load(f)
    
API_KEY = os.getenv("DATA_GOV_API_KEY")

DATASET_ID = "35985678-ed79-46b4-9ed6-6f13308a1d24"


def fetch_market_prices(commodity="Tomato", state="Tamil Nadu"):
    try:
        url = f"https://api.data.gov.in/resource/{DATASET_ID}"

        params = {
            "api-key": API_KEY,
            "format": "json",
            "limit": 50,
            "filters[commodity]": commodity,
            "filters[state]": state
        }

        res = requests.get(url, params=params, timeout=20)
        data = res.json()
        records = data.get("records", [])

        if records:
            return {
                "source": "live",
                "data": records
            }

        # fallback if API returns empty
        return {
            "source": "cache",
            "data": load_cache()
        }

    except Exception as e:
        return {
            "source": "cache",
            "error": str(e),
            "data": load_cache()
        }