# Copilot chat: Events tests

## User

Now let's build the Events feature using TDD. First, update
`tests/conftest.py` to add an `auth_headers` fixture. It should register a user,
log them in, and return a dictionary like
`{"Authorization": f"Bearer {token}"}`. Also add an `admin_auth_headers`
fixture that creates a user with `role="admin"` and returns their headers.

Then, write failing Pytest tests in `tests/test_events.py` for:
- POST `/api/events` as admin creates an event with fields: code, name, venue,
  category, starts_at, ticket_price, seats_available; returns 201
- POST `/api/events` as non-admin returns 403
- creating a second event with the same `code` returns 409
- PUT `/api/events/{id}` with a code that belongs to another event returns 409
- GET `/api/events` returns only upcoming events
- DELETE `/api/events/{id}` as admin returns 204; as non-admin 403

Do not write the implementation yet, only update the conftest and write the
tests.

## Assistant

Added the `auth_headers` and `admin_auth_headers` fixtures and the seven
Events tests. The helpers register and log in separate regular and admin users.
No Events application code was added.

## User

Copy the code into the backend test files, run `pytest -q` to confirm the new
Event tests fail, save this chat to `prompts/copilot-events-tests.md`, and
commit as `test: add failing tests for events CRUD and unique codes`.

## Red-phase result

The full suite reports 6 passing auth tests and 7 failing Events tests. The
Events requests currently return 404 because those endpoints are not
implemented.
