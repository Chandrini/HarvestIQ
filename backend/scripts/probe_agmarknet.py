"""python scripts/probe_agmarknet.py "Tamil Nadu" Tomato
Prints the raw field names the live API returns and whether our parser accepts them."""
import asyncio
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

import httpx  # noqa: E402

from app.config import get_settings  # noqa: E402
from app.services.agmarknet import fetch_rows, parse_record  # noqa: E402


async def main(state: str, commodity: str):
    s = get_settings()
    async with httpx.AsyncClient() as c:
        rows = await fetch_rows(c, s.data_gov_api_key, s.agmarknet_resource_id, state, commodity)
    print(f"rows returned: {len(rows)}")
    if not rows:
        print("Zero rows: check the commodity spelling, or the filter field names.")
        return
    print("raw fields:", list(rows[0].keys()))
    print("sample row:", rows[0])
    ok = [r for r in map(parse_record, rows) if r]
    print(f"Parsed OK: {len(ok)}/{len(rows)}")
    if ok:
        print("sample parsed:", ok[0])


if __name__ == "__main__":
    asyncio.run(main(sys.argv[1], sys.argv[2]))
