# Copilot chat: Booking modal frontend

## User

Implement the booking flow in `frontend/src/pages/Events.jsx`:

1. Add state to manage a booking modal.
2. Open a Tailwind modal when a user clicks Book.
3. Ask for the ticket quantity, defaulting to 1, with a minimum of 1 and a
   maximum equal to the event's available seats.
4. Submit `POST /events/{id}/book` with `{ tickets: n }` using the API client.
5. On success, close the modal, show a success message, and refresh the event
   list.
6. On failure, show the backend error in the modal.

## Assistant

Added the ticket quantity modal, request validation, booking submission,
success status, event-list refresh, and backend error display. The card's
available-seat count updates after the booking.

## User

Apply the implementation, save this chat to
`prompts/copilot-booking-frontend.md`, commit only
`frontend/src/pages/Events.jsx`, and test the dashboard booking flow.

## Verification

`npm run lint` and `npm run build` pass from `frontend/`. The browser test
submitted two tickets to `POST /api/events/1/book`; the event card refreshed
from 12 to 10 seats and showed a booking confirmation.
