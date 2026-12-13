from pydantic import BaseModel
from datetime import datetime


class CreateUser(BaseModel):
    firstname: str
    lastname: str
    username: str
    email: str
    password: str
    confirm_password: str


class UpdateUser(BaseModel):
    firstname: str | None = None
    lastname: str | None = None
    email: str | None = None
    is_email_verified: bool | None = None
    verification_code: str | None = None
    verification_code_expires: datetime | None = None
    password: str | None = None


class GetUser(BaseModel):
    username: str
    password: str


class VerifyCode(BaseModel):
    code: str