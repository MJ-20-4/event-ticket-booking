import os
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import inspect, text, update

from app.api.auth import router as auth_router
from app.api.bookings import router as bookings_router
from app.api.events import router as events_router
from app.database import Base, engine
from app.models.event import Event

frontend_origins = os.getenv("FRONTEND_ORIGINS", "http://localhost:5173")


def _ensure_event_image_columns() -> None:
    inspector = inspect(engine)
    if "events" not in inspector.get_table_names():
        return

    columns = {column["name"] for column in inspector.get_columns("events")}
    missing_image_url = "image_url" not in columns
    missing_image_urls = "image_urls" not in columns
    if not missing_image_url and not missing_image_urls:
        return

    with engine.begin() as connection:
        if missing_image_url:
            connection.execute(
                text("ALTER TABLE events ADD COLUMN image_url VARCHAR")
            )
        if missing_image_urls:
            connection.execute(
                text(
                    "ALTER TABLE events "
                    "ADD COLUMN image_urls JSON NOT NULL DEFAULT '[]'"
                )
            )

        if missing_image_urls and "image_url" in columns:
            old_image_urls = connection.execute(
                text(
                    "SELECT id, image_url FROM events "
                    "WHERE image_url IS NOT NULL AND image_url != ''"
                )
            ).all()
            for event_id, image_url in old_image_urls:
                connection.execute(
                    update(Event.__table__)
                    .where(Event.id == event_id)
                    .values(image_urls=[image_url])
                )


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    _ensure_event_image_columns()
    yield


app = FastAPI(title="Event Ticket Booking System", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        origin.strip()
        for origin in frontend_origins.split(",")
        if origin.strip()
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.include_router(auth_router, prefix="/api/auth")
app.include_router(events_router, prefix="/api/events")
app.include_router(bookings_router, prefix="/api")


@app.get("/health")
def health():
    return {"status": "ok"}
