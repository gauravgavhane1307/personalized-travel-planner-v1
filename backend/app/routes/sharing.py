"""Trip sharing endpoints."""

from fastapi import APIRouter, Body, Depends, status

from app.auth import AuthenticatedUser, get_current_user
from app.schemas.trip import (
    SharedTripViewResponse,
    TripShareCreateRequest,
    TripShareResponse,
)
from app.services.trip import TripService, get_trip_service

router = APIRouter(tags=["Sharing"])


@router.post(
    "/trips/{trip_id}/share",
    response_model=TripShareResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Create a shareable token link for a trip",
)
async def create_trip_share(
    trip_id: str,
    payload: TripShareCreateRequest = Body(default_factory=TripShareCreateRequest),
    current_user: AuthenticatedUser = Depends(get_current_user),
    trip_service: TripService = Depends(get_trip_service),
) -> TripShareResponse:
    return await trip_service.create_share_link(current_user, trip_id, payload)


@router.get(
    "/shared/{share_token}",
    response_model=SharedTripViewResponse,
    summary="View a shared trip using its share token",
)
async def get_shared_trip(
    share_token: str,
    trip_service: TripService = Depends(get_trip_service),
) -> SharedTripViewResponse:
    return await trip_service.get_shared_trip(share_token)
