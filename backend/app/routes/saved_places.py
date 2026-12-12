"""Saved places endpoints."""

from fastapi import APIRouter, Depends, Response, status

from app.auth import AuthenticatedUser, get_current_user
from app.schemas.saved_place import (
    SavedPlaceCreateRequest,
    SavedPlaceListResponse,
    SavedPlaceResponse,
)
from app.services.database import DatabaseService, get_database_service
from app.utils.errors import NotFoundError

router = APIRouter(prefix="/saved-places", tags=["Saved Places"])


@router.get(
    "",
    response_model=SavedPlaceListResponse,
    summary="List all saved places for the authenticated user",
)
async def list_saved_places(
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: DatabaseService = Depends(get_database_service),
) -> SavedPlaceListResponse:
    rows = await db.list_saved_places(current_user.access_token, current_user.id)
    items = [SavedPlaceResponse.model_validate(row) for row in rows]
    return SavedPlaceListResponse(items=items, total=len(items))


@router.post(
    "",
    response_model=SavedPlaceResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Save a place to the authenticated user's bookmarks",
)
async def create_saved_place(
    payload: SavedPlaceCreateRequest,
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: DatabaseService = Depends(get_database_service),
) -> SavedPlaceResponse:
    record_payload = {
        "user_id": current_user.id,
        **payload.model_dump(mode="json"),
    }
    created = await db.create_saved_place(current_user.access_token, record_payload)
    return SavedPlaceResponse.model_validate(created)


@router.delete(
    "/{place_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Remove a saved place",
)
async def delete_saved_place(
    place_id: str,
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: DatabaseService = Depends(get_database_service),
) -> Response:
    deleted = await db.delete_saved_place(current_user.access_token, place_id, current_user.id)
    if not deleted:
        raise NotFoundError("Saved place not found.")
    return Response(status_code=status.HTTP_204_NO_CONTENT)
