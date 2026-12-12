"""Google Gemini API provider implementation."""

import logging
from typing import Any

import httpx

from app.providers.base import (
    LLMProvider,
    ProviderResponse,
    parse_and_validate_json,
)
from app.utils.errors import (
    AIResponseError,
    ConfigurationError,
    ExternalServiceError,
    RateLimitError,
)

logger = logging.getLogger(__name__)


class GeminiProvider(LLMProvider):
    """Gemini provider using Google's generateContent REST API."""

    provider_name = "gemini"

    def __init__(
        self,
        api_key: str,
        model_name: str = "gemini-3.1-flash-lite",
        base_url: str = "https://generativelanguage.googleapis.com/v1beta",
        default_max_tokens: int = 4096,
        default_temperature: float = 0.4,
        timeout_seconds: float = 60.0,
    ) -> None:
        super().__init__(model_name=model_name, timeout_seconds=timeout_seconds)
        self.api_key = api_key
        self.base_url = base_url.rstrip("/")
        self.default_max_tokens = default_max_tokens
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
            raise ConfigurationError("GEMINI_API_KEY is not configured.")

        generation_config: dict[str, Any] = {
            "maxOutputTokens": max_tokens or self.default_max_tokens,
            "temperature": (
                temperature if temperature is not None
                else self.default_temperature
            ),
        }

        if json_mode:
            generation_config["responseMimeType"] = "application/json"

        payload: dict[str, Any] = {
            "contents": [
                {
                    "role": "user",
                    "parts": [{"text": prompt}],
                }
            ],
            "generationConfig": generation_config,
        }

        if system_prompt:
            payload["systemInstruction"] = {
                "parts": [{"text": system_prompt}]
            }

        headers = {
            "x-goog-api-key": self.api_key,
            "Content-Type": "application/json",
        }

        endpoint = (
            f"{self.base_url}/models/"
            f"{self.model_name}:generateContent"
        )

        try:
            async with httpx.AsyncClient(
                timeout=self.timeout_seconds
            ) as client:
                response = await client.post(
                    endpoint,
                    headers=headers,
                    json=payload,
                )

        except httpx.TimeoutException as exc:
            raise ExternalServiceError(
                "Gemini API request timed out."
            ) from exc

        except httpx.HTTPError as exc:
            raise ExternalServiceError(
                "Failed to connect to Gemini API."
            ) from exc

        if response.status_code == 429:
            retry_after = response.headers.get("retry-after")
            raise RateLimitError(
                "Gemini free-tier rate limit reached. Please try again later.",
                details={
                    "provider": self.provider_name,
                    "retry_after": retry_after,
                },
            )

        if response.status_code >= 400:
            logger.error(
                "Gemini API error status=%s",
                response.status_code,
            )
            raise ExternalServiceError(
                f"Gemini API returned HTTP {response.status_code}. "
                "Check the model name, API key and API availability.",
                details={
                    "provider": self.provider_name,
                    "status_code": response.status_code,
                },
            )

        try:
            body = response.json()
        except ValueError as exc:
            raise AIResponseError(
                "Gemini API returned a non-JSON response."
            ) from exc

        candidates = body.get("candidates") or []

        if not candidates:
            raise AIResponseError(
                "Gemini API returned no completion candidates."
            )

        candidate = candidates[0]
        finish_reason = candidate.get("finishReason")

        parts = (
            (candidate.get("content") or {}).get("parts") or []
        )

        content = "".join(
            part.get("text", "")
            for part in parts
            if isinstance(part, dict)
        )

        if not content.strip():
            raise AIResponseError(
                "Gemini returned an empty response."
            )

        if finish_reason == "MAX_TOKENS":
            raise AIResponseError(
                "Gemini response was truncated due to output token limits.",
                details={"finish_reason": finish_reason},
            )

        parsed_data = (
            parse_and_validate_json(content)
            if json_mode
            else None
        )

        return ProviderResponse(
            text=content,
            data=parsed_data,
            provider=self.provider_name,
            model=self.model_name,
            finish_reason=finish_reason,
            usage=body.get("usageMetadata") or {},
        )