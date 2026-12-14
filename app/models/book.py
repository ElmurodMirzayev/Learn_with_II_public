from sqlalchemy.orm import Mapped, mapped_column
from datetime import datetime

from sqlalchemy import DateTime, ForeignKey, LargeBinary, String, Text, func, true
from app.db.base import Base


class StructureStatus:
    """Progress of the automatic split of a book into topics."""
    NONE = "none"
    PROCESSING = "processing"
    DONE = "done"
    FAILED = "failed"


class Book(Base):
    __tablename__ = "books"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    title: Mapped[str]
    author: Mapped[str]
    description: Mapped[str] = mapped_column(Text)
    cover_image: Mapped[str]
    pdf_file: Mapped[str]
    file_name: Mapped[str]
    is_active: Mapped[bool] = mapped_column(default=True)
    structure_status: Mapped[str] = mapped_column(default=StructureStatus.NONE, server_default=StructureStatus.NONE)
    structure_error: Mapped[str | None] = mapped_column(Text, default=None)


class Topic(Base):
    __tablename__ = "topics"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    book_id: Mapped[int] = mapped_column(ForeignKey("books.id"))
    title: Mapped[str]
    content: Mapped[str] = mapped_column(Text)
    start_page: Mapped[int]
    end_page: Mapped[int]
    is_active: Mapped[bool] = mapped_column(default=True, server_default=true())


class Question(Base):
    __tablename__ = "questions"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    book_id: Mapped[int] = mapped_column(ForeignKey("books.id"))
    topic_id: Mapped[int] = mapped_column(ForeignKey("topics.id"))
    question: Mapped[str]
    is_active: Mapped[bool] = mapped_column(default=True)
    # A short passage from the book that proves the correct answer.
    evidence_quote: Mapped[str | None] = mapped_column(Text, default=None)
    evidence_page: Mapped[int | None] = mapped_column(default=None)


class Variant(Base):
    __tablename__ = "variants"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    book_id: Mapped[int] = mapped_column(ForeignKey("books.id"))
    topic_id: Mapped[int] = mapped_column(ForeignKey("topics.id"))
    question_id: Mapped[int] = mapped_column(ForeignKey("questions.id"))
    variant: Mapped[str]
    is_correct: Mapped[bool] = mapped_column(default=False)


class StoredFile(Base):
    """An uploaded file (book PDF or cover) kept in the database.

    Free hosts wipe their disk on every restart, so uploads live here instead.
    """
    __tablename__ = "stored_files"

    id: Mapped[int] = mapped_column(primary_key=True)
    key: Mapped[str] = mapped_column(String(80), unique=True, index=True)
    content_type: Mapped[str] = mapped_column(String(120))
    size: Mapped[int]
    data: Mapped[bytes] = mapped_column(LargeBinary, deferred=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
