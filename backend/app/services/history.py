"""Service for persisting and retrieving user recommendation history."""

from functools import lru_cache
from typing import Any

from app.schemas.recommendation import DestinationRecommendation, RecommendationRequest
from app.services.database import DatabaseService, get_database_service


class HistoryService:
    """Manages recommendation_history records scoped to the authenticated user."""

    def __init__(self, db: DatabaseService) -> None:
        self.db = db

    async def record_recommendations(
        self,
        access_token: str,
        user_id: str,
        preferences: RecommendationRequest,
        recommendations: list[DestinationRecommendation],
        provider: str,
        model: str,
    ) -> dict[str, Any]:
        payload = {
            "user_id": user_id,
            "preferences": preferences.model_dump(mode="json"),
            "recommendations": [item.model_dump(mode="json") for item in recommendations],
            "provider": provider,
            "model": model,
        }
        return await self.db.save_recommendation_history(access_token, payload)

    async def get_user_history(
        self, access_token: str, user_id: str, limit: int = 20
    ) -> list[dict[str, Any]]:
        return await self.db.list_recommendation_history(access_token, user_id, limit=limit)


@lru_cache(maxsize=1)
def get_history_service() -> HistoryService:
    """Return cached HistoryService."""
    return HistoryService(db=get_database_service())
