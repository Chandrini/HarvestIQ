from pydantic import BaseModel, Field
from typing import List

class Farmer(BaseModel):
    name: str
    age: int
    phone: str
    village: str
    district: str
    state: str
    farm_size: float
    soil_type: str
    irrigation: str
    crops: List[str]