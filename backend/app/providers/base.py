"""Abstract AI provider interface and shared JSON validation helpers."""

import json
import re
from abc import ABC, abstractmethod
from typing import Any

from pydantic import BaseModel, Field

from app.utils.errors import AIResponseError


class ProviderResponse(BaseModel):
    """Consistent response object returned by all LLM providers."""

    text: str
    data: dict[str, Any] | None = None
    provider: str
    model: str
    finish_reason: str | None = None
    usage: dict[str, Any] = Field(default_factory=dict)


def _strip_markdown_fences(raw_text: str) -> str:
    """Remove leading/trailing markdown code fences if an LLM wraps JSON in them."""
    cleaned = raw_text.strip()
    fence_match = re.match(r"^```(?:json)?\s*\n?(.*?)\n?```$", cleaned, re.DOTALL | re.IGNORECASE)
    if fence_match:
        return fence_match.group(1).strip()
    return cleaned


def parse_and_validate_json(
    raw_text: str,
    finish_reason: str | None = None,
) -> dict[str, Any]:
    """Validate that an LLM output is complete, untruncated, valid JSON object."""
    if finish_reason and finish_reason.lower() == "length":
        raise AIResponseError(
            "AI response was truncated before completion due to output token limits.",
            details={"finish_reason": finish_reason},
        )

    if not raw_text or not raw_text.strip():
        raise AIResponseError("AI provider returned an empty response.")

    cleaned = _strip_markdown_fences(raw_text)

    # If the model included leading commentary before a JSON object, try extracting outer braces.
    if not cleaned.startswith("{"):
        start_idx = cleaned.find("{")
        end_idx = cleaned.rfind("}")
        if start_idx != -1 and end_idx > start_idx:
            cleaned = cleaned[start_idx : end_idx + 1]

    try:
        parsed = json.loads(cleaned)
    except json.JSONDecodeError as exc:
        looks_truncated = not cleaned.rstrip().endswith("}")
        reason = (
            "AI JSON response appears truncated."
            if looks_truncated
            else "AI response is not valid JSON."
        )
        raise AIResponseError(
            reason,
            details={"parse_error": str(exc), "truncated": looks_truncated},
        ) from exc

    if not isinstance(parsed, dict):
        raise AIResponseError(
            "AI JSON response must be a JSON object.",
            details={"received_type": type(parsed).__name__},
        )

    return parsed


class LLMProvider(ABC):
    """Abstract base class for pluggable LLM providers."""

    provider_name: str = "base"

    def __init__(self, model_name: str, timeout_seconds: float = 30.0) -> None:
        self.model_name = model_name
        self.timeout_seconds = timeout_seconds

    @abstractmethod
    async def generate(
        self,
        prompt: str,
        *,
        system_prompt: str | None = None,
        json_mode: bool = True,
        max_tokens: int | None = None,
        temperature: float | None = None,
    ) -> ProviderResponse:
        """Generate a text or structured JSON response asynchronously."""
