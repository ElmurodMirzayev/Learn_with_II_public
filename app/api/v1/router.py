from fastapi import APIRouter, Depends
from app.api.deps import get_current_verified_user
from app.api.v1.auth import router as auth_router
from app.api.v1.users import router as users_router
from app.api.v1.book import router as books_router
from app.api.v1.topic import router as topic_router
from app.api.v1.quiz import router as quiz_router
from app.api.v1.question import router as question_router
from app.api.v1.variant import router as variant_router
from app.api.v1.written_quiz import router as written_quiz_router
from app.api.v1.local_book import router as local_book_router
from app.api.v1.files import router as files_router



router = APIRouter()


router.include_router(auth_router)
router.include_router(users_router)
# Public like /static: covers are shown on the home page before login.
router.include_router(files_router)

router.include_router(
    local_book_router,
    dependencies=[Depends(get_current_verified_user)]
)

router.include_router(
    books_router,
    dependencies=[Depends(get_current_verified_user)]
)

router.include_router(
    topic_router,
    prefix="/book/{book_id}",
    dependencies=[Depends(get_current_verified_user)]
)
router.include_router(
    quiz_router,
    prefix="/book/{book_id}/topic/{topic_id}",
    dependencies=[Depends(get_current_verified_user)]
)
router.include_router(
    question_router,
    prefix="/book/{book_id}/topic/{topic_id}",
    dependencies=[Depends(get_current_verified_user)]
)
router.include_router(
    variant_router,
    prefix="/book/{book_id}/topic/{topic_id}/question/{question_id}",
    dependencies=[Depends(get_current_verified_user)]
)
router.include_router(
    written_quiz_router,
    prefix="/book/{book_id}/topic/{topic_id}",
    dependencies=[Depends(get_current_verified_user)]
)

