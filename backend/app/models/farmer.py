from pydantic import BaseModel, Field
from typing import List
from uuid import uuid4


class Farmer(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid4()))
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