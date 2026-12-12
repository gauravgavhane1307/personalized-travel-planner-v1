"""Unsplash API image search service."""

import logging
from functools import lru_cache
from typing import Any

import httpx

from app.config import Settings, get_settings
from app.utils.errors import ConfigurationError, ExternalServiceError, RateLimitError

logger = logging.getLogger(__name__)


class ImageService:
    """Fetches destination and place imagery from the Unsplash API."""

    def __init__(self, settings: Settings) -> None:
        self.settings = settings

    @property
    def is_configured(self) -> bool:
        return bool(self.settings.unsplash_access_key.strip())

    async def search_images(
        self,
        query: str,
        per_page: int = 6,
        orientation: str = "landscape",
    ) -> list[dict[str, Any]]:
        """Search Unsplash photos for a travel query."""
        if not self.is_configured:
            raise ConfigurationError("UNSPLASH_ACCESS_KEY is not configured.")

        headers = {
            "Authorization": f"Client-ID {self.settings.unsplash_access_key}",
            "Accept-Version": "v1",
        }
        params = {
            "query": query.strip(),
            "per_page": max(1, min(per_page, 20)),
            "orientation": orientation,
        }

        try:
            async with httpx.AsyncClient(timeout=15.0) as client:
                response = await client.get(
                    f"{self.settings.unsplash_base_url.rstrip('/')}/search/photos",
                    headers=headers,
                    params=params,
                )
        except httpx.TimeoutException as exc:
            raise ExternalServiceError("Unsplash API request timed out.") from exc
        except httpx.HTTPError as exc:
            raise ExternalServiceError("Failed to connect to Unsplash API.") from exc

        if response.status_code == 429:
            raise RateLimitError("Unsplash API rate limit reached.")
        if response.status_code >= 400:
            logger.error("Unsplash API error status=%s", response.status_code)
            raise ExternalServiceError(
                f"Unsplash API returned HTTP {response.status_code}.",
                details={"status_code": response.status_code},
            )

        body = response.json()
        results = body.get("results") or []
        formatted: list[dict[str, Any]] = []
        for photo in results:
            urls = photo.get("urls") or {}
            user = photo.get("user") or {}
            links = photo.get("links") or {}
            formatted.append(
                {
                    "id": photo.get("id"),
                    "url": urls.get("regular") or urls.get("full"),
                    "thumb_url": urls.get("thumb") or urls.get("small"),
                    "alt_description": photo.get("alt_description") or photo.get("description") or query,
                    "photographer": user.get("name"),
                    "photographer_url": (user.get("links") or {}).get("html"),
                    "unsplash_url": links.get("html"),
                    "width": photo.get("width"),
                    "height": photo.get("height"),
                }
            )
        return formatted

    async def get_cover_image_url(self, destination: str) -> str | None:
        """Best-effort cover image lookup used during trip generation."""
        if not self.is_configured:
            return None
        try:
            results = await self.search_images(query=f"{destination} travel", per_page=1)
            return results[0]["url"] if results else None
        except Exception as exc:
            logger.warning("Optional cover image lookup failed for %s: %s", destination, exc)
            return None


@lru_cache(maxsize=1)
def get_image_service() -> ImageService:
    """Return cached ImageService."""
    return ImageService(settings=get_settings())
