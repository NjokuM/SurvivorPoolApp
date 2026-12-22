"""Email over HTTPS (Michael, 2026-12-22): Railway's Hobby plan blocks SMTP,
so reset codes go through Brevo or Resend's API."""
import json

import httpx
import pytest

from app.services import email

ALL_VARS = ["BREVO_API_KEY", "RESEND_API_KEY", "SMTP_HOST", "SMTP_USERNAME", "SMTP_PASSWORD", "EMAIL_FROM"]


@pytest.fixture
def clean_env(monkeypatch):
    for var in ALL_VARS:
        monkeypatch.delenv(var, raising=False)
    return monkeypatch


@pytest.fixture
def sent(monkeypatch):
    requests = []

    def handler(request):
        requests.append(request)
        return httpx.Response(201, json={"id": "abc"})

    monkeypatch.setattr(email, "_transport", httpx.MockTransport(handler))
    return requests


def test_not_configured_without_a_provider(clean_env):
    assert email.provider() is None
    assert email.email_configured() is False


def test_an_api_key_needs_a_sender(clean_env):
    clean_env.setenv("BREVO_API_KEY", "key")
    assert email.provider() is None
    clean_env.setenv("EMAIL_FROM", "support@example.com")
    assert email.provider() == "brevo"


@pytest.mark.asyncio
async def test_brevo_sends_over_https(clean_env, sent):
    clean_env.setenv("BREVO_API_KEY", "brevo-key")
    clean_env.setenv("EMAIL_FROM", "support@example.com")
    await email.send_email("player@example.com", "Your code", "123456")
    req = sent[0]
    assert str(req.url) == email.BREVO_URL
    assert req.headers["api-key"] == "brevo-key"
    body = json.loads(req.content)
    assert body["sender"] == {"name": "Survivor Pool", "email": "support@example.com"}
    assert body["to"] == [{"email": "player@example.com"}]
    assert body["textContent"] == "123456"


@pytest.mark.asyncio
async def test_resend_sends_over_https(clean_env, sent):
    clean_env.setenv("RESEND_API_KEY", "resend-key")
    clean_env.setenv("EMAIL_FROM", "codes@example.com")
    await email.send_email("player@example.com", "Your code", "123456")
    req = sent[0]
    assert str(req.url) == email.RESEND_URL
    assert req.headers["authorization"] == "Bearer resend-key"
    body = json.loads(req.content)
    assert body["from"] == "Survivor Pool <codes@example.com>"
    assert body["to"] == ["player@example.com"]


def test_brevo_wins_over_smtp(clean_env):
    clean_env.setenv("SMTP_HOST", "smtp.example.com")
    clean_env.setenv("SMTP_USERNAME", "u@example.com")
    clean_env.setenv("SMTP_PASSWORD", "p")
    assert email.provider() == "smtp"
    clean_env.setenv("BREVO_API_KEY", "key")
    clean_env.setenv("EMAIL_FROM", "support@example.com")
    assert email.provider() == "brevo"


@pytest.mark.asyncio
async def test_provider_errors_are_raised(clean_env, monkeypatch):
    monkeypatch.setattr(email, "_transport", httpx.MockTransport(lambda r: httpx.Response(401, text="bad key")))
    clean_env.setenv("BREVO_API_KEY", "wrong")
    clean_env.setenv("EMAIL_FROM", "support@example.com")
    with pytest.raises(RuntimeError, match="401"):
        await email.send_email("player@example.com", "Your code", "123456")
