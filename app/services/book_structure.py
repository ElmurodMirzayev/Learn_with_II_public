"""Split a textbook PDF into topics (lessons) automatically.

Pipeline:
1. Read every page: its text and lines that look like headings
   (bigger or bold font, "§", "mavzu", "Тема" ...). Pages can come from
   PyMuPDF on the server or from pdf.js in the browser (local books).
2. Remove running headers/footers that repeat on many pages.
3. Ask the AI which headings start a lesson. If the AI fails, fall back to
   heading patterns, then to the PDF's own table of contents.
4. Cut the page text into topics; content keeps "[page N]" markers so later
   AI answers can point to the exact page.
"""
import re
import statistics
from collections import Counter
from dataclasses import dataclass, field

import pymupdf

from app.ai_services.services import ask_ai_json, AIServiceError, AIResponseError
from app.services.text_match import normalize


class StructureError(Exception):
    """The book could not be split into topics."""


@dataclass
class PageText:
    number: int                      # 1-based page index in the PDF
    text: str                        # page text, lines separated by "\n"
    headings: list[str] = field(default_factory=list)


@dataclass
class OutlineEntry:
    title: str
    page: int


@dataclass
class TopicDraft:
    title: str
    start_page: int
    end_page: int
    content: str


HEADING_PATTERN = re.compile(
    r"(§|^\s*\d+\s*[-–.]?\s*(mavzu|dars|тема|урок|lesson|topic)\b|"
    r"^\s*(mavzu|тема|урок|lesson|chapter|глава|bob)\s*\d+|"
    r"^\s*[IVXLC]+\s+(bob|bo‘lim|bo'lim|глава|раздел)\b)",
    re.IGNORECASE,
)
LESSON_PATTERN = re.compile(
    r"(\d+\s*[-–]?\s*§|§\s*\d+|^\s*\d+\s*[-–.]?\s*(mavzu|dars|тема|урок|lesson)\b|"
    r"^\s*(mavzu|тема|урок|lesson)\s*\d+)",
    re.IGNORECASE,
)
TOC_LINE = re.compile(r"(\.{3,}|…{2,}|_{3,})\s*\d+\s*$|\s\d{1,3}\s*$")
MAX_DIGEST_CHARS = 60_000


# ---------------------------------------------------------------- reading

