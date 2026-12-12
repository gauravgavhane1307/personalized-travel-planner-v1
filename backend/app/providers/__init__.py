"""AI provider factory with lazy loading per configured AI_PROVIDER."""

from app.config import Settings, get_settings
from app.providers.base import LLMProvider
from app.utils.errors import ConfigurationError


def create_ai_provider(settings: Settings | None = None) -> LLMProvider:
    """Instantiate only the configured AI provider without loading unused providers."""
    cfg = settings or get_settings()
    provider_key = cfg.ai_provider.lower().strip()

    if provider_key == "gemini":
        from app.providers.gemini_provider import GeminiProvider

        return GeminiProvider(
            api_key=cfg.gemini_api_key,
            model_name=cfg.gemini_model,
            base_url=cfg.gemini_base_url,
            default_max_tokens=cfg.ai_max_output_tokens,
            default_temperature=cfg.ai_temperature,
            timeout_seconds=cfg.ai_timeout_seconds,
        )
    if provider_key == "groq":
        from app.providers.groq_provider import GroqProvider

        return GroqProvider(
            api_key=cfg.groq_api_key,
            model_name=cfg.groq_model,
            base_url=cfg.groq_base_url,
            default_max_tokens=cfg.groq_effective_max_tokens,
            default_temperature=cfg.ai_temperature,
            timeout_seconds=cfg.ai_timeout_seconds,
        )

    if provider_key == "huggingface":
        from app.providers.huggingface_provider import HuggingFaceProvider

        return HuggingFaceProvider(
            api_key=cfg.huggingface_api_key,
            model_name=cfg.huggingface_model,
            base_url=cfg.huggingface_base_url,
            default_max_tokens=cfg.ai_max_output_tokens,
            default_temperature=cfg.ai_temperature,
            timeout_seconds=cfg.ai_timeout_seconds,
        )

    if provider_key == "ollama":
        from app.providers.ollama_provider import OllamaProvider

        return OllamaProvider(
            base_url=cfg.ollama_base_url,
            model_name=cfg.ollama_model,
            default_max_tokens=cfg.ai_max_output_tokens,
            default_temperature=cfg.ai_temperature,
            timeout_seconds=cfg.ai_timeout_seconds,
        )

    raise ConfigurationError(f"Unsupported AI_PROVIDER configured: '{cfg.ai_provider}'.")


__all__ = ["LLMProvider", "create_ai_provider"]
