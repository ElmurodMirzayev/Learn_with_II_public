from sqlalchemy.orm import Mapped, mapped_column
from sqlalchemy import String, false, Null
from typing import Optional
from app.db.base import Base
from datetime import datetime

class User(Base):
    __tablename__ = "user_account"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    firstname: Mapped[str]
    lastname: Mapped[str]
    username: Mapped[str]
    email: Mapped[str]
    hash_password: Mapped[str]
    verification_code: Mapped[str | None] = mapped_column(server_default=Null())
    verification_code_expires: Mapped[datetime | None] = mapped_column(server_default=Null())
    is_admin: Mapped[bool] = mapped_column(default=False, server_default=false())
    is_active: Mapped[bool] = mapped_column(default=True, server_default=false())
    is_email_verified: Mapped[bool] = mapped_column(default=False, server_default=false())


