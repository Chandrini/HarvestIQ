"""Dated Crop Doctor evidence for a single farmer's assistant conversation."""
import re
from datetime import datetime, timedelta


def history_requested(message):
    return bool(re.search(
        r"\b(compare|changed?|difference|previous|earlier|last|older|history|before|recent)\b"
        r".*\b(scans?|photos?|pictures?|images?|leaves|leaf)\b|"
        r"\b(scans?|photos?|pictures?|images?|leaves|leaf)\b.*"
        r"\b(compare|changed?|difference|previous|earlier|last|history|before)\b|"
        r"முந்தைய.*(படம்|இலை)|கடைசி.*(படம்|இலை)|"
        r"\b(pazhaya|munnadi|lastu)\b.*\b(photo|scan|ilai)\b", message, re.I))


def scan_reply(evidence):
    """Render the actual retrieved records without generating a progression claim."""
    rows = evidence["scans"]
    if evidence["status"] == "invalid_date_range":
        return "Please choose a valid scan date range."
    if not rows:
        return ("I couldn't find saved observations for that crop and date range. "
                "Upload two clear photos and identify the crop in each message.")
    lines = ["**Saved scan observations**"]
    for index, row in enumerate(rows, 1):
        stamp = datetime.fromisoformat(row["time"]).strftime("%d %b %Y, %I:%M %p")
        crop = row.get("crop") or "Crop unconfirmed"
        lines.append(f"**Scan {index} — {stamp} IST ({crop}, {row['source']})**")
        lines.extend(f"- {item}" for item in row["observations"])
    if len(rows) == 1:
        lines.append("Only one matching scan is available. Upload another photo to compare.")
    else:
        descriptions = []
        for row in rows:
            parts = {}
            for observation in row["observations"]:
                for sentence in re.split(r"(?<=[.!?])\s+", observation.strip()):
                    key = " ".join(sentence.casefold().split()).rstrip(".!?")
                    if key:
                        parts[key] = sentence
            descriptions.append(parts)
        first, second = descriptions
        lines.append("**Comparison of saved notes**")
        if first.keys() & second.keys():
            lines.append("Both scans mention: " + " ".join(first[k] for k in first if k in second))
        for label, notes, other in (("Earlier", first, second), ("Later", second, first)):
            unique = [value for key, value in notes.items() if key not in other]
            if unique:
                lines.append(f"{label} scan alone mentions: " + " ".join(unique))
        lines.append("A detail mentioned once may simply have been omitted from the other description.")
        lines.append("These are tentative descriptions. Different leaves, lighting or camera angles can explain differences. Disease progression and treatment effectiveness cannot be established from these records.")
    lines.append("**Next check:** Photograph the same marked leaf in daylight, including its underside. Record whether tissue is missing, spots are increasing, or new leaves are affected.")
    return "\n\n".join(lines)


async def scan_history(db, owner, crop, start, end, today, history=()):
    """Read the two latest observations in an inclusive IST calendar interval."""
    end = min(end or today, today)
    if start and start > end:
        return {"status": "invalid_date_range", "scans": []}
    # Crop Doctor writes ISO-8601 timestamps with a common Asia/Kolkata offset.
    time_filter = {"$lt": (end + timedelta(days=1)).isoformat()}
    if start:
        time_filter["$gte"] = start.isoformat()
    query = {"owner": owner, "time": time_filter, "observations.0": {"$exists": True}}
    if crop.strip():
        query["crop"] = {"$regex": "^" + re.escape(crop.strip()) + "$", "$options": "i"}
    fields = {"_id": 0, "crop": 1, "time": 1, "observations": 1}
    rows = await db.crop_scans.find(query, fields).sort([("time", -1), ("_id", -1)]).limit(2).to_list(2)
    for row in rows:
        row["source"] = "Crop Doctor"
    for turn in history:
        stamp = turn.get("time", "")
        turn_crop = turn.get("photo_crop", "")
        if not turn.get("ai_observations") or not stamp or (crop and turn_crop and turn_crop.casefold() != crop.casefold()):
            continue
        if stamp >= time_filter["$lt"] or stamp < time_filter.get("$gte", ""):
            continue
        rows.append({"time": stamp, "crop": turn_crop, "observations": turn["ai_observations"],
                     "source": "Assistant photo"})
    rows = sorted(rows, key=lambda row: row["time"])[-2:]
    return {
        "source": "Saved crop photo observations",
        "status": ("no_observations", "one_observation", "two_observations")[len(rows)],
        "crop": crop, "from": start.isoformat() if start else None, "through": end.isoformat(),
        "scans": rows,
        "interpretation": "Quote the dated visible observations as tentative. Different scans may show "
                          "different plants. Do not infer disease progression, recovery or treatment success.",
    }
