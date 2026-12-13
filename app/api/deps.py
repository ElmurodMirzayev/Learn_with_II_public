from jwt.exceptions import InvalidTokenError

from fastapi import Depends, Cookie, HTTPException, status

from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import async_session_maker
from app.services import user_service
from app.db.session import engine
from app.core.security import decode_access_token
from app.models.user import User
from app.exceptions import EmailNotVerified, AuthRequired

import os
from typing import Annotated, AsyncGenerator


async def get_db() -> AsyncGenerator[AsyncSession, None]:
    async with async_session_maker() as session:
        yield session


async def get_current_user(db: Annotated[AsyncSession, Depends(get_db)], access_token: Annotated[str | None, Cookie()] = None) -> User:
    
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    
    try:
        payload = decode_access_token(token=access_token)
        username = payload.get("sub")
        if username is None:
            raise credentials_exception
    except InvalidTokenError:
        raise credentials_exception
    user = await user_service.get_user(db, username=username)
    if not user:
        raise credentials_exception
    return user


async def get_current_user_optional(
    db: Annotated[AsyncSession, Depends(get_db)], 
    access_token: Annotated[str | None, Cookie()] = None
) -> User | None:
    
    if not access_token:
        return None
    try:
        payload = decode_access_token(token=access_token)
        username = payload.get('sub')
        if username is None:
            return None
    except InvalidTokenError:
        raise AuthRequired
    return await user_service.get_user(db, username)


def get_current_user_required(current_user: Annotated[User | None, Depends(get_current_user_optional)]):
    if not current_user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="You must login",
            headers={"WWW-Authenticate": "Bearer"}
        )
    return current_user


def get_current_admin_user(current_user: Annotated[User | None, Depends(get_current_user_required)]):
    if not current_user.is_admin:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You don't have permission to perform this action"
        )
    return current_user


def get_current_active_user(current_user: Annotated[User, Depends(get_current_user)]) -> User:
    if not current_user.is_active:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, 
            detail="Inactive user"
        )
    
    return current_user


def email_verification_required() -> bool:
    # Set REQUIRE_EMAIL_VERIFICATION=false to let users in without confirming their email.
    return os.getenv("REQUIRE_EMAIL_VERIFICATION", "true").strip().lower() not in {"0", "false", "no", "off"}


def get_current_verified_user(current_user: Annotated[User, Depends(get_current_active_user)]) -> User:
    if email_verification_required() and not current_user.is_email_verified:
        raise EmailNotVerified
    return current_user


AsyncSessionDep = Annotated[AsyncSession, Depends(get_db)]
    