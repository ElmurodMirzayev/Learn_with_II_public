"""Saving admin books and structuring them into topics in the background."""
import asyncio
import logging
import uuid
from pathlib import Path

from fastapi import UploadFile
from sqlalchemy import update, insert

from app.db.session import async_session_maker
from app.models.book import Book, Topic, StructureStatus
from app.services.book_structure import read_pdf_pages, structure_pages, StructureError

logger = logging.getLogger(__name__)

STATIC_DIR = Path(__file__).resolve().parent.parent / "static"
UPLOAD_IMAGE_PATH = STATIC_DIR / "images" / "cover_images"
UPLOAD_BOOK_PATH = STATIC_DIR / "pdf_books"
URL_COVER_IMAGES = "/static/images/cover_images"
URL_PDF_FILES = "/static/pdf_books"


async def save_upload(upload: UploadFile, folder: Path) -> str:
    """Store an uploaded file under a random name and return that name."""
    folder.mkdir(parents=True, exist_ok=True)
    filename = f"{uuid.uuid4()}{Path(upload.filename or '').suffix.lower()}"
    content = await upload.read()
    await asyncio.to_thread((folder / filename).write_bytes, content)
    await upload.close()
    return filename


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
            pdf_path = UPLOAD_BOOK_PATH / book.file_name
            pages, outline = await asyncio.to_thread(read_pdf_pages, str(pdf_path))
            topics, method = await structure_pages(pages, outline)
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
