from functools import lru_cache
from ipaddress import ip_network
from typing import Literal
from urllib.parse import urlsplit

from pydantic import AliasChoices, Field, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

DEFAULT_JWT_SECRET = "dev-only-change-me"


class Settings(BaseSettings):
    farm_model: str = "gemma3:4b"
    farm_provider: Literal["ollama", "gemini"] = "ollama"
    gemini_api_key: str = ""
    gemini_model: str = "gemini-3.1-flash-lite"
    model_config = SettingsConfigDict(env_file=".env", extra="ignore", populate_by_name=True, hide_input_in_errors=True)

    environment: Literal["production", "development"] | None = None
    invite_code: str = Field("", max_length=256, repr=False)
    ollama_url: str = "http://127.0.0.1:11434"
    forwarded_allow_ips: str = ""
    auth_per_minute: int = Field(5, ge=1)
    chat_per_minute: int = Field(12, ge=1)
    scan_per_minute: int = Field(6, ge=1)
    daily_model_calls: int = Field(100, ge=1)

    # MONGO_URI / DATABASE_NAME are the names the original project used; both work.
    mongodb_uri: str = Field(
        "mongodb://localhost:27017", validation_alias=AliasChoices("MONGODB_URI", "MONGO_URI")
    )
    database_name: str = Field("harvestiq", validation_alias=AliasChoices("DATABASE_NAME"))

    jwt_secret: str = Field(DEFAULT_JWT_SECRET, repr=False)
    jwt_expire_minutes: int = Field(60 * 24 * 7, ge=1)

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
    max_upload_mb: int = Field(8, ge=1, le=8)

    @model_validator(mode="after")
    def _no_default_secret_in_production(self):
        if self.environment == "production" and (
            self.jwt_secret == DEFAULT_JWT_SECRET or len(self.jwt_secret.strip()) < 32
        ):
            raise ValueError("JWT_SECRET must be a random value of 32+ characters in production")
        return self

    def validate_api(self):
        # Standalone ingestion jobs do not use API credentials.
        if self.environment is None:
            raise ValueError("Set ENVIRONMENT explicitly to production or development")
        # Uvicorn processes forwarded headers before FastAPI sees the request.
        for peer in self._split(self.forwarded_allow_ips):
            try:
                network = ip_network(peer)
            except ValueError:
                raise ValueError("FORWARDED_ALLOW_IPS requires explicit proxy IPs or CIDRs") from None
            if network.prefixlen == 0:
                raise ValueError("FORWARDED_ALLOW_IPS cannot trust the entire internet")
        if self.farm_provider == "gemini" and not self.gemini_api_key.strip():
            raise ValueError("Set GEMINI_API_KEY for Gemini")
        if self.farm_provider == "ollama":
            url = urlsplit(self.ollama_url)
            if not url.hostname or url.scheme not in {"http", "https"} or url.query or url.fragment:
                raise ValueError("Invalid OLLAMA_URL")
        if self.environment == "production":
            if len(set(self.jwt_secret.strip())) < 8:
                raise ValueError("Generate a random JWT_SECRET")
            if (len(self.invite_code.strip()) < 16 or len(set(self.invite_code.strip())) < 8
                    or self.invite_code == self.jwt_secret):
                raise ValueError("Generate a separate INVITE_CODE of at least 16 characters")
            if ("mongodb_uri" not in self.model_fields_set
                    or not self.mongodb_uri.startswith(("mongodb://", "mongodb+srv://"))
                    or "USER:PASSWORD" in self.mongodb_uri):
                raise ValueError("Set MONGODB_URI explicitly")
            if not self.origins:
                raise ValueError("Set ALLOWED_ORIGINS")
            for origin in self.origins:
                url = urlsplit(origin)
                if (url.scheme != "https" or not url.hostname or "*" in origin or url.username
                        or url.path or url.query or url.fragment):
                    raise ValueError("Specify exact HTTPS origins in ALLOWED_ORIGINS")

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
