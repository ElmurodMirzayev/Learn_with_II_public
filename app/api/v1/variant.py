from fastapi import APIRouter, Depends, HTTPException, status
from app.models.user import User
from app.models.book import Variant
from app.schemas.book import VariantCreate, VariantRead, VariantReadList, VariantUpdate
from app.api.deps import get_current_user_optional, get_current_user_required, get_db, get_current_admin_user, AsyncSessionDep
from app import crud
from typing import Annotated
from sqlalchemy import select, update, insert, delete
from sqlalchemy.ext.asyncio import AsyncSession


router = APIRouter(prefix="/variant", tags=["Variant"])

@router.get(
    "/all", 
    dependencies=[Depends(get_current_user_required)], 
    response_model=VariantReadList
)
async def get_variants_of_question(
    async_session: AsyncSessionDep, 
    book_id: int,
    topic_id: int,
    question_id: int
) -> VariantReadList:

    variants = await crud.get_variants_of_question(
        async_session=async_session, 
        book_id=book_id, 
        topic_id=topic_id, 
        question_id=question_id
    )

    if not variants:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Variants not found"
        )

    return variants


@router.post(
    "", 
    status_code=status.HTTP_201_CREATED, 
    dependencies=[Depends(get_current_admin_user)],
    response_model=VariantRead
)
async def create_variant(
    async_session: AsyncSessionDep,
    book_id: int,
    topic_id: int,
    question_id: int,
    variant_in: VariantCreate
) -> VariantRead:
    
    current_variant = await crud.create_variant(
        async_session=async_session, 
        book_id=book_id, 
        topic_id=topic_id, 
        question_id=question_id, 
        variant_in=variant_in
    )

    return VariantRead(
        id=current_variant.id, 
        variant=current_variant.variant
    )


@router.delete(
    "/{variant_id}", 
    status_code=status.HTTP_200_OK, 
    dependencies=[Depends(get_current_admin_user)]
)
async def delete_variant(
    async_session: AsyncSessionDep,
    book_id: int,
    topic_id: int, 
    question_id: int, 
    variant_id: int
):
    current_variant = await crud.delete_variant(
        async_session=async_session,
        book_id=book_id,
        topic_id=topic_id,
        question_id=question_id,
        variant_id=variant_id
    )

    if not current_variant:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Variant not found"
        )


@router.put(
    "/{variant_id}", 
    dependencies=[Depends(get_current_admin_user)]
)
async def edit_variant_text(
    async_session: AsyncSessionDep, 
    book_id: int, 
    topic_id: int, 
    question_id: int, 
    variant_id: int, 
    updated_variant: VariantUpdate
):
    current_variant = await crud.update_variant(
        async_session=async_session,
        book_id=book_id,
        topic_id=topic_id,
        question_id=question_id,
        variant_id=variant_id,
        updated_variant=updated_variant
    )

    if not current_variant:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Variant not found"
        )

    return VariantRead.model_validate(current_variant)

