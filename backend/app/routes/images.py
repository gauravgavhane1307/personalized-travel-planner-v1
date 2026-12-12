"""Image search endpoints backed by Unsplash."""

from typing import Any

from fastapi import APIRouter, Depends, Query

from app.auth import AuthenticatedUser, get_current_user
from app.services.image_service import ImageService, get_image_service

router = APIRouter(prefix="/images", tags=["Images"])


@router.get(
    "/search",
    summary="Search travel imagery on Unsplash",
)
async def search_images(
    query: str = Query(..., min_length=2, max_length=120),
    per_page: int = Query(default=6, ge=1, le=20),
    orientation: str = Query(default="landscape", pattern="^(landscape|portrait|squarish)$"),
    current_user: AuthenticatedUser = Depends(get_current_user),
    image_service: ImageService = Depends(get_image_service),
) -> dict[str, Any]:
    """Search Unsplash images for destinations and attractions."""
    _ = current_user
    results = await image_service.search_images(
        query=query,
        per_page=per_page,
        orientation=orientation,
    )
    return {
        "query": query,
        "count": len(results),
        "results": results,
    }
