"""Pydantic schemas for daily itineraries, activities, budgets, and route summaries."""

from datetime import date as dt_date
from typing import Any

from pydantic import BaseModel, Field, field_validator


class ActivityItem(BaseModel):
    """Single scheduled activity within morning, afternoon, or evening blocks."""

    name: str = Field(..., min_length=1, max_length=200)
    description: str = Field(default="", max_length=1000)
    category: str = Field(default="sightseeing", max_length=80)
    area: str = Field(default="City Center", max_length=120)
    address: str | None = Field(default=None, max_length=300)
    start_time: str | None = Field(default=None, max_length=20)
    duration_minutes: int = Field(default=90, ge=10, le=720)
    estimated_cost: float = Field(default=0.0, ge=0.0)
    latitude: float | None = Field(default=None, ge=-90.0, le=90.0)
    longitude: float | None = Field(default=None, ge=-180.0, le=180.0)
    travel_time_from_prev_minutes: int = Field(default=0, ge=0, le=360)
    notes: str | None = Field(default=None, max_length=500)


class DailyBudget(BaseModel):
    """Estimated cost breakdown for a single itinerary day."""

    accommodation: float = Field(default=0.0, ge=0.0)
    food: float = Field(default=0.0, ge=0.0)
    transportation: float = Field(default=0.0, ge=0.0)
    activities: float = Field(default=0.0, ge=0.0)
    miscellaneous: float = Field(default=0.0, ge=0.0)
    total: float = Field(default=0.0, ge=0.0)
    currency: str = Field(default="USD", min_length=3, max_length=3)

    @field_validator("currency")
    @classmethod
    def uppercase_currency(cls, value: str) -> str:
        return value.strip().upper()


class RouteSummary(BaseModel):
    """Heuristic route optimization summary for a day (not live GPS/traffic routing)."""

    areas_visited: list[str] = Field(default_factory=list)
    estimated_total_travel_minutes: int = Field(default=0, ge=0)
    estimated_activity_minutes: int = Field(default=0, ge=0)
    is_live_routing: bool = False
    optimization_notes: str = Field(
        default="Activities grouped heuristically by geographical area to minimize backtracking."
    )


class ItineraryDayCreate(BaseModel):
    """Day-level itinerary payload produced by AI/services and persisted to Supabase."""

    day_number: int = Field(..., ge=1, le=30)
    date: dt_date | None = None
    theme: str = Field(default="", max_length=200)
    area_focus: str = Field(default="", max_length=200)
    morning_activities: list[ActivityItem] = Field(default_factory=list)
    afternoon_activities: list[ActivityItem] = Field(default_factory=list)
    evening_activities: list[ActivityItem] = Field(default_factory=list)
    daily_budget: DailyBudget = Field(default_factory=DailyBudget)
    transportation_notes: str | None = Field(default=None, max_length=600)
    route_summary: RouteSummary = Field(default_factory=RouteSummary)
    notes: str | None = Field(default=None, max_length=1000)


class ItineraryDayResponse(ItineraryDayCreate):
    """Stored daily itinerary record returned by the API."""

    id: str | None = None
    trip_id: str | None = None
    created_at: str | None = None
    updated_at: str | None = None

    @classmethod
    def from_record(cls, record: dict[str, Any]) -> "ItineraryDayResponse":
        """Normalize a database row dict into an ItineraryDayResponse."""
        return cls.model_validate(record)
