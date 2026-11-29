import json
import random

def scrape_live(commodity, state):
    """
    Replace this later with real scraper (AgriRate / MandiPulse)
    """
    # simulate failure most of the time (real-world scenario)
    if random.random() < 0.5:
        return None

    return [
        {
            "mandi": "Chennai Market",
            "price": 2200,
            "unit": "quintal"
        },
        {
            "mandi": "Coimbatore Market",
            "price": 2100,
            "unit": "quintal"
        }
    ]


def load_fallback():
    with open("data/fallback.json", "r") as f:
        return json.load(f)


def get_market_data(commodity, state):
    live = scrape_live(commodity, state)

    if live:
        return {
            "source": "live",
            "data": live
        }

    return {
        "source": "cache",
        "data": load_fallback()
    }