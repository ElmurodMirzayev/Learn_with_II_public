from sqlalchemy.orm import Mapped, mapped_column
from sqlalchemy import ForeignKey, Text, true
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
