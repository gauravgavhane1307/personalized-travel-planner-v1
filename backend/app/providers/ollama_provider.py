"""Ollama local LLM provider implementation."""

import logging
from typing import Any

import httpx

from app.providers.base import LLMProvider, ProviderResponse, parse_and_validate_json
from app.utils.errors import AIResponseError, ExternalServiceError, RateLimitError

logger = logging.getLogger(__name__)


class OllamaProvider(LLMProvider):
    """Optional Ollama local inference provider loaded only when selected."""

    provider_name = "ollama"

    def __init__(
        self,
        base_url: str = "http://localhost:11434",
        model_name: str = "llama3.1",
        default_max_tokens: int = 900,
        default_temperature: float = 0.4,
        timeout_seconds: float = 60.0,
    ) -> None:
        super().__init__(model_name=model_name, timeout_seconds=timeout_seconds)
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
        effective_max_tokens = max_tokens if max_tokens is not None else self.default_max_tokens
        effective_temperature = (
            temperature if temperature is not None else self.default_temperature
        )

        messages: list[dict[str, str]] = []
        if system_prompt:
            messages.append({"role": "system", "content": system_prompt})
        messages.append({"role": "user", "content": prompt})

        payload: dict[str, Any] = {
            "model": self.model_name,
            "messages": messages,
            "stream": False,
            "options": {
                "num_predict": effective_max_tokens,
                "temperature": effective_temperature,
            },
        }
        if json_mode:
            payload["format"] = "json"

        try:
            async with httpx.AsyncClient(timeout=self.timeout_seconds) as client:
                response = await client.post(
                    f"{self.base_url}/api/chat",
                    json=payload,
                )
        except httpx.TimeoutException as exc:
            raise ExternalServiceError("Ollama request timed out.") from exc
        except httpx.HTTPError as exc:
            raise ExternalServiceError("Failed to connect to Ollama service.") from exc

        if response.status_code == 429:
            raise RateLimitError(
                "Ollama returned rate limit error.",
                details={"provider": self.provider_name},
            )

        if response.status_code >= 400:
            logger.error("Ollama API error status=%s", response.status_code)
            raise ExternalServiceError(
                f"Ollama returned HTTP {response.status_code}.",
                details={"provider": self.provider_name, "status_code": response.status_code},
            )

        try:
            body = response.json()
        except ValueError as exc:
            raise AIResponseError("Ollama returned non-JSON HTTP payload.") from exc

        content = str((body.get("message") or {}).get("content") or "")
        done_reason = body.get("done_reason")

        parsed_data = (
            parse_and_validate_json(content, finish_reason=done_reason) if json_mode else None
        )
        if not json_mode and not content.strip():
            raise AIResponseError("Ollama returned an empty response.")

        return ProviderResponse(
            text=content,
            data=parsed_data,
            provider=self.provider_name,
            model=body.get("model") or self.model_name,
            finish_reason=done_reason,
            usage={
                "prompt_tokens": body.get("prompt_eval_count", 0),
                "completion_tokens": body.get("eval_count", 0),
            },
        )
