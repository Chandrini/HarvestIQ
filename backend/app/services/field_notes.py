"""Recognize unambiguous, standalone dated English field notes."""
import re
from datetime import timedelta

OPERATIONS = {
    "sowed": "sowing", "sow": "sowing",
    "transplanted": "transplanting", "transplant": "transplanting",
    "harvested": "harvest", "harvest": "harvest",
    "scouted": "scouting", "scout": "scouting",
}
CROPS = {"cucumber", "cucumbers", "coconut", "coconuts", "gooseberry", "gooseberries", "amla"}


def dated_notes(message, today):
    """Return records only when every clause is a supported explicit statement."""
    records = []
    for clause in re.split(r"[.;\n]+", message.strip()):
        clause = clause.strip()
        if not clause:
            continue
        match = re.fullmatch(
            r"I\s+(?:(plan to|will)\s+)?(sowed|sow|transplanted|transplant|harvested|harvest|scouted|scout)"
            r"\s+(?:my\s+)?([a-z]+)\s+(yesterday|today|tomorrow)", clause, re.I)
        if not match:
            return []
        intent, verb, crop, day = match.groups()
        verb, crop, day = verb.lower(), crop.lower(), day.lower()
        if crop not in CROPS or bool(intent) != (verb in {"sow", "transplant", "harvest", "scout"}):
            return []
        if (intent and day == "yesterday") or (not intent and day == "tomorrow"):
            return []
        crop = {"cucumbers": "cucumber", "coconuts": "coconut", "gooseberries": "gooseberry", "amla": "gooseberry"}.get(crop, crop)
        records.append({"crop": crop, "stage": OPERATIONS[verb],
                        "day": (today + timedelta(days={"yesterday": -1, "today": 0, "tomorrow": 1}[day])).isoformat(),
                        "planned": bool(intent), "evidence": clause})
    return records
