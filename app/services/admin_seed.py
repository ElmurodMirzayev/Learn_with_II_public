import logging
import os

from sqlalchemy import select

from app.core.crypting import hash_password, verify_password
from app.db.session import async_session_maker
from app.models.user import User

logger = logging.getLogger("uvicorn.error")


async def ensure_admin() -> None:
    """Create (or repair) the admin account from ADMIN_USERNAME / ADMIN_PASSWORD / ADMIN_EMAIL.

    Runs on every start, so the account comes back with admin rights and the
    configured password even if it was changed or demoted in the database.
    Nothing happens while ADMIN_PASSWORD is not set.
    """
    password = os.getenv("ADMIN_PASSWORD")
    if not password:
        logger.info("ADMIN_PASSWORD is not set: admin account not created")
        return

    username = os.getenv("ADMIN_USERNAME") or "admin"
    email = os.getenv("ADMIN_EMAIL") or f"{username}@elver.local"

    async with async_session_maker() as session:
        user = await session.scalar(select(User).where(User.username == username))
        if user is None:
            session.add(User(
                firstname="Admin",
                lastname="ElVer",
                username=username,
                email=email,
                hash_password=hash_password(password),
                is_admin=True,
                is_active=True,
                is_email_verified=True,
            ))
            action = "created"
        else:
            user.is_admin = True
            user.is_active = True
            user.is_email_verified = True
            if not verify_password(password, user.hash_password):
                user.hash_password = hash_password(password)
            action = "updated"
        await session.commit()

    logger.info("Admin account '%s' %s", username, action)
