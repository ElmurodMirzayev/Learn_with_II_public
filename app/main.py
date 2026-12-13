from fastapi import FastAPI, Request, Depends, status
from fastapi.responses import RedirectResponse, JSONResponse

from app.api.v1.router import router
from app.api.deps import get_current_user_optional
from app.core.templates import jinja_templates
from app.exceptions import EmailNotVerified, AuthRequired
from app.models.user import User

from fastapi.staticfiles import StaticFiles
from fastapi.responses import HTMLResponse
from typing import Annotated
from urllib.parse import urlencode

app = FastAPI()
app.include_router(router)
app.mount("/static", StaticFiles(directory="app/static"), name="static")

PUBLIC_PATHS = {"/", "/auth/login", "/auth/register", "/docs", "/openapi.json", "/redoc"}

def _next_query(request: Request):
    target = request.url.path
    if request.url.query:
        target += f"?{request.url.query}"
    return urlencode({"next": target})


def _wants_html(request: Request):
    accept = request.headers.get("accept", "")
    wants_html = (
        request.method == "GET"
        and "text/html" in accept
    )

    return wants_html


@app.exception_handler(EmailNotVerified)
async def on_email_not_verified(request: Request, exc: EmailNotVerified):
    if _wants_html(request):
        return RedirectResponse(
            f"/users/me?{_next_query(request)}", status_code=303
        )
    return JSONResponse(
        {"detail": "Email not verified", "code": "EMAIL_NOT_VERIFIED"},
        status_code=status.HTTP_403_FORBIDDEN,
    )


@app.exception_handler(AuthRequired)
async def on_auth_required(request: Request, exc: AuthRequired):
    if _wants_html(request):
        response = RedirectResponse(
            f"/auth/login?{_next_query(request)}",
            status_code=status.HTTP_303_SEE_OTHER,
        )
        response.delete_cookie("access_token")
        return response

    return JSONResponse(
        {"detail": "Not authenticated"},
        status_code=status.HTTP_401_UNAUTHORIZED,
        headers={"WWW-Authenticate": "Bearer"},
    )


@app.get('/', response_class=HTMLResponse)
async def root(
    request: Request, 
    current_user: Annotated[User | None, Depends(get_current_user_optional)]
):
    if current_user is None:
        return jinja_templates.TemplateResponse(
            request=request, 
            name="index.html"
        )
    
    return jinja_templates.TemplateResponse(
        request=request,
        name="index.html",
        context={
            "firstname": current_user.firstname,
            "lastname": current_user.lastname,
            "username": current_user.username,
            "email": current_user.email,
            "is_admin": current_user.is_admin,
        }
    )


