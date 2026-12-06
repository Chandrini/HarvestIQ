"""Vision-assisted differential diagnosis using a small, curated reference index."""
import re
from pydantic import BaseModel, Field
from typing import Literal

REFERENCES = [
    {"id": "cucumber-mildew", "crop": "cucumber", "name": "Downy mildew",
     "symptoms": "Angular yellow patches bounded by veins; grey-purple growth underneath.",
     "guidance": "Inspect leaf undersides; reduce prolonged leaf wetness and improve airflow.",
     "url": "https://extension.umn.edu/agriculture/specialty-crops/vegetable-farming/disease-management/downy-mildew-of-cucurbits"},
    {"id": "coconut-rot", "crop": "coconut", "name": "Leaf rot",
     "symptoms": "Wet-looking brown lesions on spear leaves, merging into rot; damaged emerging leaves.",
     "guidance": "Have the spear and adjacent leaves inspected; TNAU recommends removal of rotted tissue.",
     "url": "https://www.agritech.tnau.ac.in/crop_protection/coconut_diseases_6.html"},
    {"id": "coconut-blight", "crop": "coconut", "name": "Leaf blight",
     "symptoms": "Outer mature fronds with drying leaflets progressing inward from burnt-looking tips.",
     "guidance": "Inspect outer fronds and nuts; arrange removal of severely affected foliage with a trained worker.",
     "url": "https://agritech.tnau.ac.in/crop_protection/coconut_diseases_3.html"},
    {"id": "amla-rust", "crop": "amla", "name": "Rust",
     "symptoms": "Pink-brown raised pustules on leaflets; dark pustules on fruits.",
     "guidance": "Inspect fruit and both leaf surfaces; consult the local extension office for confirmation and management.",
     "url": "https://agritech.tnau.ac.in/horticulture/pdf/tech_bulletin/national/IPM_Amla_Pest_Revised-sep2011.pdf#page=4"},
]


class Finding(BaseModel):
    name: str
    reason: str
    reference_ids: list[str] = Field(default_factory=list, max_length=4)


class Inspection(BaseModel):
    crop: str
    observations: list[str] = Field(max_length=6)
    status: Literal["possible_issue", "no_visible_issue", "unclear"]
    possibilities: list[Finding] = Field(max_length=3)
    next_checks: list[str] = Field(max_length=5)


def retrieve(crop):
    words = set(re.findall(r"\w+", crop.casefold()))
    if words & {"gooseberry", "aonla", "nelli", "emblica"}:
        words.add("amla")
    if "cucumbers" in words:
        words.add("cucumber")
    return [r for r in REFERENCES if r["crop"] in words]
