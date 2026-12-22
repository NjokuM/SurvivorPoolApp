# app/services/email.py
"""Sending email (password reset codes).

Railway's Hobby plan blocks outgoing SMTP, so email goes over an HTTPS API
(Michael, 2026-12-22). Whichever is configured is used, in this order:

  BREVO_API_KEY   Brevo (free tier; can send from a single verified address,
                  e.g. the support Gmail, without owning a domain)
  RESEND_API_KEY  Resend (needs a verified domain to email anyone but the
                  account owner - the plan once a domain is bought)
  SMTP_HOST, SMTP_USERNAME, SMTP_PASSWORD (+ SMTP_PORT)
                  plain SMTP - local development, or a Railway Pro plan

EMAIL_FROM is the sender address (falls back to SMTP_USERNAME for SMTP).
Settings are read on each send, so changing a Railway variable only needs
the usual redeploy.
"""

import asyncio
import os
import smtplib
from email.message import EmailMessage

import httpx

SENDER_NAME = "Survivor Pool"
BREVO_URL = "https://api.brevo.com/v3/smtp/email"
RESEND_URL = "https://api.resend.com/emails"

# Tests swap this for an httpx.MockTransport.
_transport = None


def _env(name: str):
    value = os.getenv(name)
    return value.strip() if value and value.strip() else None


def provider():
    """'brevo' | 'resend' | 'smtp' | None (not configured)."""
    sender = _env("EMAIL_FROM")
    if _env("BREVO_API_KEY") and sender:
        return "brevo"
    if _env("RESEND_API_KEY") and sender:
        return "resend"
    if _env("SMTP_HOST") and _env("SMTP_USERNAME") and _env("SMTP_PASSWORD") and (sender or _env("SMTP_USERNAME")):
        return "smtp"
    return None


def email_configured() -> bool:
    return provider() is not None


async def _post(url: str, headers: dict, payload: dict) -> None:
    async with httpx.AsyncClient(timeout=15, transport=_transport) as client:
        res = await client.post(url, headers=headers, json=payload)
    if res.status_code >= 300:
        # The body says why (bad key, unverified sender...) without the key.
        raise RuntimeError(f"Email provider returned {res.status_code}: {res.text[:300]}")


def _send_smtp(to: str, subject: str, body: str) -> None:
    msg = EmailMessage()
    msg["From"] = f"{SENDER_NAME} <{_env('EMAIL_FROM') or _env('SMTP_USERNAME')}>"
    msg["To"] = to
    msg["Subject"] = subject
    msg.set_content(body)
    with smtplib.SMTP(_env("SMTP_HOST"), int(_env("SMTP_PORT") or 587), timeout=15) as smtp:
        smtp.starttls()
        smtp.login(_env("SMTP_USERNAME"), _env("SMTP_PASSWORD"))
        smtp.send_message(msg)


async def send_email(to: str, subject: str, body: str) -> None:
    """Send a plain-text email with the configured provider."""
    kind = provider()
    sender = _env("EMAIL_FROM")
    if kind == "brevo":
        await _post(
            BREVO_URL,
            {"api-key": _env("BREVO_API_KEY"), "accept": "application/json"},
            {
                "sender": {"name": SENDER_NAME, "email": sender},
                "to": [{"email": to}],
                "subject": subject,
                "textContent": body,
            },
        )
    elif kind == "resend":
        await _post(
            RESEND_URL,
            {"Authorization": f"Bearer {_env('RESEND_API_KEY')}"},
            {"from": f"{SENDER_NAME} <{sender}>", "to": [to], "subject": subject, "text": body},
        )
    elif kind == "smtp":
        # smtplib is blocking, so run it off the event loop.
        await asyncio.to_thread(_send_smtp, to, subject, body)
    else:
        raise RuntimeError("Email isn't configured")
