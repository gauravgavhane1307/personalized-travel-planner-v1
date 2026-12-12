"""Pydantic schemas for user-saved places."""

from typing import Any

from pydantic import BaseModel, Field


class SavedPlaceCreateRequest(BaseModel):
    """Payload to bookmark a place for future or current trips."""

    name: str = Field(..., min_length=1, max_length=200)
    destination: str = Field(..., min_length=1, max_length=150)
    trip_id: str | None = None
    category: str | None = Field(default=None, max_length=80)
    area: str | None = Field(default=None, max_length=120)
    address: str | None = Field(default=None, max_length=300)
    description: str | None = Field(default=None, max_length=1000)
    image_url: str | None = Field(default=None, max_length=500)
    latitude: float | None = Field(default=None, ge=-90.0, le=90.0)
    longitude: float | None = Field(default=None, ge=-180.0, le=180.0)
    notes: str | None = Field(default=None, max_length=1000)
    metadata: dict[str, Any] = Field(default_factory=dict)


class SavedPlaceResponse(BaseModel):
    """Saved place record returned to the client."""

    id: str
    user_id: str
    trip_id: str | None = None
    name: str
    destination: str
    category: str | None = None
    area: str | None = None
    address: str | None = None
    description: str | None = None
    image_url: str | None = None
    latitude: float | None = None
    longitude: float | None = None
    notes: str | None = None
    metadata: dict[str, Any] = Field(default_factory=dict)
    created_at: str | None = None
    updated_at: str | None = None


class SavedPlaceListResponse(BaseModel):
    """List wrapper for saved places."""

    items: list[SavedPlaceResponse]
    total: int
