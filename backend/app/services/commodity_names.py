import json
from pathlib import Path

_GROUPS = json.loads(Path(__file__).with_name("crop_aliases.json").read_text(encoding="utf-8"))
ALIASES = {alias: crop for crop, names in _GROUPS.items() for alias in [crop, *names]}


def commodity_key(value):
    key = " ".join(value.split()).lower().replace(" (", "(")
    return ALIASES.get(key, key)
