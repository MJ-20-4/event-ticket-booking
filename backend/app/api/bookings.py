from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, require_admin
from app.database import get_db
from app.models.booking import Booking
from app.models.event import Event
from app.models.user import User
from app.schemas.booking import AddSeats, BookingCreate, BookingOut
from app.schemas.event import EventOut

router = APIRouter(tags=["bookings"])


def _has_event_started(event: Event) -> bool:
    starts_at = event.starts_at
    if starts_at.tzinfo is None:
        starts_at = starts_at.replace(tzinfo=timezone.utc)
    return starts_at <= datetime.now(timezone.utc)


@router.post(
    "/events/{event_id}/book",
    response_model=BookingOut,
    status_code=status.HTTP_201_CREATED,
)
def book_event(
    event_id: int,
    payload: BookingCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Booking:
    if payload.tickets <= 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Tickets must be greater than zero",
        )

    user_id = current_user.id
    db.commit()
    with db.begin():
        event = db.scalar(
            select(Event).where(Event.id == event_id).with_for_update()
        )
        if event is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Event not found",
            )
        if _has_event_started(event):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Cannot book an event that has already started",
            )
        if payload.tickets > event.seats_available:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Not enough seats available",
            )

        event.seats_available -= payload.tickets
        booking = Booking(
            user_id=user_id,
            event_id=event.id,
            tickets=payload.tickets,
            total_price=event.ticket_price * payload.tickets,
            status="confirmed",
        )
        db.add(booking)
        db.flush()
    return booking


@router.post(
    "/events/{event_id}/add-seats",
    response_model=EventOut,
)
def add_event_seats(
    event_id: int,
    payload: AddSeats,
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
) -> Event:
    if payload.seats <= 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Seats must be greater than zero",
        )

    db.commit()
    with db.begin():
        event = db.scalar(
            select(Event).where(Event.id == event_id).with_for_update()
        )
        if event is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Event not found",
            )
        event.seats_available += payload.seats
        db.flush()
    return event


@router.get("/bookings/me", response_model=list[BookingOut])
def get_my_bookings(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> list[Booking]:
    statement = (
        select(Booking)
        .where(Booking.user_id == current_user.id)
        .order_by(Booking.booked_at.desc(), Booking.id.desc())
    )
    return list(db.scalars(statement))


@router.post(
    "/bookings/{booking_id}/cancel",
    response_model=BookingOut,
)
def cancel_booking(
    booking_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Booking:
    user_id = current_user.id
    db.commit()
    with db.begin():
        booking = db.scalar(
            select(Booking)
            .where(Booking.id == booking_id)
            .with_for_update()
        )
        if booking is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Booking not found",
            )
        if booking.user_id != user_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You do not own this booking",
            )
        if booking.status != "confirmed":
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Booking is already cancelled",
            )

        event = db.scalar(
            select(Event).where(Event.id == booking.event_id).with_for_update()
        )
        if event is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Event not found",
            )
        if _has_event_started(event):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Cannot cancel a booking after the event has started",
            )

        booking.status = "cancelled"
        event.seats_available += booking.tickets
        db.flush()
    return booking
