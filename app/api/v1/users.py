from fastapi import APIRouter, Depends, Response, Request
from app.api.deps import get_current_active_user
from app.core.templates import jinja_templates
from app.models.user import User
from typing import Annotated


router = APIRouter(prefix="/users", tags=["Users"])



@router.get("/me")
async def read_users_me(
    request: Request, 
    current_user: Annotated[User, Depends(get_current_active_user)]
):
    return jinja_templates.TemplateResponse(
        request=request,
        name="infoaboutuser.html",
        context={
            "id": current_user.id,
            "firstname": current_user.firstname,
            "lastname": current_user.lastname,
            "username": current_user.username,
            "email": current_user.email,
            "is_admin": current_user.is_admin,
            "is_email_verified": current_user.is_email_verified,
        }
    )

