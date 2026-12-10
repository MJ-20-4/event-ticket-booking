from datetime import date, datetime, time, timedelta, timezone
from decimal import Decimal

from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.api.deps import require_admin
from app.database import get_db
from app.models.event import Event
from app.models.user import User
from app.schemas.event import EventCreate, EventOut, EventUpdate

router = APIRouter(tags=["events"])


def _code_conflict() -> HTTPException:
    return HTTPException(
        status_code=status.HTTP_409_CONFLICT,
        detail="An event with this code already exists",
    )


@router.post(
    "",
    response_model=EventOut,
    status_code=status.HTTP_201_CREATED,
)
def create_event(
    payload: EventCreate,
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
) -> Event:
    existing_event = db.scalar(select(Event).where(Event.code == payload.code))
    if existing_event is not None:
        raise _code_conflict()

    event = Event(**payload.model_dump())
    db.add(event)
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise _code_conflict() from exc
    db.refresh(event)
    return event


@router.put("/{event_id}", response_model=EventOut)
def update_event(
    event_id: int,
    payload: EventUpdate,
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
) -> Event:
    event = db.get(Event, event_id)
    if event is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Event not found",
        )

    updates = payload.model_dump(exclude_unset=True)
    new_code = updates.get("code")
    if new_code is not None and new_code != event.code:
        existing_event = db.scalar(select(Event).where(Event.code == new_code))
        if existing_event is not None:
            raise _code_conflict()

    for field, value in updates.items():
        setattr(event, field, value)

    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise _code_conflict() from exc
    db.refresh(event)
    return event


@router.get("/search", response_model=list[EventOut])
def search_events(
    name: str | None = None,
    venue: str | None = None,
    category: str | None = None,
    min_price: Decimal | None = None,
    max_price: Decimal | None = None,
    date_from: date | None = None,
    date_to: date | None = None,
    db: Session = Depends(get_db),
) -> list[Event]:
    filters = [Event.starts_at >= datetime.now(timezone.utc)]

    if name and name.strip():
        filters.append(Event.name.ilike(f"%{name.strip()}%"))
    if venue:
        filters.append(Event.venue == venue)
    if category:
        filters.append(Event.category == category)
    if min_price is not None:
        filters.append(Event.ticket_price >= min_price)
    if max_price is not None:
        filters.append(Event.ticket_price <= max_price)
    if date_from is not None:
        starts_at = datetime.combine(date_from, time.min, tzinfo=timezone.utc)
        filters.append(Event.starts_at >= starts_at)
    if date_to is not None:
        ends_at = datetime.combine(
            date_to + timedelta(days=1),
            time.min,
            tzinfo=timezone.utc,
        )
        filters.append(Event.starts_at < ends_at)

    statement = select(Event).where(*filters).order_by(Event.starts_at)
    return list(db.scalars(statement))


@router.get("", response_model=list[EventOut])
def list_upcoming_events(db: Session = Depends(get_db)) -> list[Event]:
    statement = (
        select(Event)
        .where(Event.starts_at >= datetime.now(timezone.utc))
        .order_by(Event.starts_at)
    )
    return list(db.scalars(statement))


@router.delete(
    "/{event_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    response_class=Response,
)
def delete_event(
    event_id: int,
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
) -> Response:
    event = db.get(Event, event_id)
    if event is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Event not found",
        )
    db.delete(event)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
