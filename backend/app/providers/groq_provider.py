"""Groq LLM provider implementation using OpenAI-compatible Chat Completions API."""

import logging
from typing import Any

import httpx

from app.providers.base import LLMProvider, ProviderResponse, parse_and_validate_json
from app.utils.errors import (
    AIResponseError,
    ConfigurationError,
    ExternalServiceError,
    RateLimitError,
)

logger = logging.getLogger(__name__)


class GroqProvider(LLMProvider):
    """Default Groq provider tuned for strict token budgets and JSON validation."""

    provider_name = "groq"

    def __init__(
        self,
        api_key: str,
        model_name: str = "llama-3.1-8b-instant",
        base_url: str = "https://api.groq.com/openai/v1",
        default_max_tokens: int = 900,
        default_temperature: float = 0.4,
        timeout_seconds: float = 30.0,
    ) -> None:
        super().__init__(model_name=model_name, timeout_seconds=timeout_seconds)
        self.api_key = api_key
        self.base_url = base_url.rstrip("/")
        # Keep Groq output tokens strictly below 1000 by default.
        self.default_max_tokens = min(default_max_tokens, 950)
        self.default_temperature = default_temperature

    async def generate(
        self,
        prompt: str,
        *,
        system_prompt: str | None = None,
        json_mode: bool = True,
        max_tokens: int | None = None,
        temperature: float | None = None,
    ) -> ProviderResponse:
        if not self.api_key:
            raise ConfigurationError("GROQ_API_KEY is not configured.")

        effective_max_tokens = max_tokens if max_tokens is not None else self.default_max_tokens
        effective_temperature = (
            temperature if temperature is not None else self.default_temperature
        )

        # Groq requires the word "JSON" in prompt/messages when response_format=json_object is set.
        effective_system = system_prompt or "You are a concise travel planning assistant."
        if json_mode and "json" not in f"{effective_system} {prompt}".lower():
            effective_system = f"{effective_system} Respond strictly in valid JSON."

        messages: list[dict[str, str]] = [
            {"role": "system", "content": effective_system},
            {"role": "user", "content": prompt},
        ]

        payload: dict[str, Any] = {
            "model": self.model_name,
            "messages": messages,
            "max_tokens": effective_max_tokens,
            "temperature": effective_temperature,
        }
        if json_mode:
            payload["response_format"] = {"type": "json_object"}

        headers = {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json",
        }

        try:
            async with httpx.AsyncClient(timeout=self.timeout_seconds) as client:
                response = await client.post(
                    f"{self.base_url}/chat/completions",
                    headers=headers,
                    json=payload,
                )
        except httpx.TimeoutException as exc:
            raise ExternalServiceError("Groq API request timed out.") from exc
        except httpx.HTTPError as exc:
            raise ExternalServiceError("Failed to connect to Groq API.") from exc

        if response.status_code == 429:
            # Never endlessly retry 429 TPM/RPM limits.
            retry_after = response.headers.get("retry-after")
            logger.warning("Groq API rate limit hit (429). retry-after=%s", retry_after)
            raise RateLimitError(
                "Groq AI rate limit reached. Please wait briefly and try again.",
                details={"provider": self.provider_name, "retry_after": retry_after},
            )

        if response.status_code >= 400:
            logger.error("Groq API error status=%s", response.status_code)
            raise ExternalServiceError(
                f"Groq API returned HTTP {response.status_code}.",
                details={"provider": self.provider_name, "status_code": response.status_code},
            )

        try:
            body = response.json()
        except ValueError as exc:
            raise AIResponseError("Groq API returned non-JSON HTTP payload.") from exc

        choices = body.get("choices") or []
        if not choices:
            raise AIResponseError("Groq API returned no completion choices.")

        first_choice = choices[0]
        finish_reason = first_choice.get("finish_reason")
        content = (first_choice.get("message") or {}).get("content") or ""
        usage = body.get("usage") or {}

        parsed_data = parse_and_validate_json(content, finish_reason=finish_reason) if json_mode else None
        if not json_mode and finish_reason == "length":
            raise AIResponseError(
                "Groq response was truncated due to output token limits.",
                details={"finish_reason": finish_reason},
            )

        return ProviderResponse(
            text=content,
            data=parsed_data,
            provider=self.provider_name,
            model=body.get("model") or self.model_name,
            finish_reason=finish_reason,
            usage=usage,
        )
