"""Pydantic schemas for user profiles, trips, budgets, transportation, and trip sharing."""

from datetime import date
from typing import Any, Literal

from pydantic import BaseModel, Field, field_validator, model_validator

from app.schemas.itinerary import ItineraryDayCreate, ItineraryDayResponse


class UserProfileResponse(BaseModel):
    """Authenticated user profile representation."""

    id: str
    email: str | None = None
    full_name: str | None = None
    avatar_url: str | None = None
    default_currency: str = "USD"
    preferences: dict[str, Any] = Field(default_factory=dict)
    created_at: str | None = None
    updated_at: str | None = None


class UserProfileUpdate(BaseModel):
    """Editable user profile fields."""

    full_name: str | None = Field(default=None, max_length=150)
    avatar_url: str | None = Field(default=None, max_length=500)
    default_currency: str | None = Field(default=None, min_length=3, max_length=3)
    preferences: dict[str, Any] | None = None

    @field_validator("default_currency")
    @classmethod
    def uppercase_currency(cls, value: str | None) -> str | None:
        return value.strip().upper() if value else value


class TravelPreferences(BaseModel):
    """Structured travel preferences attached to a trip generation request."""

    interests: list[str] = Field(default_factory=list, max_length=15)
    pace: Literal["relaxed", "moderate", "packed"] = "moderate"
    accommodation_style: str | None = Field(default=None, max_length=80)
    dietary_restrictions: list[str] = Field(default_factory=list, max_length=10)
    mobility_needs: str | None = Field(default=None, max_length=200)
    preferred_transport: str | None = Field(default=None, max_length=80)
    notes: str | None = Field(default=None, max_length=500)

    @field_validator("interests", "dietary_restrictions")
    @classmethod
    def clean_list(cls, values: list[str]) -> list[str]:
        return [item.strip() for item in values if item and item.strip()]


class BudgetBreakdown(BaseModel):
    """Overall trip budget breakdown across major spending categories."""

    accommodation: float = Field(default=0.0, ge=0.0)
    food: float = Field(default=0.0, ge=0.0)
    transportation: float = Field(default=0.0, ge=0.0)
    activities: float = Field(default=0.0, ge=0.0)
    miscellaneous: float = Field(default=0.0, ge=0.0)
    total: float = Field(default=0.0, ge=0.0)
    currency: str = Field(default="USD", min_length=3, max_length=3)
    notes: str | None = Field(default=None, max_length=500)

    @field_validator("currency")
    @classmethod
    def uppercase_currency(cls, value: str) -> str:
        return value.strip().upper()


class TransportationInfo(BaseModel):
    """High-level destination transportation guidance."""

    arrival_options: list[str] = Field(default_factory=list)
    local_transit: list[str] = Field(default_factory=list)
    pass_recommendations: str | None = Field(default=None, max_length=400)
    estimated_daily_cost: float = Field(default=0.0, ge=0.0)
    notes: str | None = Field(default=None, max_length=500)


class TripGenerateRequest(BaseModel):
    """Request payload to generate and persist a personalized trip itinerary."""

    title: str | None = Field(default=None, max_length=200)
    destination: str = Field(..., min_length=2, max_length=150)
    country: str | None = Field(default=None, max_length=120)
    start_date: date
    end_date: date
    travellers_count: int = Field(default=1, ge=1, le=50)
    budget_total: float = Field(..., gt=0, le=1_000_000)
    currency: str = Field(default="USD", min_length=3, max_length=3)
    travel_style: str = Field(default="balanced", min_length=2, max_length=80)
    preferences: TravelPreferences = Field(default_factory=TravelPreferences)

    @field_validator("destination")
    @classmethod
    def strip_destination(cls, value: str) -> str:
        cleaned = value.strip()
        if len(cleaned) < 2:
            raise ValueError("Destination must be at least 2 characters.")
        return cleaned

    @field_validator("currency")
    @classmethod
    def uppercase_currency(cls, value: str) -> str:
        return value.strip().upper()

    @model_validator(mode="after")
    def validate_date_range(self) -> "TripGenerateRequest":
        if self.end_date < self.start_date:
            raise ValueError("end_date must be on or after start_date.")
        duration = (self.end_date - self.start_date).days + 1
        if duration > 14:
            raise ValueError("Generated trips currently support up to 14 days per itinerary.")
        return self

    @property
    def duration_days(self) -> int:
        return (self.end_date - self.start_date).days + 1


class TripUpdateRequest(BaseModel):
    """Partial update payload for an existing trip."""

    title: str | None = Field(default=None, min_length=1, max_length=200)
    destination: str | None = Field(default=None, min_length=2, max_length=150)
    country: str | None = Field(default=None, max_length=120)
    start_date: date | None = None
    end_date: date | None = None
    travellers_count: int | None = Field(default=None, ge=1, le=50)
    budget_total: float | None = Field(default=None, ge=0, le=1_000_000)
    currency: str | None = Field(default=None, min_length=3, max_length=3)
    travel_style: str | None = Field(default=None, max_length=80)
    status: Literal["draft", "planned", "active", "completed", "archived"] | None = None
    summary: str | None = Field(default=None, max_length=2000)
    cover_image_url: str | None = Field(default=None, max_length=500)
    preferences: TravelPreferences | dict[str, Any] | None = None
    budget_breakdown: BudgetBreakdown | dict[str, Any] | None = None
    transportation_info: TransportationInfo | dict[str, Any] | None = None
    itineraries: list[ItineraryDayCreate] | None = None

    @field_validator("currency")
    @classmethod
    def uppercase_currency(cls, value: str | None) -> str | None:
        return value.strip().upper() if value else value

    @model_validator(mode="after")
    def validate_dates_if_present(self) -> "TripUpdateRequest":
        if self.start_date is not None and self.end_date is not None:
            if self.end_date < self.start_date:
                raise ValueError("end_date must be on or after start_date.")
        return self


class TripResponse(BaseModel):
    """Trip metadata representation returned by list and detail endpoints."""

    id: str
    user_id: str | None = None
    title: str
    destination: str
    country: str | None = None
    start_date: date
    end_date: date
    travellers_count: int
    budget_total: float | None = None
    currency: str = "USD"
    travel_style: str | None = None
    status: str = "planned"
    summary: str | None = None
    cover_image_url: str | None = None
    preferences: dict[str, Any] = Field(default_factory=dict)
    budget_breakdown: dict[str, Any] = Field(default_factory=dict)
    transportation_info: dict[str, Any] = Field(default_factory=dict)
    created_at: str | None = None
    updated_at: str | None = None


class TripDetailResponse(TripResponse):
    """Full trip response including ordered daily itineraries."""

    itineraries: list[ItineraryDayResponse] = Field(default_factory=list)


class TripListResponse(BaseModel):
    """List wrapper for user trips."""

    items: list[TripResponse]
    total: int


class TripShareCreateRequest(BaseModel):
    """Options when creating a shareable trip token."""

    allow_copy: bool = False
    expires_in_days: int | None = Field(default=30, ge=1, le=365)


class TripShareResponse(BaseModel):
    """Metadata for a created trip share link."""

    id: str
    trip_id: str
    share_token: str
    share_url: str | None = None
    is_active: bool = True
    allow_copy: bool = False
    expires_at: str | None = None
    view_count: int = 0
    created_at: str | None = None


class SharedTripViewResponse(BaseModel):
    """Public read-only view of a shared trip resolved by share token."""

    share: dict[str, Any]
    trip: TripResponse
    itineraries: list[ItineraryDayResponse] = Field(default_factory=list)
