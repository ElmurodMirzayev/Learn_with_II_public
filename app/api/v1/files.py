"""Serves uploaded files (book PDFs, covers) stored in the database."""
from fastapi import APIRouter, HTTPException, Request, Response, status
from sqlalchemy import select

from app.api.deps import AsyncSessionDep
from app.models.book import StoredFile

router = APIRouter(prefix="/files", tags=["files"])

# Keys are random and a file never changes under its key, so browsers may cache it forever.
CACHE_CONTROL = "public, max-age=31536000, immutable"


@router.get("/{key}")
async def get_file(key: str, request: Request, async_session: AsyncSessionDep):
    etag = f'"{key}"'
    if request.headers.get("if-none-match") == etag:
        return Response(status_code=status.HTTP_304_NOT_MODIFIED, headers={"ETag": etag, "Cache-Control": CACHE_CONTROL})

    row = (await async_session.execute(
        select(StoredFile.content_type, StoredFile.data).where(StoredFile.key == key)
    )).first()
    if row is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="File not found")

    return Response(
        content=row.data,
        media_type=row.content_type,
        headers={"ETag": etag, "Cache-Control": CACHE_CONTROL},
    )
