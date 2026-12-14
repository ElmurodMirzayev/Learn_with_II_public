"""Saving admin books and structuring them into topics in the background."""
import asyncio
import logging
import os
import uuid
from pathlib import Path

from fastapi import UploadFile
from sqlalchemy import insert, select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import async_session_maker
from app.models.book import Book, StoredFile, Topic, StructureStatus
from app.services.book_structure import read_pdf_pages, structure_pages, StructureError

logger = logging.getLogger(__name__)

STATIC_DIR = Path(__file__).resolve().parent.parent / "static"
# Books uploaded before files moved to the database still live here.
UPLOAD_BOOK_PATH = STATIC_DIR / "pdf_books"
URL_FILES = "/files"
MAX_UPLOAD_BYTES = int(os.getenv("MAX_UPLOAD_MB", "60")) * 1024 * 1024


class UploadTooLarge(Exception):
    pass


async def save_upload(session: AsyncSession, upload: UploadFile, default_type: str) -> str:
    """Store an uploaded file in the database and return its public URL."""
    content = await upload.read()
    await upload.close()
    if len(content) > MAX_UPLOAD_BYTES:
        raise UploadTooLarge(f"{upload.filename} is larger than {MAX_UPLOAD_BYTES // (1024 * 1024)} MB")

    key = f"{uuid.uuid4().hex}{Path(upload.filename or '').suffix.lower()}"
    content_type = upload.content_type
    if not content_type or content_type == "application/octet-stream":
        content_type = default_type
    session.add(StoredFile(key=key, content_type=content_type, size=len(content), data=content))
    await session.flush()
    return f"{URL_FILES}/{key}"


def stored_key(url: str) -> str | None:
    """The StoredFile key of a /files/<key> URL, or None for other URLs."""
    prefix = f"{URL_FILES}/"
    return url[len(prefix):] if url and url.startswith(prefix) else None


async def read_book_pdf(session: AsyncSession, book: Book) -> bytes:
    key = stored_key(book.pdf_file)
    if key:
        data = await session.scalar(select(StoredFile.data).where(StoredFile.key == key))
        if data is None:
            raise FileNotFoundError(f"Stored file {key} is missing")
        return data
    return await asyncio.to_thread((UPLOAD_BOOK_PATH / book.file_name).read_bytes)


async def structure_book(book_id: int) -> None:
    """Background task: split the book's PDF into topics and save them.

    Opens its own DB session because it runs after the request finished.
    """
    async with async_session_maker() as session:
        book = await session.get(Book, book_id)
        if not book:
            return
        book.structure_status = StructureStatus.PROCESSING
        book.structure_error = None
        await session.commit()

        try:
            pdf_bytes = await read_book_pdf(session, book)
            pages, outline = await asyncio.to_thread(read_pdf_pages, pdf_bytes)
            topics, method = await structure_pages(pages, outline)
        except FileNotFoundError:
            await _mark_failed(session, book, "The PDF file of this book is missing. Upload the book again.")
            return
        except StructureError as exc:
            await _mark_failed(session, book, str(exc))
            return
        except Exception:  # noqa: BLE001 - a background task must record every failure
            logger.exception("Structuring book %s failed", book_id)
            await _mark_failed(session, book, "Unexpected error while reading the PDF.")
            return

        # Old topics stay in the table (questions point to them) but are hidden.
        await session.execute(
            update(Topic).where(Topic.book_id == book_id).values(is_active=False)
        )
        await session.execute(insert(Topic), [
            {
                "book_id": book_id,
                "title": t.title,
                "content": t.content,
                "start_page": t.start_page,
                "end_page": t.end_page,
            }
            for t in topics
        ])
        book.structure_status = StructureStatus.DONE
        book.structure_error = None
        await session.commit()
        logger.info("Book %s structured into %d topics using %s", book_id, len(topics), method)


async def _mark_failed(session, book: Book, message: str) -> None:
    book.structure_status = StructureStatus.FAILED
    book.structure_error = message
    await session.commit()
