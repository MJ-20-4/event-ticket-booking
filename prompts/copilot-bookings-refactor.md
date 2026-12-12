# Copilot chat: Bookings service refactor

## User

The tests are passing. Refactor the booking logic out of route handlers into a
`BookingService` class in `app/services/booking_service.py`. The service should
handle transactions, booking validation (positive ticket count, event not
started, enough available seats), price calculation, and cancellation logic.
Keep route handlers thin, preserve behavior, and ensure the tests stay green.

## Assistant

Extracted booking operations into `BookingService`, including booking,
seat additions, current-user booking retrieval, and cancellation. The API
handlers now delegate to the service while retaining their route declarations,
dependencies, and response schemas.

## User

Run `pytest -q` to ensure the refactor remains Green, save this chat to
`prompts/copilot-bookings-refactor.md`, and commit the backend refactor.

## Verification

The full suite passes: 35 passed. Pytest reports one existing Starlette/httpx
deprecation warning.
