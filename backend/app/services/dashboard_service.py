from app.services.farmer_service import get_farmer


async def get_dashboard(farmer_id: str):

    farmer = await get_farmer(farmer_id)

    if farmer is None:
        return None

    dashboard = {
        "farmer": farmer,

        "weather": {
            "temperature": 31,
            "humidity": 72,
            "condition": "Sunny"
        },

        "market": {
            "crop": "Wheat",
            "price": 2450,
            "trend": "UP"
        },

        "alerts": [
            "Heavy rain expected tomorrow."
        ],

        "tasks": [
            "Irrigate Field 2",
            "Apply Fertilizer"
        ],

        "recommendation": {
            "crop": "Maize",
            "reason": "Expected market prices are increasing while rainfall conditions are favorable."
        }
    }

    return dashboard