from pydantic import BaseModel, ConfigDict, Field


class BookBase(BaseModel):
    title: str
    description: str
    author: str
    cover_image: str


class BookCreate(BookBase):
    pdf_file: str
    file_name: str


class BookRead(BookBase):
    id: int
    pdf_file: str
    file_name: str
    structure_status: str = "none"
    structure_error: str | None = None

    model_config = ConfigDict(from_attributes=True)


class BookReadList(BaseModel):
    books: list[BookRead]


class TopicBase(BaseModel):
    title: str
    content: str
    start_page: int
    end_page: int


class TopicCreate(TopicBase):
    content: str = None


class TopicRead(TopicBase):
    id: int

    model_config = ConfigDict(from_attributes=True)


class TopicUpdate(TopicBase):
    title: str | None = None
    content: str | None = None
    start_page: int | None = None
    end_page: int | None = None


class TopicReadList(BaseModel):
    topics: list[TopicRead]


class QuestionRead(BaseModel):
    id: int
    question: str
    evidence_quote: str | None = None
    evidence_page: int | None = None

    model_config = ConfigDict(from_attributes=True)


class QuestionCreate(BaseModel):
    question: str


class QuestionUpdate(BaseModel):
    question: str


class VariantCreate(BaseModel):
    variant: str
    is_correct: bool = False


class VariantUpdate(BaseModel):
    variant: str = None
    is_correct: bool = None


class VariantRead(BaseModel):
    id: int
    variant: str
    is_correct: bool

    model_config = ConfigDict(from_attributes=True)


class VariantOut(BaseModel):
    id: int
    variant: str
    is_correct: bool


class VariantReadList(BaseModel):
    variants: list[VariantRead]


class WrittenQuizRequest(BaseModel):
    user_answere: str


class QuestionOut(BaseModel):
    id: int
    question: str
    variants: list[VariantOut]
    evidence_quote: str | None = None
    evidence_page: int | None = None

class GenerateQuestionsResponse(BaseModel):
    book_id: int
    topic_id: int
    questions: list[QuestionOut]



class EvidenceOut(BaseModel):
    quote: str
    page: int | None = None


class StructureStatusOut(BaseModel):
    book_id: int
    structure_status: str
    structure_error: str | None = None
    topics_count: int


# ---- Local books: live only in the user's browser, never stored on the server.

class LocalPage(BaseModel):
    number: int = Field(ge=1)
    text: str = Field(max_length=50_000)
    headings: list[str] = Field(default_factory=list, max_length=60)


class LocalOutlineEntry(BaseModel):
    title: str
    page: int = Field(ge=1)


class LocalStructureRequest(BaseModel):
    pages: list[LocalPage] = Field(min_length=1, max_length=1500)
    outline: list[LocalOutlineEntry] = Field(default_factory=list, max_length=1000)


class LocalTopic(BaseModel):
    title: str
    content: str
    start_page: int
    end_page: int


class LocalStructureResponse(BaseModel):
    topics: list[LocalTopic]
    method: str


class LocalQuestionsRequest(BaseModel):
    content: str = Field(min_length=1, max_length=200_000)
    amount: int = Field(ge=1, le=20)


class LocalEvidenceRequest(BaseModel):
    content: str = Field(min_length=1, max_length=200_000)
    question: str
    correct_answer: str


class LocalWrittenRequest(BaseModel):
    content: str = Field(min_length=1, max_length=200_000)
    user_answere: str = Field(min_length=1, max_length=20_000)
