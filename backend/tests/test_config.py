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

def test_api_requires_explicit_environment(monkeypatch):
    monkeypatch.delenv("ENVIRONMENT", raising=False)
    with pytest.raises(ValueError, match="ENVIRONMENT"):
        Settings(_env_file=None).validate_api()


def test_api_checks_production_credentials():
    good = dict(environment="production", jwt_secret="abcdef0123456789" * 3,
                invite_code="separate-private-invite", allowed_origins="https://farm.example.org",
                mongodb_uri="mongodb://mongo:27017", farm_provider="ollama")
    Settings(_env_file=None, **good).validate_api()
    for change in (dict(environment="prod"), dict(allowed_origins="*"),
                   dict(allowed_origins="http://farm.example.org"), dict(jwt_secret="x" * 48),
                   dict(invite_code=""), dict(invite_code=good["jwt_secret"]), dict(mongodb_uri=""),
                   dict(farm_provider="gemini", gemini_api_key=""), dict(ollama_url="invalid"),
                   dict(daily_model_calls=0)):
        with pytest.raises(ValueError):
            Settings(_env_file=None, **(good | change)).validate_api()


@pytest.mark.parametrize("peers", ["*", "0.0.0.0/0", "::/0", "proxy.invalid", "10.0.0.1,*"])
def test_proxy_allowlist_rejects_unsafe_values(peers):
    with pytest.raises(ValueError, match="FORWARDED_ALLOW_IPS"):
        Settings(_env_file=None, environment="development", forwarded_allow_ips=peers).validate_api()


def test_setup_invite_preserves_existing_secrets(tmp_path):
    from dotenv import dotenv_values

    from scripts.setup_invite import setup_invite

    path = tmp_path / ".env"
    path.write_text("JWT_SECRET=preserve\nINVITE_CODE=\n")
    setup_invite(path)
    values = dotenv_values(path)
    assert len(values["INVITE_CODE"]) >= 32
    assert values["JWT_SECRET"] == "preserve"
    setup_invite(path)
    assert dotenv_values(path) == values
