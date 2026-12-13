from fastapi import APIRouter, Depends, HTTPException, status, Query

from app.schemas.book import (
    QuestionRead, QuestionCreate, QuestionOut, VariantOut, GenerateQuestionsResponse,
    VariantCreate, EvidenceOut,
)
from app.api.deps import get_current_user_required, get_current_admin_user, AsyncSessionDep
from app.ai_services.services import AIServiceError, AIResponseError
from app.services import quiz_ai
from app.models.book import Variant
from app import crud

from sqlalchemy import select

router = APIRouter(prefix="/question", tags=["Question"])


def ai_http_error(exc: Exception) -> HTTPException:
    if isinstance(exc, AIServiceError):
        return HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail="AI service is temporarily unavailable")
    return HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail="AI returned an invalid response")


@router.get("", dependencies=[Depends(get_current_user_required)], response_model=list[QuestionRead])
async def get_amount_question(
    async_session: AsyncSessionDep,
    book_id: int,
    topic_id: int,
    amount: int = Query(ge=1, le=50),
):
    return await crud.get_amount_question(
        async_session=async_session,
        book_id=book_id,
        topic_id=topic_id,
        amount=amount
    )


@router.get("/{question_id}", dependencies=[Depends(get_current_user_required)], response_model=QuestionRead)
async def get_question(
    async_session: AsyncSessionDep,
    book_id: int,
    topic_id: int,
    question_id: int
):
    question = await crud.get_question_by_id(
        async_session=async_session,
        book_id=book_id,
        topic_id=topic_id,
        question_id=question_id
    )

    if not question:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Question not found"
        )

    return question


@router.post(
    "/{question_id}/evidence",
    dependencies=[Depends(get_current_user_required)],
    response_model=EvidenceOut,
)
async def get_question_evidence(
    async_session: AsyncSessionDep,
    book_id: int,
    topic_id: int,
    question_id: int,
):
    """Return the book passage that proves the correct answer.

    Generated questions already carry it; for older or hand-written questions
    the AI finds it once and the result is stored.
    """
    question = await crud.get_question_by_id(
        async_session=async_session, book_id=book_id, topic_id=topic_id, question_id=question_id
    )
    if not question:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Question not found")
    if question.evidence_quote:
        return EvidenceOut(quote=question.evidence_quote, page=question.evidence_page)

    content = await crud.get_content_by_id(async_session=async_session, book_id=book_id, topic_id=topic_id)
    correct = await async_session.scalar(
        select(Variant.variant).where(Variant.question_id == question_id, Variant.is_correct == True)
    )
    if not content or not correct:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Topic text or correct answer not found")

    try:
        evidence = await quiz_ai.find_evidence(content, question.question, correct)
    except (AIServiceError, AIResponseError) as exc:
        raise ai_http_error(exc)

    question.evidence_quote = evidence.quote
    question.evidence_page = evidence.page
    await async_session.commit()
    return EvidenceOut(quote=evidence.quote, page=evidence.page)


@router.post(
    "",
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(get_current_admin_user)],
    response_model=QuestionRead
)
async def create_question(
    async_session: AsyncSessionDep,
    book_id: int,
    topic_id: int,
    create_question: QuestionCreate
) -> QuestionRead:
    current_question = await crud.create_question(
        async_session=async_session,
        book_id=book_id,
        topic_id=topic_id,
        question_in=create_question
    )
    return QuestionRead.model_validate(current_question)


@router.post(
    "/generate/{amount}",
    response_model=GenerateQuestionsResponse,
    dependencies=[Depends(get_current_user_required)]
)
async def generate_questions(
    async_session: AsyncSessionDep,
    book_id: int,
    topic_id: int,
    amount: int,
) -> GenerateQuestionsResponse:
    if not 1 <= amount <= 20:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="Amount must be from 1 to 20")

    content = await crud.get_content_by_id(
        async_session=async_session,
        book_id=book_id,
        topic_id=topic_id
    )
    if not content:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Content not found")

    try:
        generated = await quiz_ai.generate_questions(content, amount)
    except (AIServiceError, AIResponseError) as exc:
        raise ai_http_error(exc)

    questions_out: list[QuestionOut] = []
    for item in generated:
        current_question = await crud.create_question(
            async_session=async_session,
            book_id=book_id,
            topic_id=topic_id,
            question_in=QuestionCreate(question=item.question),
            evidence_quote=item.evidence_quote,
            evidence_page=item.evidence_page,
        )

        variants_out: list[VariantOut] = []
        for i, option in enumerate(item.options):
            current_variant = await crud.create_variant(
                async_session=async_session,
                book_id=book_id,
                topic_id=topic_id,
                question_id=current_question.id,
                variant_in=VariantCreate(variant=option, is_correct=(i == item.correct_index)),
            )
            variants_out.append(VariantOut(
                id=current_variant.id,
                variant=current_variant.variant,
                is_correct=current_variant.is_correct,
            ))

        questions_out.append(QuestionOut(
            id=current_question.id,
            question=current_question.question,
            variants=variants_out,
            evidence_quote=current_question.evidence_quote,
            evidence_page=current_question.evidence_page,
        ))

    return GenerateQuestionsResponse(book_id=book_id, topic_id=topic_id, questions=questions_out)


@router.put(
    "/{question_id}",
    dependencies=[Depends(get_current_admin_user)],
    response_model=QuestionRead
)
async def edit_question_text(
    async_session: AsyncSessionDep,
    book_id: int,
    topic_id: int,
    question_id: int,
    create_question: QuestionCreate
) -> QuestionRead:
    updated_question = await crud.update_question(
        async_session=async_session,
        book_id=book_id,
        topic_id=topic_id,
        question_id=question_id,
        question_in=create_question
    )

    if not updated_question:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Question not found")

    return updated_question


@router.delete(
    "/{question_id}",
    status_code=status.HTTP_200_OK,
    dependencies=[Depends(get_current_admin_user)]
)
async def delete_question(
    async_session: AsyncSessionDep,
    book_id: int,
    topic_id: int,
    question_id: int
):
    current_question = await crud.delete_question(
        async_session=async_session,
        book_id=book_id,
        topic_id=topic_id,
        question_id=question_id
    )

    if not current_question:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Question not found")

    return {"detail": "Successfully deleted"}
