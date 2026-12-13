from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.models.user import User
from app.core.crypting import verify_password
from dotenv import load_dotenv
from email.message import EmailMessage
from aiosmtplib import SMTP
import os
import secrets

import httpx


load_dotenv()


async def get_user(db: AsyncSession, username: str) -> User | None:
    user = await db.scalar(select(User).where(User.username == username))
    return user


async def authenticate_user(db: AsyncSession, username: str, password: str) -> User | None:
    user = await get_user(db, username)
    if not user:
        return None
    if not verify_password(password, user.hash_password):
        return None
    return user


BREVO_API_URL = "https://api.brevo.com/v3/smtp/email"
EMAIL_TIMEOUT_SECONDS = 15


class EmailSendError(Exception):
    """The verification email could not be delivered to the mail provider."""


def _email_text(code: str) -> tuple[str, str]:
    subject = "Подтверждения email"
    body = (
        f"Ваш код подтверждения: {code}\n\n"
        "Код действителен в течение 10 минут."
    )
    return subject, body


async def _send_with_brevo(api_key: str, to_email: str, code: str) -> None:
    # Brevo's HTTP API goes over HTTPS, which works on hosts that block SMTP ports.
    subject, body = _email_text(code)
    sender = os.getenv("EMAILS_FROM_EMAIL") or os.getenv("SMTP_USER")
    payload = {
        "sender": {"email": sender, "name": os.getenv("PROJECT_NAME") or "ElVer"},
        "to": [{"email": to_email}],
        "subject": subject,
        "textContent": body,
    }
    async with httpx.AsyncClient(timeout=EMAIL_TIMEOUT_SECONDS) as client:
        response = await client.post(
            BREVO_API_URL,
            json=payload,
            headers={"api-key": api_key, "accept": "application/json"},
        )
    if response.status_code >= 400:
        raise EmailSendError(f"Brevo returned {response.status_code}: {response.text[:300]}")


async def _send_with_smtp(to_email: str, code: str) -> None:
    subject, body = _email_text(code)
    message = EmailMessage()
    message["From"] = os.getenv("EMAILS_FROM_EMAIL") or os.getenv("SMTP_USER")
    message["To"] = to_email
    message["Subject"] = subject
    message.set_content(body)

    # STARTTLS is used automatically when the server offers it (e.g. Gmail on 587).
    smtp = SMTP(
        hostname=os.getenv("SMTP_HOST"),
        port=int(os.getenv("SMTP_PORT")),
        timeout=EMAIL_TIMEOUT_SECONDS,
    )
    await smtp.connect()
    if os.getenv("SMTP_USER") and os.getenv("SMTP_PASSWORD"):
        await smtp.login(os.getenv("SMTP_USER"), os.getenv("SMTP_PASSWORD"))
    await smtp.send_message(message)
    await smtp.quit()


async def send_email(to_email: str, code: str) -> None:
    """Send the verification code: Brevo API when BREVO_API_KEY is set, SMTP otherwise."""
    try:
        api_key = os.getenv("BREVO_API_KEY")
        if api_key:
            await _send_with_brevo(api_key, to_email, code)
        else:
            await _send_with_smtp(to_email, code)
    except EmailSendError:
        raise
    except Exception as exc:
        raise EmailSendError(f"{type(exc).__name__}: {exc}") from exc


def generate_code() -> str:
    return f"{secrets.randbelow(1_000_000):06d}"
