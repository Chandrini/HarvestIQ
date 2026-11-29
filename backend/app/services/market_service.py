import os
import requests
from dotenv import load_dotenv
from fastapi import HTTPException

load_dotenv()

API_KEY = os.getenv("DATA_GOV_API_KEY")

BASE_URL = "https://api.data.gov.in/resource/35985678-ed79-46b4-9ed6-6f13308a1d24"


def get_market_prices():
    try:
        params = {
            "api-key": API_KEY,
            "format": "json",
            "limit": 5,
        }

        response = requests.get(BASE_URL, params=params, timeout=60)

        print("URL:", response.url)
        print("STATUS:", response.status_code)
        print("BODY:", response.text)

        response.raise_for_status()

        return response.json()

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))