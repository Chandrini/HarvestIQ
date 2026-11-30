import pytest
from pydantic import ValidationError

from app.config import Settings


def test_production_refuses_the_default_jwt_secret():
    with pytest.raises(ValidationError):
        Settings(environment="production", jwt_secret="dev-only-change-me")


def test_production_refuses_a_short_jwt_secret():
    with pytest.raises(ValidationError):
        Settings(environment="production", jwt_secret="too-short")


def test_production_accepts_a_long_random_secret():
    s = Settings(environment="production", jwt_secret="x" * 40)
    assert s.environment == "production"


def test_development_keeps_working_with_the_default_secret():
    assert Settings(environment="development", jwt_secret="dev-only-change-me")