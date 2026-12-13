from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.models.user import User
from app.core.crypting import verify_password
from dotenv import load_dotenv
from email.message import EmailMessage
from aiosmtplib import SMTP
import os
import secrets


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


async def send_email(to_email: str, code: str):
    message = EmailMessage()

    message["From"] = os.getenv("SMTP_USER")
    message["To"] = to_email
    message["Subject"] = "Подтверждения email"

    message.set_content(
        f"Ваш код подтверждения: {code}\n\n"
        "Код действителен в течение 10 минут."
    )

    smtp = SMTP(
        hostname=os.getenv("SMTP_HOST"),
        port=int(os.getenv("SMTP_PORT")),
        # start_tls=True,
    )

    await smtp.connect()

    if os.getenv("SMTP_USER") and os.getenv("SMTP_PASSWORD"):
        
        await smtp.login(
            os.getenv("SMTP_USER"),
            os.getenv("SMTP_PASSWORD"),
        )

    await smtp.send_message(message)
    await smtp.quit()


def generate_code() -> str:
    return f"{secrets.randbelow(1_000_000):06d}"
