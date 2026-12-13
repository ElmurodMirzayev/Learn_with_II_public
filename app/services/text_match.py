"""Helpers for comparing book text that went through PDF extraction."""
import re

_APOSTROPHES = str.maketrans({c: "'" for c in "‘’ʻʼ`´′"})
_NON_WORD = re.compile(r"[^\w']+", re.UNICODE)
PAGE_MARKER = re.compile(r"\[page (\d+)\]")


def normalize(text: str) -> str:
    """Lowercase, unify apostrophes (o‘ / o' / oʻ) and drop punctuation."""
    text = text.replace("­", "").translate(_APOSTROPHES).lower()
    return " ".join(_NON_WORD.sub(" ", text).split())


def strip_page_markers(content: str) -> str:
    return PAGE_MARKER.sub("", content).strip()


def locate_page(content: str, quote: str) -> int | None:
    """Return the [page N] marker that precedes the quote inside topic content."""
    if not quote or not PAGE_MARKER.search(content):
        return None

    words = normalize(quote).split()
    if not words:
        return None

    # Walk the content page by page and look for the longest run of quote words.
    best_page, best_score = None, 0
    parts = PAGE_MARKER.split(content)
    # parts = [before, page, text, page, text, ...]
    for i in range(1, len(parts) - 1, 2):
        page = int(parts[i])
        page_text = normalize(parts[i + 1])
        score = 0
        for size in (8, 5, 3):
            for start in range(0, max(1, len(words) - size + 1)):
                chunk = " ".join(words[start:start + size])
                if chunk and chunk in page_text:
                    score = size
                    break
            if score:
                break
        if score > best_score:
            best_page, best_score = page, score
    return best_page
