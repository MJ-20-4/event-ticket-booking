# Copilot chat: My Bookings frontend

## User

Create `frontend/src/pages/MyBookings.jsx`:

1. Fetch `GET /bookings/me` on mount and list the user's bookings.
2. Show each event name, date, ticket count, total price, and booking status.
3. Offer cancellation only for confirmed bookings whose event has not started.
4. On cancellation, call `POST /bookings/{id}/cancel` and refresh the list.
5. Use Tailwind for a clean, responsive list or table.

## Assistant

Created the responsive bookings page and connected it to the `/bookings` route.
The page displays booking and event details, conditionally offers cancellation,
handles API errors, and refreshes the booking list after cancellation.

The existing bookings response contained only `event_id`, so the backend
response was extended with the event name and start time for the page.

## User

Save this chat to `prompts/copilot-mybookings-frontend.md` and commit
`frontend/src/pages/MyBookings.jsx`.

## Verification

Frontend lint and build pass. All 13 booking API tests pass. A browser check
verified confirmed and cancelled booking states and the conditional Cancel
button.
