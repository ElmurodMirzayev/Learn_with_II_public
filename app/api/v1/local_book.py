"""Books a regular user adds for themselves.

The PDF and its topics stay in the user's browser (IndexedDB). The server only
runs stateless AI tasks on text the browser sends and stores nothing.
"""
from typing import Annotated

from fastapi import APIRouter, Depends, Request, HTTPException, status

from app.api.deps import get_current_user_required, get_current_verified_user
from app.api.v1.question import ai_http_error
from app.ai_services.services import AIServiceError, AIResponseError
from app.core.templates import jinja_templates
from app.models.user import User
from app.schemas.book import (
    LocalStructureRequest, LocalStructureResponse, LocalTopic, LocalQuestionsRequest,
    LocalEvidenceRequest, LocalWrittenRequest, EvidenceOut,
)
from app.services import quiz_ai
from app.services.book_structure import PageText, OutlineEntry, structure_pages, StructureError

router = APIRouter(prefix="/my-books", tags=["Local books"])

CurrentUser = Annotated[User, Depends(get_current_verified_user)]


def _page(request: Request, user: User, template: str, **context):
    return jinja_templates.TemplateResponse(
        request=request,
        name=template,
        context={"local": True, "username": user.username, "is_admin": False, **context},
    )


# ---- pages (the book itself is read from the browser storage by JS)

@router.get("/read")
async def read_local_book(request: Request, user: CurrentUser):
    return _page(request, user, "readbook.html", book_id="", topic_id="")


@router.get("/quiz")
async def local_quiz(request: Request, user: CurrentUser):
    return _page(request, user, "quiz.html", book_id="", topic_id="")


@router.get("/written")
async def local_written_quiz(request: Request, user: CurrentUser):
    return _page(request, user, "written_quiz.html", book_id="", topic_id="")


# ---- stateless AI tasks

@router.post("/structure", response_model=LocalStructureResponse, dependencies=[Depends(get_current_user_required)])
async def structure_local_book(data: LocalStructureRequest):
    pages = [PageText(p.number, p.text, p.headings) for p in data.pages]
    outline = [OutlineEntry(o.title, o.page) for o in data.outline]
    try:
        topics, method = await structure_pages(pages, outline)
    except StructureError as exc:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=str(exc))
    return LocalStructureResponse(
        topics=[LocalTopic(title=t.title, content=t.content, start_page=t.start_page, end_page=t.end_page) for t in topics],
        method=method,
    )


@router.post("/questions", dependencies=[Depends(get_current_user_required)])
async def generate_local_questions(data: LocalQuestionsRequest):
    try:
        generated = await quiz_ai.generate_questions(data.content, data.amount)
    except (AIServiceError, AIResponseError) as exc:
        raise ai_http_error(exc)

    # Ids only need to be unique inside this one test.
    return {
        "questions": [
            {
                "id": qi + 1,
                "question": q.question,
                "evidence_quote": q.evidence_quote,
                "evidence_page": q.evidence_page,
                "variants": [
                    {"id": (qi + 1) * 10 + vi, "variant": option, "is_correct": vi == q.correct_index}
                    for vi, option in enumerate(q.options)
                ],
            }
            for qi, q in enumerate(generated)
        ]
    }


@router.post("/evidence", response_model=EvidenceOut, dependencies=[Depends(get_current_user_required)])
async def find_local_evidence(data: LocalEvidenceRequest):
    try:
        evidence = await quiz_ai.find_evidence(data.content, data.question, data.correct_answer)
    except (AIServiceError, AIResponseError) as exc:
        raise ai_http_error(exc)
    return EvidenceOut(quote=evidence.quote, page=evidence.page)


@router.post("/written", dependencies=[Depends(get_current_user_required)])
async def review_local_written(data: LocalWrittenRequest):
    try:
        feedback = await quiz_ai.review_written_answer(data.content, data.user_answere)
    except (AIServiceError, AIResponseError) as exc:
        raise ai_http_error(exc)
    return {"role": "assistant", "content": feedback}
