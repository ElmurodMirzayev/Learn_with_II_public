from app.models.user import User
from app.models.book import Book, Topic, Question, Variant
from app.schemas.auth import CreateUser, UpdateUser
from app.schemas.book import (
    BookCreate,
    BookRead,
    BookReadList,
    QuestionCreate, 
    VariantCreate, 
    QuestionUpdate, 
    QuestionRead, 
    TopicRead, 
    TopicUpdate, 
    TopicCreate,
    VariantRead,
    VariantReadList,
    VariantUpdate
)
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, update, delete, insert, func
from app.core.crypting import hash_password
from typing import Sequence

# -------------user crud-------------
async def get_user_by_username(*, async_session: AsyncSession, username: str) -> User | None:
    statement = select(User).where(User.username == username)
    user = (await async_session.execute(statement)).scalar_one_or_none()
    return user


async def get_user_by_id(*, async_session: AsyncSession, user_id: int) -> User | None:
    statement = select(User).where(User.id == user_id)
    user = (await async_session.execute(statement)).scalar_one_or_none()
    return user


async def update_user(*, async_session: AsyncSession, db_user: User, user_in: UpdateUser) -> str:
    user_data = user_in.model_dump(exclude_unset=True)
    extra_data = {}
    if "password" in user_data:
        password = user_data.pop("password")
        hashed_password = hash_password(password)
        extra_data["hash_password"] = hashed_password

    user_data.update(extra_data) 
    for key, value in user_data.items():
        if not hasattr(db_user, key):
            raise AttributeError(f"User has no attribute {key}")
        setattr(db_user, key, value)


    async_session.add(db_user)
    await async_session.commit()
    await async_session.refresh(db_user)

    return db_user


async def create_user(*, async_session: AsyncSession, user_in: CreateUser) -> User:

    user_dict = user_in.model_dump()
    user_dict.pop("confirm_password")
    user_dict["hash_password"] = hash_password(user_dict.pop("password"))

    statement = insert(User).values(
        **user_dict
    ).returning(User)

    current_user = (await async_session.execute(statement)).scalar_one()

    await async_session.commit()

    return current_user


# -------------book crud-------------
async def get_all_book(*, async_session: AsyncSession) -> BookReadList:
    books = await async_session.scalars(select(Book).where(Book.is_active == True).order_by(Book.id))
    books = books.all()
    return BookReadList(
        books=[BookRead.model_validate(book) for book in books]
    )


async def get_book_by_id(*, async_session: AsyncSession, book_id: int) -> Book | None:
    book = await async_session.scalar(select(Book).where(Book.id == book_id))
    return book


async def create_book(*, async_session: AsyncSession, book_in: BookCreate) -> int:
    book_dict = book_in.model_dump()
    inserted_book_id = await async_session.execute(insert(Book).values(**book_dict).returning(Book.id))
    inserted_book_id = inserted_book_id.scalar_one()
    await async_session.commit()

    return inserted_book_id


# -------------topic crud-------------
async def get_all_topic(*, async_session: AsyncSession, book_id: int) -> Sequence[Topic]:
    topics = await async_session.scalars(
        select(Topic).where(Topic.book_id == book_id, Topic.is_active == True).order_by(Topic.start_page, Topic.id)
    )
    return topics.all()


async def get_content_by_id(*, async_session: AsyncSession, book_id: int, topic_id: int) -> str | None:
    content = await async_session.scalar(select(Topic.content).where(Topic.book_id == book_id, Topic.id == topic_id))
    return content


async def create_topic(*, async_session: AsyncSession, book_id: int, topic_in: TopicCreate) -> Topic | None:
    topic_dict = topic_in.model_dump(exclude_unset=True)
    topic_dict["book_id"] = book_id
    current_topic = await async_session.execute(insert(Topic).values(
            **topic_dict
        ).returning(Topic)
    )

    await async_session.commit()
    return current_topic.scalar_one_or_none()


async def update_topic(*, async_session: AsyncSession, book_id: int, topic_id: int, updated_topic_in: TopicUpdate) -> Topic | None:
    updated_topic_dict = updated_topic_in.model_dump(exclude_unset=True)
    current_topic = await async_session.execute(update(Topic).where(Topic.book_id == book_id, Topic.id == topic_id).values(
                            **updated_topic_dict
                        ).returning(Topic)
                    )
    await async_session.commit()
    return current_topic.scalar_one_or_none()


async def delete_topic(*, async_session: AsyncSession, book_id: int, topic_id: int) -> Topic | None:
    current_topic = await async_session.execute(update(Topic)
                        .where(Topic.book_id == book_id, Topic.id == topic_id)
                        .values(is_active=False).returning(Topic)
                        )
    await async_session.commit()
    return current_topic.scalar_one_or_none()


