"""Preview data so the UI can be checked before the live API key is ready.

    python scripts/seed_demo.py          add demo prices (tagged source=demo, shown with a banner)
    python scripts/seed_demo.py --clear  remove them

Demo rows are deleted automatically the first time real prices are ingested.
"""
import asyncio
import random
import sys
from datetime import date, timedelta
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from app.database import ensure_indexes, get_db  # noqa: E402
from app.services.prices import upsert_prices  # noqa: E402

MARKETS = [  # (market, district, price factor, last reported N days ago)
    ("Koyambedu", "Chennai", 1.04, 0), ("Salem", "Salem", 1.10, 0), ("Madurai", "Madurai", 0.93, 1),
    ("Coimbatore", "Coimbatore", 1.00, 0), ("Trichy", "Tiruchirappalli", 0.96, 1),
    ("Tirunelveli", "Tirunelveli", 0.90, 2), ("Erode", "Erode", 1.02, 0), ("Thanjavur", "Thanjavur", 0.95, 7),
]
BASE = {"Tomato": 2600, "Onion": 3200, "Brinjal": 2100, "Potato": 3000}  # Rs per quintal


def build(days: int = 30) -> list[dict]:
    rng = random.Random(7)
    today, rows = date.today(), []
    for commodity, base in BASE.items():
        drift = rng.uniform(-0.004, 0.012)
        for market, district, factor, lag in MARKETS:
            level = base * factor
            for back in range(days, -1, -1):
                level *= 1 + drift + rng.uniform(-0.03, 0.03)
                if back < lag or rng.random() < 0.12:
                    continue
                modal = round(level / 10) * 10
                rows.append({
                    "state": "Tamil Nadu", "district": district, "market": market, "commodity": commodity,
                    "variety": "Local", "grade": "FAQ", "date": (today - timedelta(days=back)).isoformat(),
                    "min_price": round(modal * 0.88 / 10) * 10, "max_price": round(modal * 1.12 / 10) * 10,
                    "modal_price": float(modal), "source": "demo",
                })
    return rows


async def main(clear: bool):
    db = get_db()
    await ensure_indexes(db)
    if clear:
        r = await db.mandi_prices.delete_many({"source": "demo"})
        print(f"removed {r.deleted_count} demo rows")
        return
    print(f"added {await upsert_prices(db, build())} demo rows for {', '.join(BASE)}")


if __name__ == "__main__":
    asyncio.run(main("--clear" in sys.argv))
