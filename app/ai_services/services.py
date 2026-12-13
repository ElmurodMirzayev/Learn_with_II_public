"""Thin async client for OpenRouter chat completions."""
import json
import re

import httpx

from app.config import settings

OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions"


class AIServiceError(Exception):
    """The AI provider could not be reached or answered with an error."""


class AIResponseError(Exception):
    """The AI answered, but not in the format we asked for."""


async def ask_ai(
    messages: list[dict[str, str]],
    *,
    json_mode: bool = False,
    reasoning: bool = False,
) -> str:
    """Send messages to the model and return the text of its answer."""
    if not settings.openrouter_api_key:
        raise AIServiceError("OPENROUTER_API_KEY is not set")

    payload = {
        "model": settings.ai_model,
        "messages": messages,
        "reasoning": {"enabled": reasoning},
    }
    if json_mode:
        payload["response_format"] = {"type": "json_object"}

    try:
        async with httpx.AsyncClient(timeout=settings.ai_timeout_seconds) as client:
            response = await client.post(
                OPENROUTER_URL,
                headers={"Authorization": f"Bearer {settings.openrouter_api_key}"},
                json=payload,
            )
    except httpx.HTTPError as exc:
        raise AIServiceError(str(exc)) from exc

    if response.status_code >= 400:
        raise AIServiceError(f"AI provider returned HTTP {response.status_code}")

    try:
        content = response.json()["choices"][0]["message"]["content"]
    except (KeyError, IndexError, TypeError, ValueError) as exc:
        raise AIResponseError("Unexpected AI response shape") from exc

    if not isinstance(content, str) or not content.strip():
        raise AIResponseError("AI returned an empty answer")
    return content


async def ask_ai_json(messages: list[dict[str, str]]) -> dict | list:
    """Ask for JSON and parse it, tolerating ```json fences around the answer."""
    text = await ask_ai(messages, json_mode=True)
    return parse_json_answer(text)


def parse_json_answer(text: str) -> dict | list:
    cleaned = text.strip()
    fence = re.search(r"```(?:json)?\s*(.*?)```", cleaned, re.DOTALL)
    if fence:
        cleaned = fence.group(1).strip()
    try:
        return json.loads(cleaned)
    except json.JSONDecodeError:
        # Some models wrap JSON in prose: take the outermost object/array.
        match = re.search(r"(\{.*\}|\[.*\])", cleaned, re.DOTALL)
        if match:
            try:
                return json.loads(match.group(1))
            except json.JSONDecodeError:
                pass
    raise AIResponseError("AI answer is not valid JSON")