def read_pdf_pages(pdf: str | bytes) -> tuple[list[PageText], list[OutlineEntry]]:
    """Extract text and heading candidates from a PDF path or PDF bytes (blocking)."""
    doc = pymupdf.open(stream=pdf, filetype="pdf") if isinstance(pdf, bytes) else pymupdf.open(pdf)
    try:
        raw_pages: list[list[tuple[str, float, bool]]] = []
        sizes: list[float] = []
        for page in doc:
            lines: list[tuple[str, float, bool]] = []
            for block in page.get_text("dict", sort=True)["blocks"]:
                for line in block.get("lines", []):
                    spans = [s for s in line["spans"] if s["text"].strip()]
                    if not spans:
                        continue
                    text = "".join(s["text"] for s in line["spans"]).strip()
                    size = max(s["size"] for s in spans)
                    bold = any(s["flags"] & 16 for s in spans)
                    lines.append((text, size, bold))
                    sizes.extend(s["size"] for s in spans for _ in range(max(1, len(s["text"]) // 20)))
            raw_pages.append(lines)

        body_size = statistics.median(sizes) if sizes else 11.0
        pages = []
        for number, lines in enumerate(raw_pages, start=1):
            headings = [
                text for text, size, bold in lines
                if 3 <= len(text) <= 140
                and size < body_size * 3            # skip watermarks
                and (size >= body_size * 1.1 or bold or HEADING_PATTERN.search(text))
            ]
            pages.append(PageText(number, "\n".join(t for t, _, _ in lines), headings))

        outline = [
            OutlineEntry(title.strip(), page)
            for _level, title, page in doc.get_toc()
            if title.strip() and page >= 1
        ]
        return pages, outline
    finally:
        doc.close()


def remove_repeated_lines(pages: list[PageText]) -> list[PageText]:
    """Drop running headers, footers, page numbers and watermarks."""
    if not pages:
        return pages

    def key(line: str) -> str:
        return re.sub(r"\d+", "#", normalize(line))

    counts: Counter[str] = Counter()
    for page in pages:
        counts.update({key(line) for line in page.text.splitlines() if line.strip()})
    threshold = max(3, int(len(pages) * 0.2))
    repeated = {k for k, c in counts.items() if c >= threshold and len(k) < 80}

    def keep(line: str) -> bool:
        stripped = line.strip()
        if not stripped or re.fullmatch(r"[\d\s\-–.]+", stripped):
            return False
        return key(stripped) not in repeated

    cleaned = []
    for page in pages:
        lines = [line for line in page.text.splitlines() if keep(line)]
        headings = [h for h in page.headings if keep(h)]
        cleaned.append(PageText(page.number, "\n".join(lines), headings))
    return cleaned


# ---------------------------------------------------------------- detecting

def _digest(pages: list[PageText]) -> str:
    """Compact per-page list of heading candidates for the AI."""
    use_headings = sum(len(p.headings) for p in pages) >= 3
    rows = []
    for page in pages:
        if use_headings:
            lines = page.headings[:6]
        else:
            lines = [l for l in page.text.splitlines() if l.strip()][:3]
        if lines:
            rows.append(f"p{page.number}: " + " | ".join(l.strip()[:100] for l in lines))
    digest = "\n".join(rows)
    if len(digest) > MAX_DIGEST_CHARS:
        rows = [r[:160] for r in rows]
        digest = "\n".join(rows)[:MAX_DIGEST_CHARS]
    return digest


async def _detect_with_ai(pages: list[PageText]) -> list[OutlineEntry]:
    digest = _digest(pages)
    if not digest:
        return []

    prompt = f"""You split a school textbook into study topics (lessons).
Below, each row is one PDF page: "p<page>: heading candidate | heading candidate ...".
Candidates are lines in a larger or bold font; some are noise (figure captions,
running headers, questions, terms).

Return the lessons in reading order. A lesson is usually a numbered paragraph
such as "1-§. ...", "12-mavzu", "Тема 3", "Урок 5". Do not return chapters or parts
("I bob", "Глава", "Bo‘lim") as separate topics when lessons exist inside them.
Skip the title page, preface, table of contents, answers and index.
Keep each title exactly as written in the book (same language, same numbering).

Answer with JSON only:
{{"topics": [{{"title": "1-§. Title", "start_page": 5}}]}}

Pages ({len(pages)} in total):
{digest}"""

    data = await ask_ai_json([{"role": "user", "content": prompt}])
    items = data.get("topics") if isinstance(data, dict) else data
    if not isinstance(items, list):
        raise AIResponseError("No topics list in AI answer")

    result = []
    for item in items:
        if not isinstance(item, dict):
            continue
        title = str(item.get("title", "")).strip()
        try:
            page = int(item.get("start_page"))
        except (TypeError, ValueError):
            continue
        if title and 1 <= page <= len(pages):
            result.append(OutlineEntry(title, page))
    return result


def _detect_with_patterns(pages: list[PageText]) -> list[OutlineEntry]:
    found = []
    for page in pages:
        lessons = [h for h in page.headings if LESSON_PATTERN.search(h)]
        # A page listing many lessons, or lines ending in page numbers, is a table of contents.
        if len(lessons) > 4 or sum(bool(TOC_LINE.search(h)) for h in lessons) >= 2:
            continue
        found.extend(OutlineEntry(" ".join(h.split()), page.number) for h in lessons if not TOC_LINE.search(h))
    return found


LESSON_NUMBER = re.compile(
    r"(\d+)\s*[-–]?\s*§|§\s*(\d+)|(\d+)\s*[-–.]?\s*(?:mavzu|dars|тема|урок|lesson)|"
    r"(?:mavzu|тема|урок|lesson)\s*(\d+)",
    re.IGNORECASE,
)


def _lesson_number(title: str) -> str | None:
    match = LESSON_NUMBER.search(title)
    return next((g for g in match.groups() if g), None) if match else None


def _merge_missing_lessons(ai: list[OutlineEntry], patterns: list[OutlineEntry]) -> list[OutlineEntry]:
    """Add numbered lessons ("12-§") the AI skipped; the patterns rarely miss them."""
    known = {_lesson_number(e.title) for e in ai} - {None}
    if not known:
        return ai
    extra = [e for e in patterns if (n := _lesson_number(e.title)) and n not in known]
    return ai + extra


def _clean_outline(entries: list[OutlineEntry]) -> list[OutlineEntry]:
    entries = sorted(
        (OutlineEntry(" ".join(e.title.split()), e.page) for e in entries),
        key=lambda e: e.page,
    )
    result: list[OutlineEntry] = []
    seen = set()
    for entry in entries:
        key = (normalize(entry.title), entry.page)
        if key in seen:
            continue
        seen.add(key)
        result.append(entry)
    return result


async def detect_topics(
    pages: list[PageText], outline: list[OutlineEntry] | None = None
) -> tuple[list[OutlineEntry], str]:
    """Return topic starts and which method found them ("ai", "patterns", "outline")."""
    by_patterns = _detect_with_patterns(pages)
    try:
        found = _clean_outline(_merge_missing_lessons(await _detect_with_ai(pages), by_patterns))
        if len(found) >= 2:
            return found, "ai"
    except (AIServiceError, AIResponseError):
        pass

    found = _clean_outline(by_patterns)
    if len(found) >= 2:
        return found, "patterns"

    found = _clean_outline(outline or [])
    if len(found) >= 2:
        return found, "outline"

    raise StructureError(
        "Could not find topics in this book. Check that the PDF has selectable text."
    )


# ---------------------------------------------------------------- building

def _join_lines(lines: list[str]) -> str:
    """Join PDF lines into paragraphs and undo hyphenation ("bar-\nchasi")."""
    text = ""
    for raw in lines:
        line = raw.strip()
        if not line:
            continue
        if text.endswith("­"):
            text = text[:-1] + line
        elif text.endswith("-") and line[:1].islower():
            text = text[:-1] + line
        elif text:
            text += " " + line
        else:
            text = line
    return re.sub(r"\s{2,}", " ", text.replace("\u00ad", ""))


def _find_line(lines: list[str], title: str) -> int | None:
    target = normalize(title)[:40]
    if not target:
        return None
    for i, line in enumerate(lines):
        norm = normalize(line)
        if norm and (target.startswith(norm[:40]) or norm.startswith(target[:25])):
            return i
    return None


def build_topics(pages: list[PageText], starts: list[OutlineEntry]) -> list[TopicDraft]:
    by_number = {p.number: p for p in pages}
    last_page = pages[-1].number if pages else 0
    topics = []

    for index, start in enumerate(starts):
        nxt = starts[index + 1] if index + 1 < len(starts) else None
        end_page = nxt.page if nxt else last_page
        chunks = []

        for number in range(start.page, end_page + 1):
            page = by_number.get(number)
            if not page:
                continue
            lines = page.text.splitlines()
            begin, finish = 0, len(lines)
            if number == start.page:
                found = _find_line(lines, start.title)
                if found is not None:
                    begin = found + 1
                    # Skip the rest of a heading that wraps onto the next lines.
                    title_norm = normalize(start.title)
                    while begin < len(lines) and normalize(lines[begin]) and normalize(lines[begin]) in title_norm:
                        begin += 1
            if nxt and number == nxt.page:
                found = _find_line(lines, nxt.title)
                finish = found if found is not None else 0
            text = _join_lines(lines[begin:finish])
            if text:
                chunks.append((number, text))

        # The next topic may start at the very top of its page.
        if nxt and chunks and chunks[-1][0] == nxt.page and len(chunks[-1][1]) < 200 and len(chunks) > 1:
            chunks.pop()
        if nxt and (not chunks or chunks[-1][0] != nxt.page):
            end_page = max(start.page, nxt.page - 1)

        content = "\n\n".join(f"[page {n}]\n{t}" for n, t in chunks)
        topics.append(TopicDraft(start.title[:300], start.page, end_page, content or start.title))

    return topics


async def structure_pages(
    pages: list[PageText], outline: list[OutlineEntry] | None = None
) -> tuple[list[TopicDraft], str]:
    pages = [p for p in pages if p.number >= 1]
    if not pages or not any(p.text.strip() for p in pages):
        raise StructureError("The PDF has no selectable text (it may be a scan).")
    pages = remove_repeated_lines(pages)
    starts, method = await detect_topics(pages, outline)
    return build_topics(pages, starts), method
