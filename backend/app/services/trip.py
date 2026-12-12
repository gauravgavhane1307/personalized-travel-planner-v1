"""Trip lifecycle service combining AI generation, route optimization, and Supabase storage."""

import secrets
from datetime import datetime, timedelta, timezone
from functools import lru_cache
from typing import Any

from app.auth import AuthenticatedUser, ensure_resource_owner
from app.config import Settings, get_settings
from app.schemas.itinerary import ItineraryDayResponse
from app.schemas.trip import (
    SharedTripViewResponse,
    TripDetailResponse,
    TripGenerateRequest,
    TripResponse,
    TripShareCreateRequest,
    TripShareResponse,
    TripUpdateRequest,
)
from app.services.ai import AIService, get_ai_service
from app.services.database import DatabaseService, get_database_service
from app.services.image_service import ImageService, get_image_service
from app.services.route_optimizer import RouteOptimizerService
from app.utils.errors import NotFoundError, ValidationAppError


class TripService:
    """Coordinates trip creation, retrieval, updates, deletion, and token sharing."""

    def __init__(
        self,
        db: DatabaseService,
        ai: AIService,
        route_optimizer: RouteOptimizerService,
        image_service: ImageService,
        settings: Settings,
    ) -> None:
        self.db = db
        self.ai = ai
        self.route_optimizer = route_optimizer
        self.image_service = image_service
        self.settings = settings

    async def generate_and_create_trip(
        self,
        user: AuthenticatedUser,
        request: TripGenerateRequest,
    ) -> TripDetailResponse:
        overview, raw_days = await self.ai.generate_trip_plan(request)
        optimized_days = self.route_optimizer.optimize_itinerary(raw_days)
        cover_image_url = await self.image_service.get_cover_image_url(request.destination)

        trip_payload: dict[str, Any] = {
            "user_id": user.id,
            "title": overview["title"],
            "destination": request.destination,
            "country": request.country,
            "start_date": request.start_date.isoformat(),
            "end_date": request.end_date.isoformat(),
            "travellers_count": request.travellers_count,
            "budget_total": request.budget_total,
            "currency": request.currency,
            "travel_style": request.travel_style,
            "status": "planned",
            "summary": overview["summary"],
            "cover_image_url": cover_image_url,
            "preferences": request.preferences.model_dump(mode="json"),
            "budget_breakdown": overview["budget_breakdown"],
            "transportation_info": overview["transportation_info"],
        }

        created_trip = await self.db.create_trip(user.access_token, trip_payload)
        trip_id = str(created_trip["id"])

        itinerary_rows = [
            {
                "trip_id": trip_id,
                **day.model_dump(mode="json"),
            }
            for day in optimized_days
        ]
        created_itineraries = await self.db.replace_trip_itineraries(
            user.access_token, trip_id, itinerary_rows
        )

        return TripDetailResponse(
            **created_trip,
            itineraries=[ItineraryDayResponse.from_record(row) for row in created_itineraries],
        )

    async def list_trips(self, user: AuthenticatedUser) -> list[TripResponse]:
        rows = await self.db.list_trips(user.access_token, user.id)
        return [TripResponse.model_validate(row) for row in rows]

    async def get_trip_detail(self, user: AuthenticatedUser, trip_id: str) -> TripDetailResponse:
        trip = await self.db.get_trip(user.access_token, trip_id)
        if not trip:
            raise NotFoundError("Trip not found.")
        ensure_resource_owner(str(trip["user_id"]), user)

        itineraries = await self.db.get_trip_itineraries(user.access_token, trip_id)
        return TripDetailResponse(
            **trip,
            itineraries=[ItineraryDayResponse.from_record(row) for row in itineraries],
        )

    async def update_trip(
        self,
        user: AuthenticatedUser,
        trip_id: str,
        payload: TripUpdateRequest,
    ) -> TripDetailResponse:
        existing = await self.db.get_trip(user.access_token, trip_id)
        if not existing:
            raise NotFoundError("Trip not found.")
        ensure_resource_owner(str(existing["user_id"]), user)

        raw_updates = payload.model_dump(exclude_unset=True, exclude={"itineraries"}, mode="json")

        effective_start = raw_updates.get("start_date", existing["start_date"])
        effective_end = raw_updates.get("end_date", existing["end_date"])
        if str(effective_end) < str(effective_start):
            raise ValidationAppError("end_date must be on or after start_date.")

        if raw_updates:
            updated_trip = await self.db.update_trip(
                user.access_token, trip_id, user.id, raw_updates
            )
        else:
            updated_trip = existing

        if payload.itineraries is not None:
            optimized_days = self.route_optimizer.optimize_itinerary(payload.itineraries)
            itinerary_rows = [
                {"trip_id": trip_id, **day.model_dump(mode="json")}
                for day in optimized_days
            ]
            itinerary_records = await self.db.replace_trip_itineraries(
                user.access_token, trip_id, itinerary_rows
            )
        else:
            itinerary_records = await self.db.get_trip_itineraries(user.access_token, trip_id)

        return TripDetailResponse(
            **updated_trip,
            itineraries=[ItineraryDayResponse.from_record(row) for row in itinerary_records],
        )

    async def delete_trip(self, user: AuthenticatedUser, trip_id: str) -> None:
        existing = await self.db.get_trip(user.access_token, trip_id)
        if not existing:
            raise NotFoundError("Trip not found.")
        ensure_resource_owner(str(existing["user_id"]), user)

        deleted = await self.db.delete_trip(user.access_token, trip_id, user.id)
        if not deleted:
            raise NotFoundError("Trip not found.")

    async def create_share_link(
        self,
        user: AuthenticatedUser,
        trip_id: str,
        request: TripShareCreateRequest,
    ) -> TripShareResponse:
        trip = await self.db.get_trip(user.access_token, trip_id)
        if not trip:
            raise NotFoundError("Trip not found.")
        ensure_resource_owner(str(trip["user_id"]), user)

        share_token = secrets.token_urlsafe(24)
        expires_at = None
        if request.expires_in_days is not None:
            expires_at = (
                datetime.now(timezone.utc) + timedelta(days=request.expires_in_days)
            ).isoformat()

        created = await self.db.create_trip_share(
            user.access_token,
            {
                "trip_id": trip_id,
                "created_by": user.id,
                "share_token": share_token,
                "is_active": True,
                "allow_copy": request.allow_copy,
                "expires_at": expires_at,
            },
        )
        frontend_base = self.settings.frontend_url.rstrip("/")
        return TripShareResponse(
            **created,
            share_url=f"{frontend_base}/shared/{share_token}" if frontend_base else None,
        )

    async def get_shared_trip(self, share_token: str) -> SharedTripViewResponse:
        if not share_token or len(share_token.strip()) < 10:
            raise NotFoundError("Shared trip not found.")

        result = await self.db.get_shared_trip_by_token(share_token.strip())
        if not result:
            raise NotFoundError("Shared trip link is invalid or has expired.")

        return SharedTripViewResponse.model_validate(result)


@lru_cache(maxsize=1)
def get_trip_service() -> TripService:
    """Return cached TripService."""
    return TripService(
        db=get_database_service(),
        ai=get_ai_service(),
        route_optimizer=RouteOptimizerService(),
        image_service=get_image_service(),
        settings=get_settings(),
    )
