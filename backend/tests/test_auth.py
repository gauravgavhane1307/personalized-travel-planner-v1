"""Tests for authentication helpers and protected route enforcement."""

from unittest.mock import AsyncMock, MagicMock

import pytest
from fastapi.security import HTTPAuthorizationCredentials
from fastapi.testclient import TestClient

from app.auth import (
    AuthenticatedUser,
    ensure_resource_owner,
    extract_bearer_token,
    get_current_user,
)
from app.services.database import get_database_service
from app.utils.errors import AuthenticationError, AuthorizationError


def test_extract_bearer_token_missing_raises_401() -> None:
    with pytest.raises(AuthenticationError):
        extract_bearer_token(None)


def test_extract_bearer_token_wrong_scheme_raises_401() -> None:
    creds = HTTPAuthorizationCredentials(scheme="Basic", credentials="abc")
    with pytest.raises(AuthenticationError):
        extract_bearer_token(creds)


def test_extract_bearer_token_valid() -> None:
    creds = HTTPAuthorizationCredentials(scheme="Bearer", credentials="  my-jwt-token ")
    assert extract_bearer_token(creds) == "my-jwt-token"


@pytest.mark.asyncio
async def test_get_current_user_verifies_token_with_supabase() -> None:
    mock_db = MagicMock()
    mock_db.get_user_from_token = AsyncMock(
        return_value={
            "id": "user-123",
            "email": "traveler@example.com",
            "user_metadata": {"full_name": "Ada Lovelace"},
        }
    )
    creds = HTTPAuthorizationCredentials(scheme="Bearer", credentials="valid-token")
    user = await get_current_user(credentials=creds, db=mock_db)

    assert user.id == "user-123"
    assert user.email == "traveler@example.com"
    assert user.full_name == "Ada Lovelace"
    mock_db.get_user_from_token.assert_awaited_once_with("valid-token")


@pytest.mark.asyncio
async def test_get_current_user_invalid_token_raises_401() -> None:
    mock_db = MagicMock()
    mock_db.get_user_from_token = AsyncMock(return_value=None)
    creds = HTTPAuthorizationCredentials(scheme="Bearer", credentials="expired-token")

    with pytest.raises(AuthenticationError):
        await get_current_user(credentials=creds, db=mock_db)


def test_ensure_resource_owner_raises_403_for_other_user() -> None:
    user = AuthenticatedUser(id="user-1", access_token="tok")
    with pytest.raises(AuthorizationError):
        ensure_resource_owner("user-2", user)


def test_auth_me_endpoint_requires_bearer_token(client: TestClient) -> None:
    response = client.get("/api/auth/me")
    assert response.status_code == 401
    assert response.json()["error"]["code"] == "authentication_error"


def test_auth_me_endpoint_returns_profile(client: TestClient) -> None:
    mock_db = MagicMock()
    mock_db.get_user_from_token = AsyncMock(
        return_value={
            "id": "user-123",
            "email": "traveler@example.com",
            "user_metadata": {"full_name": "Test Traveler"},
        }
    )
    mock_db.get_profile = AsyncMock(
        return_value={
            "id": "user-123",
            "email": "traveler@example.com",
            "full_name": "Test Traveler",
            "default_currency": "USD",
            "preferences": {"pace": "relaxed"},
        }
    )
    client.app.dependency_overrides[get_database_service] = lambda: mock_db
    try:
        response = client.get(
            "/api/auth/me",
            headers={"Authorization": "Bearer test-token"},
        )
    finally:
        client.app.dependency_overrides.clear()

    assert response.status_code == 200
    body = response.json()
    assert body["id"] == "user-123"
    assert body["preferences"] == {"pace": "relaxed"}
