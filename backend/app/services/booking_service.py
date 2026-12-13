from datetime import datetime, timezone

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.booking import Booking
from app.models.event import Event


class BookingService:
    def __init__(self, db: Session):
        self.db = db

    @staticmethod
    def _has_event_started(event: Event) -> bool:
        starts_at = event.starts_at
        if starts_at.tzinfo is None:
            starts_at = starts_at.replace(tzinfo=timezone.utc)
        return starts_at <= datetime.now(timezone.utc)

    def book_event(self, event_id: int, user_id: int, tickets: int) -> Booking:
        if tickets <= 0:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Tickets must be greater than zero",
            )

        self.db.commit()
        with self.db.begin():
            event = self.db.scalar(
                select(Event).where(Event.id == event_id).with_for_update(of=Event)
            )
            if event is None:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail="Event not found",
                )
            if self._has_event_started(event):
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Cannot book an event that has already started",
                )
            if tickets > event.seats_available:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Not enough seats available",
                )

            event.seats_available -= tickets
            booking = Booking(
                user_id=user_id,
                event_id=event.id,
                tickets=tickets,
                total_price=event.ticket_price * tickets,
                status="confirmed",
            )
            self.db.add(booking)
            self.db.flush()
        return booking

    def add_event_seats(self, event_id: int, seats: int) -> Event:
        if seats <= 0:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Seats must be greater than zero",
            )

        self.db.commit()
        with self.db.begin():
            event = self.db.scalar(
                select(Event).where(Event.id == event_id).with_for_update(of=Event)
            )
            if event is None:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail="Event not found",
                )
            event.seats_available += seats
            self.db.flush()
        return event

    def get_user_bookings(self, user_id: int) -> list[Booking]:
        statement = (
            select(Booking)
            .where(Booking.user_id == user_id)
            .order_by(Booking.booked_at.desc(), Booking.id.desc())
        )
        return list(self.db.scalars(statement))

    def cancel_booking(self, booking_id: int, user_id: int) -> Booking:
        self.db.commit()
        with self.db.begin():
            booking = self.db.scalar(
                select(Booking)
                .where(Booking.id == booking_id)
                .with_for_update(of=Booking)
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

            event = self.db.scalar(
                select(Event).where(Event.id == booking.event_id).with_for_update(of=Event)
            )
            if event is None:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail="Event not found",
                )
            if self._has_event_started(event):
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Cannot cancel a booking after the event has started",
                )

            booking.status = "cancelled"
            event.seats_available += booking.tickets
            self.db.flush()
        return booking