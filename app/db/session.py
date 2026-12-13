from sqlalchemy import create_engine
from sqlalchemy.orm import Session
from sqlalchemy.ext.asyncio import create_async_engine, async_sessionmaker, AsyncSession
from app.db.base import Base
from app.models.user import User
from typing import Generator
from dotenv import load_dotenv
import os

load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL")

engine = create_async_engine(
    DATABASE_URL,
    echo=os.getenv("DB_ECHO") == "1",
    pool_pre_ping=True,
)
async_session_maker = async_sessionmaker(engine, expire_on_commit=False, class_=AsyncSession)

