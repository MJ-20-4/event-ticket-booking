# Copilot chat: Events implementation

## User

Implement the Events feature to pass the Events tests:

1. Add a SQLAlchemy `Event` model with id, unique code, name, venue, category,
   starts_at, ticket_price, seats_available, and created_at.
2. Add Pydantic `EventCreate`, `EventUpdate`, and `EventOut` schemas.
3. Add admin-protected create, update, and delete endpoints, plus a public list
   endpoint that returns upcoming events.
4. Add a `require_admin` dependency that checks the JWT role.
5. Return 409 with a clear message when an event code is duplicated on create
   or update.

## Assistant

Added the event model and schemas, the admin authorization dependency, and the
event CRUD/list routes. Login JWTs now include the user's role. Event timestamps
are normalized to UTC, and ticket prices are serialized as JSON numbers to
match the API tests.

## User

Copy the generated code into the respective files, run `pytest -q` and fix
errors until green, save this chat to `prompts/copilot-events-impl.md`, and
commit as `feat: implement event CRUD endpoints and unique code rule`.

## Verification

`pytest -q`: 13 passed, with one Starlette/httpx deprecation warning.
