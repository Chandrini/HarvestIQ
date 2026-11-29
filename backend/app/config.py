from functools import lru_cache

from pydantic import AliasChoices, Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore", populate_by_name=True)

    # MONGO_URI / DATABASE_NAME are the names the original project used; both work.
    mongodb_uri: str = Field(
        "mongodb://localhost:27017", validation_alias=AliasChoices("MONGODB_URI", "MONGO_URI")
    )
    database_name: str = Field("harvestiq", validation_alias=AliasChoices("DATABASE_NAME"))

    jwt_secret: str = "dev-only-change-me"
    jwt_expire_minutes: int = 60 * 24 * 7

    data_gov_api_key: str = ""
    agmarknet_resource_id: str = "9ef84268-d588-465a-a308-a864a43d0070"

    allowed_origins: str = "http://localhost:5173"
    home_state: str = "Tamil Nadu"
    home_district: str = ""
    tracked_commodities: str = ""  # comma separated, exact data.gov.in names

    # disease model
    disease_confidence_threshold: float = 0.60
    farm_crops: str = ""  # e.g. "Tomato,Corn"; empty = all 38 PlantVillage classes
    max_upload_mb: int = 8

    @property
    def origins(self) -> list[str]:
        return [o.strip() for o in self.allowed_origins.split(",") if o.strip()]

    @property
    def commodities(self) -> list[str]:
        return [c.strip() for c in self.tracked_commodities.split(",") if c.strip()]

    @property
    def crops(self) -> list[str]:
        return [c.strip() for c in self.farm_crops.split(",") if c.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
