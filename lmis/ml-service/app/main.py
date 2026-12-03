"""FastAPI application entrypoint for the KaushalDrishti ML service."""

import uvicorn
from fastapi import FastAPI

from app.config import get_settings
from app.routes.health import router as health_router


def create_app() -> FastAPI:
    """Construct and configure the FastAPI application instance."""
    app = FastAPI(
        title="KaushalDrishti ML Service",
        version="0.1.0",
        description="Forecasting, skill extraction, and demand-supply gap analytics for LMIS.",
    )

    app.include_router(health_router)
    return app


app = create_app()

if __name__ == "__main__":
    settings = get_settings()
    uvicorn.run("app.main:app", host="0.0.0.0", port=settings.port, reload=True)
