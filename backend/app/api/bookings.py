from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, require_admin
from app.database import get_db
from app.models.booking import Booking
from app.models.event import Event
from app.models.user import User
from app.schemas.booking import AddSeats, BookingCreate, BookingOut
from app.schemas.event import EventOut
from app.services.booking_service import BookingService

router = APIRouter(tags=["bookings"])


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
    return BookingService(db).book_event(
        event_id,
        current_user.id,
        payload.tickets,
    )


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
    return BookingService(db).add_event_seats(event_id, payload.seats)


@router.get("/bookings/me", response_model=list[BookingOut])
def get_my_bookings(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> list[Booking]:
    return BookingService(db).get_user_bookings(current_user.id)


@router.post(
    "/bookings/{booking_id}/cancel",
    response_model=BookingOut,
)
def cancel_booking(
    booking_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Booking:
    return BookingService(db).cancel_booking(booking_id, current_user.id)
