"""Trip generation and CRUD endpoints."""

from fastapi import APIRouter, Depends, Response, status

from app.auth import AuthenticatedUser, get_current_user
from app.schemas.trip import (
    TripDetailResponse,
    TripGenerateRequest,
    TripListResponse,
    TripUpdateRequest,
)
from app.services.trip import TripService, get_trip_service

router = APIRouter(prefix="/trips", tags=["Trips"])


@router.post(
    "/generate",
    response_model=TripDetailResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Generate and save a personalized trip itinerary",
)
async def generate_trip(
    payload: TripGenerateRequest,
    current_user: AuthenticatedUser = Depends(get_current_user),
    trip_service: TripService = Depends(get_trip_service),
) -> TripDetailResponse:
    """Generate a multi-day itinerary via AI, optimize daily routes, and save to Supabase."""
    return await trip_service.generate_and_create_trip(current_user, payload)


@router.get(
    "",
    response_model=TripListResponse,
    summary="List all trips owned by the authenticated user",
)
async def list_trips(
    current_user: AuthenticatedUser = Depends(get_current_user),
    trip_service: TripService = Depends(get_trip_service),
) -> TripListResponse:
    items = await trip_service.list_trips(current_user)
    return TripListResponse(items=items, total=len(items))


@router.get(
    "/{trip_id}",
    response_model=TripDetailResponse,
    summary="Get a trip and its daily itineraries",
)
async def get_trip(
    trip_id: str,
    current_user: AuthenticatedUser = Depends(get_current_user),
    trip_service: TripService = Depends(get_trip_service),
) -> TripDetailResponse:
    return await trip_service.get_trip_detail(current_user, trip_id)


@router.put(
    "/{trip_id}",
    response_model=TripDetailResponse,
    summary="Update a trip and optionally its daily itineraries",
)
async def update_trip(
    trip_id: str,
    payload: TripUpdateRequest,
    current_user: AuthenticatedUser = Depends(get_current_user),
    trip_service: TripService = Depends(get_trip_service),
) -> TripDetailResponse:
    return await trip_service.update_trip(current_user, trip_id, payload)


@router.delete(
    "/{trip_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Delete a trip",
)
async def delete_trip(
    trip_id: str,
    current_user: AuthenticatedUser = Depends(get_current_user),
    trip_service: TripService = Depends(get_trip_service),
) -> Response:
    await trip_service.delete_trip(current_user, trip_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
