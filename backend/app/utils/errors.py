"""Centralized application exceptions and FastAPI exception handlers."""

import logging
from typing import Any

from fastapi import FastAPI, HTTPException, Request, status
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

logger = logging.getLogger(__name__)


class AppError(Exception):
    """Base application exception mapped to structured HTTP JSON responses."""

    def __init__(
        self,
        message: str,
        status_code: int = status.HTTP_500_INTERNAL_SERVER_ERROR,
        code: str = "internal_error",
        details: Any = None,
    ) -> None:
        super().__init__(message)
        self.message = message
        self.status_code = status_code
        self.code = code
        self.details = details


class ConfigurationError(AppError):
    """Raised when required server configuration is missing or invalid."""

    def __init__(self, message: str = "Service configuration error.", details: Any = None) -> None:
        super().__init__(
            message=message,
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            code="configuration_error",
            details=details,
        )


class AuthenticationError(AppError):
    """Raised when authentication credentials are missing, malformed, or invalid."""

    def __init__(self, message: str = "Authentication required.", details: Any = None) -> None:
        super().__init__(
            message=message,
            status_code=status.HTTP_401_UNAUTHORIZED,
            code="authentication_error",
            details=details,
        )


class AuthorizationError(AppError):
    """Raised when an authenticated user lacks permission for a resource."""

    def __init__(self, message: str = "You do not have permission to access this resource.", details: Any = None) -> None:
        super().__init__(
            message=message,
            status_code=status.HTTP_403_FORBIDDEN,
            code="authorization_error",
            details=details,
        )


class NotFoundError(AppError):
    """Raised when a requested resource cannot be found."""

    def __init__(self, message: str = "Resource not found.", details: Any = None) -> None:
        super().__init__(
            message=message,
            status_code=status.HTTP_404_NOT_FOUND,
            code="not_found",
            details=details,
        )


class ValidationAppError(AppError):
    """Raised when domain validation fails."""

    def __init__(self, message: str = "Validation failed.", details: Any = None) -> None:
        super().__init__(
            message=message,
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            code="validation_error",
            details=details,
        )


class RateLimitError(AppError):
    """Raised when an upstream provider enforces rate limits (HTTP 429)."""

    def __init__(
        self,
        message: str = "Upstream rate limit exceeded. Please try again shortly.",
        details: Any = None,
    ) -> None:
        super().__init__(
            message=message,
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            code="rate_limit_exceeded",
            details=details,
        )


class AIResponseError(AppError):
    """Raised when an AI provider returns empty, truncated, or invalid JSON output."""

    def __init__(
        self,
        message: str = "AI provider returned an invalid or incomplete response.",
        details: Any = None,
    ) -> None:
        super().__init__(
            message=message,
            status_code=status.HTTP_502_BAD_GATEWAY,
            code="ai_response_error",
            details=details,
        )


class ExternalServiceError(AppError):
    """Raised when a downstream external service (Supabase, Unsplash, AI) fails."""

    def __init__(
        self,
        message: str = "External service request failed.",
        status_code: int = status.HTTP_502_BAD_GATEWAY,
        details: Any = None,
    ) -> None:
        super().__init__(
            message=message,
            status_code=status_code,
            code="external_service_error",
            details=details,
        )


def error_payload(code: str, message: str, details: Any = None) -> dict[str, Any]:
    """Build a consistent error response body."""
    payload: dict[str, Any] = {
        "error": {
            "code": code,
            "message": message,
        }
    }
    if details is not None:
        payload["error"]["details"] = details
    return payload


def register_exception_handlers(app: FastAPI) -> None:
    """Register global exception handlers on the FastAPI application."""

    @app.exception_handler(AppError)
    async def handle_app_error(request: Request, exc: AppError) -> JSONResponse:
        logger.warning(
            "Application error on %s %s: [%s] %s",
            request.method,
            request.url.path,
            exc.code,
            exc.message,
        )
        headers = {"WWW-Authenticate": "Bearer"} if exc.status_code == status.HTTP_401_UNAUTHORIZED else None
        return JSONResponse(
            status_code=exc.status_code,
            content=error_payload(exc.code, exc.message, exc.details),
            headers=headers,
        )

    @app.exception_handler(RequestValidationError)
    async def handle_validation_error(request: Request, exc: RequestValidationError) -> JSONResponse:
        logger.info("Validation error on %s %s", request.method, request.url.path)
        return JSONResponse(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            content=error_payload("validation_error", "Request validation failed.", exc.errors()),
        )

    @app.exception_handler(HTTPException)
    async def handle_http_exception(request: Request, exc: HTTPException) -> JSONResponse:
        logger.warning("HTTPException %s on %s %s", exc.status_code, request.method, request.url.path)
        message = exc.detail if isinstance(exc.detail, str) else "HTTP error occurred."
        details = None if isinstance(exc.detail, str) else exc.detail
        return JSONResponse(
            status_code=exc.status_code,
            content=error_payload("http_error", message, details),
            headers=exc.headers,
        )

    @app.exception_handler(Exception)
    async def handle_unexpected_error(request: Request, exc: Exception) -> JSONResponse:
        logger.exception("Unhandled exception on %s %s", request.method, request.url.path)
        return JSONResponse(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            content=error_payload("internal_error", "An unexpected internal error occurred."),
        )
