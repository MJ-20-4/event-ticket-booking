# Copilot chat: Bookings tests

## User

Now let's build the Bookings feature using TDD. Using the client fixture and
`auth_headers` from `conftest.py`, write failing tests in
`tests/test_bookings.py` for:
- POST `/api/events/{id}/book` books tickets, reduces available seats, and
  returns a confirmed booking with the ticket count and total price
- booking zero or negative tickets, too many tickets, or a past event returns
  400 without changing the available seats where applicable
- the booking total is a snapshot of the event ticket price at booking time
- admins can add seats to an event; non-admins receive 403
- GET `/api/bookings/me` returns only the current user's bookings
- owners can cancel before the event starts, restoring seats; other users
  receive 403, repeat cancellation returns 400, and cancellation after the
  event starts returns 400

Write only the tests. Do not write the implementation yet.

## Assistant

Added booking endpoint tests in `backend/tests/test_bookings.py` using the
existing client and auth fixtures. The tests cover booking validation and seat
counts, price snapshots, admin seat additions, user-specific booking lists,
and cancellation ownership and timing. No implementation was added.

## User

Put Copilot's code into `backend/tests/test_bookings.py`, run `pytest -q` and
watch them fail (Red), save this chat to
`prompts/copilot-bookings-tests.md`, and commit the test file.

## Red-phase result

The full suite reports 22 passing tests and 13 failing booking test cases.
The booking and add-seats requests currently return 404 because those routes
are not implemented.
