# Copilot chat: Bookings implementation

## User

Implement the Bookings feature to make the tests pass:
- Create a SQLAlchemy `Booking` model with `id`, `user_id`, `event_id`,
  `tickets`, `total_price`, `booked_at`, and `status`.
- Create Pydantic booking schemas.
- Implement POST `/api/events/{id}/book`, POST `/api/events/{id}/add-seats`,
  GET `/api/bookings/me`, and POST `/api/bookings/{id}/cancel`.
- Use `with db.begin()` so booking seat decrement and creation are atomic.
- Store `total_price` as a booking-time snapshot.
- Enforce cancellation ownership, event start time, double-cancel prevention,
  and seat restoration.

## Assistant

Added `backend/app/models/booking.py`, `backend/app/schemas/booking.py`, and
`backend/app/api/bookings.py`. Registered the model and router in
`backend/app/models/__init__.py` and `backend/app/main.py`.

The booking and seat-add operations use SQLAlchemy transactions. Cancellation
checks ownership and event timing, prevents repeat cancellation, and restores
the booked seats in the same transaction. Booking totals are persisted using
the event's ticket price at booking time.

## User

Run `pytest -q` and make sure all tests pass, save this chat to
`prompts/copilot-bookings-impl.md`, and commit the backend implementation.

## Verification

The full suite passes: 35 passed. Pytest reports one existing Starlette/httpx
deprecation warning.
