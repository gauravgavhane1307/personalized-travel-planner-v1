"""Supabase Bearer token authentication and ownership verification helpers."""

from typing import Any

from fastapi import Depends
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import BaseModel, Field

from app.services.database import DatabaseService, get_database_service
from app.utils.errors import AuthenticationError, AuthorizationError

bearer_scheme = HTTPBearer(auto_error=False)


class AuthenticatedUser(BaseModel):
    """Represents a verified Supabase user for the lifetime of a single request."""

    id: str
    email: str | None = None
    full_name: str | None = None
    avatar_url: str | None = None
    access_token: str = Field(repr=False)
    user_metadata: dict[str, Any] = Field(default_factory=dict)


def extract_bearer_token(credentials: HTTPAuthorizationCredentials | None) -> str:
    """Validate and extract the raw Bearer JWT from Authorization header credentials."""
    if credentials is None:
        raise AuthenticationError("Missing Authorization header.")
    if credentials.scheme.lower() != "bearer" or not credentials.credentials.strip():
        raise AuthenticationError("Invalid Authorization header. Expected 'Bearer <token>'.")
    return credentials.credentials.strip()


async def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    db: DatabaseService = Depends(get_database_service),
) -> AuthenticatedUser:
    """Verify the Bearer token with Supabase and return the authenticated user."""
    token = extract_bearer_token(credentials)
    user_data = await db.get_user_from_token(token)
    if not user_data or not user_data.get("id"):
        raise AuthenticationError("Invalid or expired authentication token.")

    metadata = user_data.get("user_metadata") or {}
    return AuthenticatedUser(
        id=str(user_data["id"]),
        email=user_data.get("email"),
        full_name=metadata.get("full_name") or metadata.get("name"),
        avatar_url=metadata.get("avatar_url"),
        access_token=token,
        user_metadata=metadata,
    )


def ensure_resource_owner(resource_owner_id: str, current_user: AuthenticatedUser) -> None:
    """Raise 403 Forbidden when the authenticated user does not own the resource."""
    if str(resource_owner_id) != str(current_user.id):
        raise AuthorizationError("You are not authorized to access or modify this resource.")
