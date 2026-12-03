"""Health check endpoints for the ML service."""

from fastapi import APIRouter

router = APIRouter(tags=["health"])


@router.get("/health")
async def health_check() -> dict[str, str]:
    """Liveness endpoint confirming the ML service is running."""
    return {"status": "ok", "service": "ml-service"}
