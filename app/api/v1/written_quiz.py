from fastapi import APIRouter, Request, Depends, HTTPException, status
from fastapi.responses import RedirectResponse
from typing import Annotated
from app.core.templates import jinja_templates
from app.api.deps import get_current_user_optional, get_current_user_required, AsyncSessionDep
from app.api.v1.question import ai_http_error
from app.ai_services.services import AIServiceError, AIResponseError
from app.models.user import User
from app.schemas.book import WrittenQuizRequest
from app.services import quiz_ai
from app import crud

router = APIRouter(prefix="/written_quiz", tags=["Written Quiz"])


@router.get("")
async def get_written_quiz_page(
    request: Request,
    current_user: Annotated[User | None, Depends(get_current_user_optional)],
    book_id: int,
    topic_id: int
):
    if not current_user:
        return RedirectResponse(url=f"/auth/login?next={request.url.path}")

    return jinja_templates.TemplateResponse(
        request=request,
        name="written_quiz.html",
        context={
            "book_id": book_id,
            "topic_id": topic_id,
            "local": False,
            "username": current_user.username,
            "is_admin": current_user.is_admin,
        }
    )


@router.post("", dependencies=[Depends(get_current_user_required)])
async def answere_question(
    async_session: AsyncSessionDep,
    book_id: int,
    topic_id: int,
    data: WrittenQuizRequest
):
    content_of_topic = await crud.get_content_by_id(async_session=async_session, book_id=book_id, topic_id=topic_id)

    if not content_of_topic:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Topic has no content"
        )

    try:
        feedback = await quiz_ai.review_written_answer(content_of_topic, data.user_answere)
    except (AIServiceError, AIResponseError) as exc:
        raise ai_http_error(exc)

    return {"role": "assistant", "content": feedback}
