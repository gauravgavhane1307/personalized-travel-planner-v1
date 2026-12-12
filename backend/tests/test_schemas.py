"""Tests for Pydantic request/response schema validation."""

from datetime import date

import pytest
from pydantic import ValidationError

from app.schemas.recommendation import RecommendationRequest
from app.schemas.saved_place import SavedPlaceCreateRequest
from app.schemas.trip import TripGenerateRequest, TripUpdateRequest


def test_trip_generate_request_valid() -> None:
    req = TripGenerateRequest(
        destination="  Kyoto ",
        country="Japan",
        start_date=date(2026, 10, 1),
        end_date=date(2026, 10, 4),
        travellers_count=2,
        budget_total=2400.0,
        currency="usd",
        travel_style="cultural",
    )
    assert req.destination == "Kyoto"
    assert req.currency == "USD"
    assert req.duration_days == 4


def test_trip_generate_request_rejects_end_before_start() -> None:
    with pytest.raises(ValidationError):
        TripGenerateRequest(
            destination="Kyoto",
            start_date=date(2026, 10, 5),
            end_date=date(2026, 10, 2),
            budget_total=1500.0,
        )


def test_trip_generate_request_rejects_zero_budget_or_travellers() -> None:
    with pytest.raises(ValidationError):
        TripGenerateRequest(
            destination="Lisbon",
            start_date=date(2026, 10, 1),
            end_date=date(2026, 10, 3),
            travellers_count=0,
            budget_total=500.0,
        )

    with pytest.raises(ValidationError):
        TripGenerateRequest(
            destination="Lisbon",
            start_date=date(2026, 10, 1),
            end_date=date(2026, 10, 3),
            travellers_count=2,
            budget_total=0,
        )


def test_trip_update_request_validates_dates_when_both_present() -> None:
    with pytest.raises(ValidationError):
        TripUpdateRequest(
            start_date=date(2026, 11, 10),
            end_date=date(2026, 11, 8),
        )


def test_recommendation_request_normalizes_currency_and_interests() -> None:
    req = RecommendationRequest(
        budget_total=1800,
        currency="eur",
        duration_days=5,
        travellers_count=2,
        interests=[" food ", "", "museums"],
    )
    assert req.currency == "EUR"
    assert req.interests == ["food", "museums"]


def test_saved_place_validates_coordinates() -> None:
    with pytest.raises(ValidationError):
        SavedPlaceCreateRequest(
            name="Eiffel Tower",
            destination="Paris",
            latitude=95.0,
        )
