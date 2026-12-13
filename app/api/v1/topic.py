from fastapi import APIRouter, Depends, status, HTTPException

from app.api.deps import get_current_user_required, get_current_admin_user, AsyncSessionDep
from app.models.book import Topic
from app.schemas.book import TopicCreate, TopicRead, TopicUpdate, TopicReadList
from app import crud

from sqlalchemy import select


router = APIRouter(prefix="/topic", tags=["Topic"])


@router.get(
    "/all", 
    dependencies=[Depends(get_current_user_required)],
    response_model=TopicReadList
)
async def get_all_topic_from_book(
    async_session: AsyncSessionDep,
    book_id: int
):
    topics = await crud.get_all_topic(async_session=async_session, book_id=book_id)

    return TopicReadList(
        topics=[TopicRead.model_validate(topic) for topic in topics]
    )


@router.post(
    "", 
    status_code=status.HTTP_201_CREATED, 
    dependencies=[Depends(get_current_admin_user)],
    response_model=TopicRead
)
async def create_topic(
    async_session: AsyncSessionDep,
    topic_in: TopicCreate, 
    book_id: int
) -> TopicRead:
    
    current_topic = await crud.create_topic(async_session=async_session, book_id=book_id, topic_in=topic_in)

    return TopicRead.model_validate(current_topic)


# НА ДАННЫЙ МОМЕНТ НЕ ИСПОЛЗОВАТ ЭТОТ ENDPOINT.
@router.get("/page/{page}", dependencies=[Depends(get_current_user_required)])
async def get_topic_info_by_page(
    async_session: AsyncSessionDep,
    book_id: int,
    page: int
):
    topic = await async_session.scalar(select(Topic).where(Topic.book_id == book_id, Topic.start_page <= page, page <= Topic.end_page))
    
    if not topic:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Topic not found"
        )
    
    return topic


@router.put(
    "/{topic_id}", 
    dependencies=[Depends(get_current_admin_user)],
    response_model=TopicRead
)
async def update_topic(
    async_session: AsyncSessionDep, 
    updated_topic_in: TopicUpdate,
    book_id: int,
    topic_id: int,
) -> TopicRead:
    current_topic = await crud.update_topic(async_session=async_session, book_id=book_id, topic_id=topic_id, updated_topic_in=updated_topic_in)

    if not current_topic:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Topic not found"
        )

    return TopicRead.model_validate(current_topic)


@router.delete(
    "/{topic_id}", 
    dependencies=[Depends(get_current_admin_user)], 
    status_code=status.HTTP_200_OK
)
async def delete_topic(
    async_session: AsyncSessionDep, 
    book_id: int, 
    topic_id: int
):
    current_topic = await crud.delete_topic(async_session=async_session, book_id=book_id, topic_id=topic_id)

    if not current_topic:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Topic not found"
        )