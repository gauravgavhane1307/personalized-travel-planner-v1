"""Authentication and user profile endpoints."""

from fastapi import APIRouter, Depends

from app.auth import AuthenticatedUser, get_current_user
from app.schemas.trip import UserProfileResponse
from app.services.database import DatabaseService, get_database_service

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.get(
    "/me",
    response_model=UserProfileResponse,
    summary="Get the authenticated user's profile",
)
async def get_me(
    current_user: AuthenticatedUser = Depends(get_current_user),
    db: DatabaseService = Depends(get_database_service),
) -> UserProfileResponse:
    """Verify the Bearer token and return the user's Supabase profile."""
    profile = await db.get_profile(current_user.access_token, current_user.id)
    if profile:
        return UserProfileResponse.model_validate(profile)

    return UserProfileResponse(
        id=current_user.id,
        email=current_user.email,
        full_name=current_user.full_name,
        avatar_url=current_user.avatar_url,
    )
