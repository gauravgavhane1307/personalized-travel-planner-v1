"""Hugging Face Inference API provider implementation."""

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


class HuggingFaceProvider(LLMProvider):
    """Optional Hugging Face Inference API provider loaded only when selected."""

    provider_name = "huggingface"

    def __init__(
        self,
        api_key: str,
        model_name: str = "mistralai/Mistral-7B-Instruct-v0.3",
        base_url: str = "https://api-inference.huggingface.co/models",
        default_max_tokens: int = 900,
        default_temperature: float = 0.4,
        timeout_seconds: float = 45.0,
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
            raise ConfigurationError("HUGGINGFACE_API_KEY is not configured.")

        effective_max_tokens = max_tokens if max_tokens is not None else self.default_max_tokens
        effective_temperature = (
            temperature if temperature is not None else self.default_temperature
        )

        combined_prompt = f"{system_prompt}\n\n{prompt}" if system_prompt else prompt
        if json_mode and "json" not in combined_prompt.lower():
            combined_prompt = f"Respond strictly with valid JSON.\n\n{combined_prompt}"

        payload: dict[str, Any] = {
            "inputs": combined_prompt,
            "parameters": {
                "max_new_tokens": effective_max_tokens,
                "temperature": max(effective_temperature, 0.01),
                "return_full_text": False,
            },
        }
        headers = {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json",
        }

        try:
            async with httpx.AsyncClient(timeout=self.timeout_seconds) as client:
                response = await client.post(
                    f"{self.base_url}/{self.model_name}",
                    headers=headers,
                    json=payload,
                )
        except httpx.TimeoutException as exc:
            raise ExternalServiceError("Hugging Face API request timed out.") from exc
        except httpx.HTTPError as exc:
            raise ExternalServiceError("Failed to connect to Hugging Face API.") from exc

        if response.status_code == 429:
            raise RateLimitError(
                "Hugging Face API rate limit exceeded. Please try again shortly.",
                details={"provider": self.provider_name},
            )

        if response.status_code >= 400:
            logger.error("Hugging Face API error status=%s", response.status_code)
            raise ExternalServiceError(
                f"Hugging Face API returned HTTP {response.status_code}.",
                details={"provider": self.provider_name, "status_code": response.status_code},
            )

        try:
            body = response.json()
        except ValueError as exc:
            raise AIResponseError("Hugging Face API returned non-JSON HTTP payload.") from exc

        generated_text = ""
        if isinstance(body, list) and body:
            generated_text = str(body[0].get("generated_text") or "")
        elif isinstance(body, dict):
            generated_text = str(body.get("generated_text") or "")

        parsed_data = parse_and_validate_json(generated_text) if json_mode else None
        if not json_mode and not generated_text.strip():
            raise AIResponseError("Hugging Face provider returned an empty response.")

        return ProviderResponse(
            text=generated_text,
            data=parsed_data,
            provider=self.provider_name,
            model=self.model_name,
        )
