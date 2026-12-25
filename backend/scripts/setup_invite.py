"""Generate a private local invite without replacing an existing code."""
from pathlib import Path
from secrets import token_urlsafe

from dotenv import dotenv_values, set_key


def setup_invite(path: Path) -> None:
    if not path.is_file():
        raise SystemExit("Create backend/.env from .env.example first.")
    if not (dotenv_values(path).get("INVITE_CODE") or "").strip():
        set_key(str(path), "INVITE_CODE", token_urlsafe(48), quote_mode="never")


if __name__ == "__main__":
    setup_invite(Path(__file__).resolve().parents[1] / ".env")
