"""Pydantic schemas for AI destination recommendations and history."""

from typing import Any

from pydantic import BaseModel, Field, field_validator


class RecommendationRequest(BaseModel):
    """User preferences used to generate personalized destination recommendations."""

    travel_style: str = Field(default="cultural", min_length=2, max_length=80)
    budget_total: float = Field(..., gt=0, le=1_000_000)
    currency: str = Field(default="USD", min_length=3, max_length=3)
    duration_days: int = Field(..., ge=1, le=30)
    travellers_count: int = Field(default=1, ge=1, le=50)
    interests: list[str] = Field(default_factory=list, max_length=15)
    preferred_climate: str | None = Field(default=None, max_length=60)
    region: str | None = Field(default=None, max_length=100)
    origin_city: str | None = Field(default=None, max_length=100)
    season: str | None = Field(default=None, max_length=60)
    count: int = Field(default=4, ge=1, le=8)

    @field_validator("currency")
    @classmethod
    def uppercase_currency(cls, value: str) -> str:
        return value.strip().upper()

    @field_validator("interests")
    @classmethod
    def clean_interests(cls, values: list[str]) -> list[str]:
        return [item.strip() for item in values if item and item.strip()]


class DestinationRecommendation(BaseModel):
    """Single recommended travel destination returned by AI."""

    destination: str = Field(..., min_length=1, max_length=150)
    country: str = Field(..., min_length=1, max_length=120)
    match_score: int = Field(default=85, ge=0, le=100)
    summary: str = Field(..., min_length=1, max_length=600)
    highlights: list[str] = Field(default_factory=list)
    best_time_to_visit: str = Field(default="", max_length=120)
    estimated_budget: float = Field(default=0.0, ge=0.0)
    currency: str = Field(default="USD", min_length=3, max_length=3)
    suggested_duration_days: int = Field(default=5, ge=1, le=30)
    ideal_for: list[str] = Field(default_factory=list)
    image_url: str | None = None

    @field_validator("currency")
    @classmethod
    def uppercase_currency(cls, value: str) -> str:
        return value.strip().upper()


class RecommendationResponse(BaseModel):
    """Response payload containing generated destination recommendations."""

    recommendations: list[DestinationRecommendation]
    provider: str
    model: str
    history_id: str | None = None


class RecommendationHistoryItem(BaseModel):
    """Stored recommendation history record."""

    id: str
    user_id: str
    preferences: dict[str, Any] = Field(default_factory=dict)
    recommendations: list[dict[str, Any]] = Field(default_factory=list)
    provider: str | None = None
    model: str | None = None
    created_at: str | None = None
