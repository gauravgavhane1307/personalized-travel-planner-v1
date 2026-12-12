"""FastAPI application entrypoint, middleware, logging, and router registration."""

import logging
import sys
from typing import Any

from fastapi import APIRouter, FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import Settings, get_settings
from app.routes.auth import router as auth_router
from app.routes.images import router as images_router
from app.routes.recommendations import router as recommendations_router
from app.routes.saved_places import router as saved_places_router
from app.routes.sharing import router as sharing_router
from app.routes.trips import router as trips_router
from app.utils.errors import register_exception_handlers


def configure_logging(level_name: str) -> None:
    """Configure structured root logging without printing secret values."""
    log_level = getattr(logging, level_name.upper(), logging.INFO)
    logging.basicConfig(
        level=log_level,
        format="%(asctime)s | %(levelname)s | %(name)s | %(message)s",
        stream=sys.stdout,
        force=True,
    )
    # Prevent verbose third-party HTTP libraries from logging auth headers.
    logging.getLogger("httpx").setLevel(logging.WARNING)
    logging.getLogger("httpcore").setLevel(logging.WARNING)


def create_app(settings: Settings | None = None) -> FastAPI:
    """Create and configure the FastAPI application instance."""
    cfg = settings or get_settings()
    configure_logging(cfg.log_level)

    application = FastAPI(
        title=cfg.app_name,
        version=cfg.app_version,
        description="Backend API for Personalized Travel Itinerary Planner.",
        docs_url="/docs",
        redoc_url="/redoc",
        openapi_url="/openapi.json",
        debug=cfg.debug,
    )

    application.add_middleware(
        CORSMiddleware,
        allow_origins=cfg.cors_origins_list,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    register_exception_handlers(application)

    api_router = APIRouter(prefix="/api")

    @api_router.get("/health", tags=["Health"], summary="Health check")
    async def health_check() -> dict[str, Any]:
        return {
            "status": "ok",
            "service": cfg.app_name,
            "version": cfg.app_version,
            "environment": cfg.environment,
            "ai_provider": cfg.ai_provider,
        }

    api_router.include_router(auth_router)
    api_router.include_router(trips_router)
    api_router.include_router(recommendations_router)
    api_router.include_router(saved_places_router)
    api_router.include_router(images_router)
    api_router.include_router(sharing_router)

    application.include_router(api_router)
    return application


app = create_app()