# -------------question crud-------------
async def get_question_by_id(*, async_session: AsyncSession, book_id: int, topic_id: int, question_id: int) -> Question:
    question = await async_session.scalar(select(Question).where(
        Question.book_id == book_id, 
        Question.topic_id == topic_id, 
        Question.id == question_id
        )
    )
    return question


async def get_amount_question(*, async_session: AsyncSession, book_id: int, topic_id: int, amount: int) -> Sequence[Question]:
    questions = await async_session.scalars(select(Question).where(
        Question.book_id == book_id, 
        Question.topic_id == topic_id,
        Question.is_active == True
        ).order_by(func.random()).limit(amount)
    )

    return questions.all()


async def create_question(
    *, async_session: AsyncSession, book_id: int, topic_id: int, question_in: QuestionCreate,
    evidence_quote: str | None = None, evidence_page: int | None = None,
) -> Question:
    question_dict = question_in.model_dump()
    question_dict["evidence_quote"] = evidence_quote
    question_dict["evidence_page"] = evidence_page
    question_dict["book_id"] = book_id
    question_dict["topic_id"] = topic_id
    current_question = await async_session.execute(insert(Question).values(
                                    **question_dict
                                ).returning(Question)
                            )

    await async_session.commit()

    return current_question.scalar_one()


async def update_question(*, async_session: AsyncSession, book_id: int, topic_id: int, question_id: int, question_in: QuestionUpdate) -> QuestionRead:
    question_dict = question_in.model_dump()
    current_question = await async_session.execute(update(Question).where(
                                                Question.book_id == book_id,
                                                Question.topic_id == topic_id,
                                                Question.id == question_id,
                                                ).values(**question_dict)
                                                .returning(Question)
                                            )
    current_question = current_question.scalar_one_or_none()
    await async_session.commit()
    if current_question is None:
        return None
    return QuestionRead.model_validate(current_question)


async def delete_question(*,  async_session: AsyncSession, book_id: int, topic_id: int, question_id: int):
    current_question = await async_session.execute(update(Question).where(
                                    Question.book_id == book_id, 
                                    Question.topic_id == topic_id, 
                                    Question.id == question_id
                                    ).values(
                                    is_active=False
                                    ).returning(Question)
                                )
    current_question = current_question.scalar_one_or_none()
    await async_session.commit()
    return current_question


# -------------variant crud-------------
async def get_variants_of_question(*, async_session: AsyncSession, book_id: int, topic_id: int, question_id: int) -> VariantReadList | None:
    variants = await async_session.scalars(select(Variant).where(
                    Variant.book_id == book_id, 
                    Variant.topic_id == topic_id, 
                    Variant.question_id == question_id
                    )
                )
    variants = variants.all()

    return VariantReadList(
        variants=[VariantRead.model_validate(variant) for variant in variants]
    )
    


async def create_variant(*, async_session: AsyncSession, book_id: int, topic_id: int, question_id: int, variant_in: VariantCreate) -> Variant | None:
    variant_dict = variant_in.model_dump()
    variant_dict["book_id"] = book_id
    variant_dict["topic_id"] = topic_id
    variant_dict["question_id"] = question_id
    current_variant = await async_session.execute(insert(Variant).values(
                                                                **variant_dict
                                                            ).returning(Variant)
                                                        )
    await async_session.commit()

    return current_variant.scalar_one_or_none()


async def delete_variant(*, async_session: AsyncSession, book_id: int, topic_id: int, question_id: int, variant_id: int) -> Variant | None:
    current_variant = await async_session.execute(delete(Variant).where(
                            Variant.book_id==book_id,
                            Variant.topic_id==topic_id,
                            Variant.question_id==question_id,
                            Variant.id==variant_id,
                            ).returning(Variant)
                        )
    
    current_variant = current_variant.scalar_one_or_none()
    await async_session.commit()
    return current_variant


async def update_variant(*, async_session: AsyncSession, book_id: int, topic_id: int, question_id: int, variant_id: int, updated_variant: VariantUpdate) -> Variant | None:
    updated_variant_dict = updated_variant.model_dump(exclude_unset=True)
    current_variant = await async_session.execute(update(Variant).where(
                            Variant.book_id==book_id,
                            Variant.topic_id==topic_id,
                            Variant.question_id==question_id,
                            Variant.id==variant_id,
                            ).values(**updated_variant_dict).returning(Variant)
                        )
    current_variant = current_variant.scalar_one_or_none()
    await async_session.commit()
    return current_variant


