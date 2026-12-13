from fastapi import APIRouter, Request, Depends
from app.core.templates import jinja_templates
from app.models.user import User
from app.api.deps import get_current_user_required
from typing import Annotated

router = APIRouter(prefix="/quiz", tags=["Quiz page"])

@router.get("")
async def get_quiz_page(
    request: Request, 
    book_id: int, 
    topic_id: int, 
    current_user: Annotated[User, Depends(get_current_user_required)]
):
    
    return jinja_templates.TemplateResponse(
                request=request,
                name="quiz.html",
                context={
                    "book_id": book_id,
                    "topic_id": topic_id,
                    "local": False,
                    "username": current_user.username,
                    "is_admin": current_user.is_admin,
                }
            )
