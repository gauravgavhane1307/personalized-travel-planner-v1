"""Tests for AI provider selection, Groq token safeguards, JSON validation, and 429 handling."""

import sys
from unittest.mock import AsyncMock, MagicMock, patch

import pytest

from app.config import Settings
from app.providers import create_ai_provider
from app.providers.base import parse_and_validate_json
from app.providers.groq_provider import GroqProvider
from app.utils.errors import AIResponseError, ConfigurationError, RateLimitError


def test_provider_selection_defaults_to_groq_without_loading_others() -> None:
    # Remove optional provider modules if previously imported to test lazy loading.
    sys.modules.pop("app.providers.huggingface_provider", None)
    sys.modules.pop("app.providers.ollama_provider", None)

    settings = Settings(ai_provider="groq", groq_api_key="test-key")
    provider = create_ai_provider(settings)

    assert provider.provider_name == "groq"
    assert isinstance(provider, GroqProvider)
    assert provider.default_max_tokens < 1000
    assert "app.providers.huggingface_provider" not in sys.modules
    assert "app.providers.ollama_provider" not in sys.modules


def test_provider_selection_supports_huggingface_and_ollama() -> None:
    hf_provider = create_ai_provider(
        Settings(ai_provider="huggingface", huggingface_api_key="hf-key")
    )
    ollama_provider = create_ai_provider(Settings(ai_provider="ollama"))

    assert hf_provider.provider_name == "huggingface"
    assert ollama_provider.provider_name == "ollama"


def test_parse_and_validate_json_detects_truncation_and_invalid_json() -> None:
    with pytest.raises(AIResponseError, match="truncated"):
        parse_and_validate_json('{"ok": true}', finish_reason="length")

    with pytest.raises(AIResponseError, match="truncated"):
        parse_and_validate_json('{"title": "Incomplete', finish_reason="stop")

    with pytest.raises(AIResponseError, match="empty"):
        parse_and_validate_json("   ", finish_reason="stop")

    parsed = parse_and_validate_json('```json\n{"destination": "Kyoto"}\n```', finish_reason="stop")
    assert parsed == {"destination": "Kyoto"}


@pytest.mark.asyncio
async def test_groq_provider_missing_key_raises_configuration_error() -> None:
    provider = GroqProvider(api_key="")
    with pytest.raises(ConfigurationError):
        await provider.generate("Return JSON")


@pytest.mark.asyncio
async def test_groq_provider_handles_429_without_retrying() -> None:
    provider = GroqProvider(api_key="fake-key", default_max_tokens=900)

    mock_response = MagicMock()
    mock_response.status_code = 429
    mock_response.headers = {"retry-after": "12"}

    mock_client = AsyncMock()
    mock_client.__aenter__.return_value.post = AsyncMock(return_value=mock_response)

    with patch("app.providers.groq_provider.httpx.AsyncClient", return_value=mock_client):
        with pytest.raises(RateLimitError) as exc_info:
            await provider.generate("Plan a 2-day trip")

    assert exc_info.value.status_code == 429
    # Verify exactly 1 attempt (no retry loop on 429)
    mock_client.__aenter__.return_value.post.assert_awaited_once()


@pytest.mark.asyncio
async def test_groq_provider_ensures_json_keyword_and_parses_response() -> None:
    provider = GroqProvider(api_key="fake-key", default_max_tokens=1200)
    assert provider.default_max_tokens == 950

    mock_response = MagicMock()
    mock_response.status_code = 200
    mock_response.json.return_value = {
        "model": "llama-3.1-8b-instant",
        "choices": [
            {
                "finish_reason": "stop",
                "message": {"content": '{"summary": "Great trip"}'},
            }
        ],
        "usage": {"completion_tokens": 12},
    }

    post_mock = AsyncMock(return_value=mock_response)
    mock_client = AsyncMock()
    mock_client.__aenter__.return_value.post = post_mock

    with patch("app.providers.groq_provider.httpx.AsyncClient", return_value=mock_client):
        result = await provider.generate("Plan a trip to Rome", json_mode=True)

    sent_payload = post_mock.call_args.kwargs["json"]
    assert sent_payload["max_tokens"] == 950
    assert sent_payload["response_format"] == {"type": "json_object"}
    assert "json" in sent_payload["messages"][0]["content"].lower()
    assert result.data == {"summary": "Great trip"}
