from fastapi import APIRouter, BackgroundTasks, Depends, Request, HTTPException, status, UploadFile, Form, File
from fastapi.responses import RedirectResponse

from app.schemas.book import TopicCreate, BookCreate, BookReadList, BookRead, StructureStatusOut
from app.api.deps import get_current_user_optional, get_current_user_required, get_current_admin_user, AsyncSessionDep
from app.models.book import Book, Topic, StructureStatus
from app.core.templates import jinja_templates
from app.models.user import User
from app.services import book_service
from app import crud

from sqlalchemy import insert, update, select, func

from typing import Annotated, Optional


router = APIRouter(prefix="/book", tags=["Book"])


@router.get("")
async def get_readbookpage(
    request: Request,
    book_id: int,
    current_user: Annotated[User | None, Depends(get_current_user_optional)],
    topic_id: Optional[int] = None
):
    if not current_user:
        return RedirectResponse(url=f"/auth/login?next={request.url.path}")

    return jinja_templates.TemplateResponse(
        request=request,
        name="readbook.html",
        context={
            "book_id": book_id,
            "topic_id": topic_id,
            "local": False,
            "username": current_user.username,
            "is_admin": current_user.is_admin,
        }
    )


@router.get(
    "/all",
    dependencies=[Depends(get_current_user_required)],
    response_model=BookReadList
)
async def get_all_book(
    async_session: AsyncSessionDep,
):
    return await crud.get_all_book(async_session=async_session)


@router.get("/{book_id}", dependencies=[Depends(get_current_user_required)], response_model=BookRead)
async def get_book(
    async_session: AsyncSessionDep,
    book_id: int
):
    book = await crud.get_book_by_id(async_session=async_session, book_id=book_id)

    if not book:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Book not found"
        )

    return book


@router.get(
    "/{book_id}/structure",
    dependencies=[Depends(get_current_user_required)],
    response_model=StructureStatusOut,
)
async def get_structure_status(async_session: AsyncSessionDep, book_id: int):
    book = await crud.get_book_by_id(async_session=async_session, book_id=book_id)
    if not book:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Book not found")
    topics_count = await async_session.scalar(
        select(func.count()).select_from(Topic).where(Topic.book_id == book_id, Topic.is_active == True)
    )
    return StructureStatusOut(
        book_id=book.id,
        structure_status=book.structure_status,
        structure_error=book.structure_error,
        topics_count=topics_count or 0,
    )


@router.post(
    "/{book_id}/structure",
    dependencies=[Depends(get_current_admin_user)],
    status_code=status.HTTP_202_ACCEPTED,
)
async def restructure_book(async_session: AsyncSessionDep, book_id: int, background_tasks: BackgroundTasks):
    """Run the automatic split into topics again (replaces the current topics)."""
    book = await crud.get_book_by_id(async_session=async_session, book_id=book_id)
    if not book:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Book not found")
    if book.structure_status == StructureStatus.PROCESSING:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="The book is already being structured")

    book.structure_status = StructureStatus.PROCESSING
    book.structure_error = None
    await async_session.commit()
    background_tasks.add_task(book_service.structure_book, book_id)
    return {"book_id": book_id, "structure_status": StructureStatus.PROCESSING}


@router.post("", status_code=status.HTTP_201_CREATED, dependencies=[Depends(get_current_admin_user)])
async def create_book(
    async_session: AsyncSessionDep,
    background_tasks: BackgroundTasks,
    title: Annotated[str, Form()],
    author: Annotated[str, Form()],
    upload_pdf: Annotated[UploadFile, File()],
    description: Annotated[str, Form()] = "",
    upload_cover_image: Annotated[UploadFile | None, File()] = None,
):
    if upload_pdf.content_type not in ("application/pdf", "application/octet-stream") \
            and not (upload_pdf.filename or "").lower().endswith(".pdf"):
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="The book file must be a PDF")

    try:
        pdf_url = await book_service.save_upload(async_session, upload_pdf, "application/pdf")
        cover_url = ""
        if upload_cover_image is not None and upload_cover_image.filename:
            cover_url = await book_service.save_upload(async_session, upload_cover_image, "image/jpeg")
    except book_service.UploadTooLarge as exc:
        await async_session.rollback()
        raise HTTPException(status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE, detail=str(exc))

    book_in = BookCreate(
        title=title,
        description=description,
        author=author,
        cover_image=cover_url,
        pdf_file=pdf_url,
        file_name=upload_pdf.filename or "book.pdf",
    )

    current_book_id = await crud.create_book(async_session=async_session, book_in=book_in)
    await async_session.execute(
        update(Book).where(Book.id == current_book_id).values(structure_status=StructureStatus.PROCESSING)
    )
    await async_session.commit()

    # Split the book into topics with AI after the response is sent.
    background_tasks.add_task(book_service.structure_book, current_book_id)

    return {
        "current_book_id": current_book_id,
        "structure_status": StructureStatus.PROCESSING,
    }


@router.delete("/{book_id}", status_code=status.HTTP_204_NO_CONTENT, dependencies=[Depends(get_current_admin_user)])
async def delete_book(async_session: AsyncSessionDep, book_id: int):
    """Hide a book from the library (its topics and questions stay for history)."""
    book = await async_session.get(Book, book_id)
    if not book or not book.is_active:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Book not found")
    book.is_active = False
    await async_session.commit()


@router.post("/{book_id}", dependencies=[Depends(get_current_admin_user)])
async def save_json_structured_topics(
    async_session: AsyncSessionDep,
    book_id: int,
    json_structured_file: list[TopicCreate]
):
    """Manual fallback: replace the book's topics with a JSON list."""
    await async_session.execute(update(Topic).where(Topic.book_id == book_id).values(is_active=False))
    for element in json_structured_file:
        await async_session.execute(insert(Topic).values(
                book_id=book_id,
                title=element.title,
                content=element.content or element.title,
                start_page=element.start_page,
                end_page=element.end_page
            ))
    await async_session.execute(
        update(Book).where(Book.id == book_id).values(structure_status=StructureStatus.DONE, structure_error=None)
    )
    await async_session.commit()
    return {"saved": len(json_structured_file)}
