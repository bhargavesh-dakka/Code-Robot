from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI

from app.api import routes_concepts, routes_labs, routes_placement, routes_profile, routes_worlds
from app.config import Settings
from app.content.loader import load_catalog
from app.db.session import make_engine, make_session_factory, run_migrations


def create_app(settings: Settings | None = None) -> FastAPI:
    settings = settings or Settings()
    catalog = load_catalog(settings.content_dir)  # fails startup on invalid content
    engine = make_engine(settings.database_url)
    run_migrations(engine)

    @asynccontextmanager
    async def lifespan(_app: FastAPI) -> AsyncIterator[None]:
        yield
        engine.dispose()

    app = FastAPI(title="Arcade Engine", lifespan=lifespan)
    app.state.settings = settings
    app.state.catalog = catalog
    app.state.engine = engine
    app.state.session_factory = make_session_factory(engine)

    @app.get("/api/health")
    def health() -> dict[str, str]:
        return {"status": "ok"}

    app.include_router(routes_worlds.router)
    app.include_router(routes_concepts.router)
    app.include_router(routes_labs.router)
    app.include_router(routes_placement.router)
    app.include_router(routes_profile.router)
    return app
