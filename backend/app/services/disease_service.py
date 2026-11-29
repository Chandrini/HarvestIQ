import json
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
DATA_PATH = BASE_DIR / "data" / "diseases.json"

# Load disease database once when the server starts
try:
    with open(DATA_PATH, "r", encoding="utf-8") as f:
        DISEASE_DB = json.load(f)
except (FileNotFoundError, json.JSONDecodeError):
    DISEASE_DB = {}


def get_disease_info(class_name: str):
    """
    Returns disease metadata for a PlantVillage class.
    """

    default = {
        "display_name": class_name.replace("___", " ").replace("_", " "),
        "severity": "Unknown",
        "description": "Disease information not available.",
        "symptoms": [],
        "organic_treatment": [],
        "chemical_treatment": [],
        "prevention": [],
        "spread_speed": "Unknown",
        "rain_risk": "Unknown",
        "ideal_temperature": "Unknown",
        "ideal_humidity": "Unknown"
    }

    return DISEASE_DB.get(class_name, default)