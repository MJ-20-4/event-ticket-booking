from fastapi import FastAPI

from app.api.auth import router as auth_router
from app.api.events import router as events_router

app = FastAPI(title="Event Ticket Booking System")
app.include_router(auth_router, prefix="/api/auth")
app.include_router(events_router, prefix="/api/events")


@app.get("/health")
def health():
    return {"status": "ok"}
