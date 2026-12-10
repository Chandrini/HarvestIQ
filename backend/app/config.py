from functools import lru_cache
from typing import Literal

from pydantic import AliasChoices, Field, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

DEFAULT_JWT_SECRET = "dev-only-change-me"


class Settings(BaseSettings):
    farm_model: str = "gemma3:4b"
    farm_provider: Literal["ollama", "gemini"] = "ollama"
    gemini_api_key: str = ""
    gemini_model: str = "gemini-3.1-flash-lite"
    model_config = SettingsConfigDict(env_file=".env", extra="ignore", populate_by_name=True)

    # "production" turns on startup safety checks (see _no_default_secret_in_production).
    environment: str = "development"

    # MONGO_URI / DATABASE_NAME are the names the original project used; both work.
    mongodb_uri: str = Field(
        "mongodb://localhost:27017", validation_alias=AliasChoices("MONGODB_URI", "MONGO_URI")
    )
    database_name: str = Field("harvestiq", validation_alias=AliasChoices("DATABASE_NAME"))

    jwt_secret: str = DEFAULT_JWT_SECRET
    jwt_expire_minutes: int = 60 * 24 * 7

    data_gov_api_key: str = ""
    agmarknet_resource_id: str = "9ef84268-d588-465a-a308-a864a43d0070"

    allowed_origins: str = "http://localhost:5173,http://127.0.0.1:5173"
    home_state: str = "Tamil Nadu"
    home_district: str = ""
    tracked_commodities: str = ""  # comma separated, exact data.gov.in names
    extra_states: str = ""  # comma separated, e.g. "Kerala" (alias handling is in the fetcher)
    watched_markets: str = ""  # comma separated name fragments, e.g. "tenkasi,dindigul"; empty = all

    # disease model
    disease_confidence_threshold: float = 0.60
    farm_crops: str = ""  # e.g. "Tomato,Corn"; empty = all 38 PlantVillage classes
    max_upload_mb: int = 8

    @model_validator(mode="after")
    def _no_default_secret_in_production(self):
        if self.environment.lower() == "production" and (
            self.jwt_secret == DEFAULT_JWT_SECRET or len(self.jwt_secret) < 32
        ):
            raise ValueError("JWT_SECRET must be a random value of 32+ characters in production")
        return self

    @staticmethod
    def _split(value: str) -> list[str]:
        return [v.strip() for v in value.split(",") if v.strip()]

    @property
    def origins(self) -> list[str]:
        return self._split(self.allowed_origins)

    @property
    def commodities(self) -> list[str]:
        return self._split(self.tracked_commodities)

    @property
    def crops(self) -> list[str]:
        return self._split(self.farm_crops)

    @property
    def extra_state_list(self) -> list[str]:
        return self._split(self.extra_states)

    @property
    def markets(self) -> list[str]:
        return self._split(self.watched_markets)


@lru_cache
def get_settings() -> Settings:
    return Settings()