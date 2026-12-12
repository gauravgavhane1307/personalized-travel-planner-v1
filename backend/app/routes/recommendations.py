"""Destination recommendation endpoints."""

from fastapi import APIRouter, Depends

from app.auth import AuthenticatedUser, get_current_user
from app.schemas.recommendation import (
    RecommendationHistoryItem,
    RecommendationRequest,
    RecommendationResponse,
)
from app.services.ai import AIService, get_ai_service
from app.services.history import HistoryService, get_history_service
from app.services.image_service import ImageService, get_image_service

router = APIRouter(prefix="/recommendations", tags=["Recommendations"])


@router.post(
    "/generate",
    response_model=RecommendationResponse,
    summary="Generate personalized destination recommendations",
)
async def generate_recommendations(
    payload: RecommendationRequest,
    current_user: AuthenticatedUser = Depends(get_current_user),
    ai_service: AIService = Depends(get_ai_service),
    history_service: HistoryService = Depends(get_history_service),
    image_service: ImageService = Depends(get_image_service),
) -> RecommendationResponse:
    """Generate AI destination recommendations and persist history for the user."""
    recommendations = await ai_service.generate_recommendations(payload)

    if image_service.is_configured:
        for item in recommendations:
            if not item.image_url:
                item.image_url = await image_service.get_cover_image_url(
                    f"{item.destination} {item.country}"
                )

    history_record = await history_service.record_recommendations(
        access_token=current_user.access_token,
        user_id=current_user.id,
        preferences=payload,
        recommendations=recommendations,
        provider=ai_service.provider_name,
        model=ai_service.model_name,
    )

    return RecommendationResponse(
        recommendations=recommendations,
        provider=ai_service.provider_name,
        model=ai_service.model_name,
        history_id=str(history_record["id"]) if history_record.get("id") else None,
    )


@router.get(
    "/history",
    response_model=list[RecommendationHistoryItem],
    summary="List recent recommendation history for the authenticated user",
)
async def list_recommendation_history(
    current_user: AuthenticatedUser = Depends(get_current_user),
    history_service: HistoryService = Depends(get_history_service),
) -> list[RecommendationHistoryItem]:
    rows = await history_service.get_user_history(current_user.access_token, current_user.id)
    return [RecommendationHistoryItem.model_validate(row) for row in rows]
