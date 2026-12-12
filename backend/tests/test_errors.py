"""Tests for centralized exception handling and structured error payloads."""

from fastapi import APIRouter
from fastapi.testclient import TestClient

from app.config import Settings
from app.main import create_app
from app.utils.errors import NotFoundError, RateLimitError


def test_centralized_error_handlers_format_app_and_unexpected_errors() -> None:
    app = create_app(Settings(environment="test"))
    test_router = APIRouter()

    @test_router.get("/boom-not-found")
    async def boom_not_found() -> None:
        raise NotFoundError("Trip abc does not exist.")

    @test_router.get("/boom-rate-limit")
    async def boom_rate_limit() -> None:
        raise RateLimitError("Too many AI requests.")

    @test_router.get("/boom-unhandled")
    async def boom_unhandled() -> None:
        raise RuntimeError("Sensitive internal database string")

    app.include_router(test_router, prefix="/api/_test")
    client = TestClient(app, raise_server_exceptions=False)

    r1 = client.get("/api/_test/boom-not-found")
    assert r1.status_code == 404
    assert r1.json() == {
        "error": {"code": "not_found", "message": "Trip abc does not exist."}
    }

    r2 = client.get("/api/_test/boom-rate-limit")
    assert r2.status_code == 429
    assert r2.json()["error"]["code"] == "rate_limit_exceeded"

    r3 = client.get("/api/_test/boom-unhandled")
    assert r3.status_code == 500
    assert r3.json() == {
        "error": {
            "code": "internal_error",
            "message": "An unexpected internal error occurred.",
        }
    }
