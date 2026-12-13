from app.core.security import create_access_token
from app.core.crypting import hash_password, verify_password
from app.core.templates import jinja_templates
from app.schemas.auth import CreateUser, GetUser, VerifyCode, UpdateUser
from app.api.deps import get_db, get_current_user_required, AsyncSessionDep
from app.models.user import User
from app.services import user_service
from app.services.user_service import EmailSendError, send_email, generate_code

from fastapi import APIRouter, Request, Depends, HTTPException, status, Response
from fastapi.security import OAuth2PasswordRequestForm, OAuth2PasswordBearer
from fastapi.responses import HTMLResponse

from sqlalchemy import select, insert, update, delete
from sqlalchemy.ext.asyncio import AsyncSession

import logging
from typing import Annotated
from datetime import datetime, timedelta, timezone

from app import crud



logger = logging.getLogger("uvicorn.error")

router = APIRouter(prefix="/auth", tags=["auth"])

ACCESS_TOKEN_EXPIRE_MINUTES = 30


@router.get('/register', response_class=HTMLResponse)
async def get_register_page(request: Request):
    return jinja_templates.TemplateResponse(
        request=request, name='auth/register.html'
    )


@router.post('/register')
async def register_user(async_session: AsyncSessionDep, user_in: CreateUser):
    username = await crud.get_user_by_username(async_session=async_session, username=user_in.username)
    if username:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This username is already registred"
        )

    await crud.create_user(async_session=async_session, user_in=user_in)


    return {
        "status": status.HTTP_201_CREATED,
        "detail": "Accaunt successfuly created"
    }


@router.get('/login', name="login_page", response_class=HTMLResponse)
async def get_login_page(request: Request):
    return jinja_templates.TemplateResponse(
        request=request, name='auth/login.html'
    )


@router.post('/login', status_code=status.HTTP_200_OK)
async def login_for_access_token(response: Response, async_session: AsyncSessionDep, form_data: Annotated[OAuth2PasswordRequestForm, Depends()]):
    user = await user_service.authenticate_user(async_session, form_data.username, form_data.password)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={"sub": user.username}, expires_delta=access_token_expires
    )
    response.set_cookie(
        key="access_token",
        value=access_token,
        httponly=True,
        secure=True,
        samesite="lax",
        max_age=ACCESS_TOKEN_EXPIRE_MINUTES*60
        )


@router.post("/verify_email/{user_id}")
async def verify_email(
    async_session: AsyncSessionDep, 
    user_id: int
):
    current_user = await crud.get_user_by_id(
        async_session=async_session,
        user_id=user_id,
    )
    if not current_user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found",
        )
    
    code = generate_code()
    user_data = UpdateUser(
        verification_code=code, 
        verification_code_expires=datetime.now() + timedelta(minutes=10)
    )

    await crud.update_user(
        async_session=async_session, 
        db_user=current_user, 
        user_in=user_data
    )

    try:
        await send_email(current_user.email, code)
    except EmailSendError as exc:
        logger.error("Verification email to user %s failed: %s", current_user.id, exc)
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Could not send the email. Try again later.",
        )

    return {"message": "Код отправлен на вашу почту."}


@router.post("/verify_email/{user_id}/confirm")
async def confirm_email(
    async_session: AsyncSessionDep,
    user_id: int,
    data: VerifyCode
):
    current_user = await crud.get_user_by_id(
        async_session=async_session,
        user_id=user_id,
    )

    if not current_user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found",
        )

    if not current_user.verification_code or not current_user.verification_code_expires:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="code expired",
        )

    if datetime.now(timezone.utc).timestamp() > current_user.verification_code_expires.timestamp():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="code expired"
        )
    if data.code != current_user.verification_code:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="wrong code"
        )

    user_in = UpdateUser(
        is_email_verified=True,
        verification_code=None,
        verification_code_expires=None
    )

    await crud.update_user(async_session=async_session, db_user=current_user, user_in=user_in)

    return {"message": "Email подтвержден."}


@router.post("/logout")
async def logout_user(response: Response):
    response.delete_cookie("access_token")
    return {
        "status_code": status.HTTP_200_OK,
        "detail": "Succesfuly logout!"
    }


