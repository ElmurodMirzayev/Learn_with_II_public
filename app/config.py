import os
from dataclasses import dataclass

from dotenv import load_dotenv

load_dotenv()


@dataclass(frozen=True)
class Settings:
    openrouter_api_key: str = os.getenv("OPENROUTER_API_KEY", "")
    ai_model: str = os.getenv("AI_MODEL", "nvidia/nemotron-3.5-super-vl:free")
    ai_timeout_seconds: float = float(os.getenv("AI_TIMEOUT_SECONDS", "120"))


settings = Settings()
