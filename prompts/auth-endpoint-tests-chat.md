# Chat: authentication endpoint tests

## User

I'm building a FastAPI event booking app with SQLAlchemy and Pytest using a
TestClient fixture in tests/conftest.py. Write failing Pytest tests in
tests/test_auth.py for:
- POST /api/auth/register with {email, password} returns 201 and a user object
  (no password field in the response)
- registering the same email twice returns 409 with a JSON error message
- POST /api/auth/login with correct credentials returns 200 and a JWT token
- login with wrong password returns 401
- GET /api/auth/me with a valid Bearer token returns the user; without a token
  returns 401
Use the `client` fixture. Do not create the app code yet, only tests.

## Assistant

Added six authentication tests in `tests/test_auth.py`, covering registration,
duplicate emails, login success/failure, and `/me` with and without a Bearer
token. No app code or fixture was added.

Syntax validation passed. Pytest could not run because it was not installed in
the environment, and the workspace also lacked the stated
`tests/conftest.py` fixture.

## User

Save the chat to `prompts/`. Run `pytest` → red. **Commit:**
`test: add failing tests for auth endpoints` (+ trailer).

## User (follow-up)

The workspace has no app or test fixture. Set up `backend/tests/conftest.py`,
`backend/app/database.py`, and a minimal `backend/app/main.py`; run the auth
tests to confirm they fail on the missing endpoints, and commit the Red phase.
Then implement the SQLAlchemy user model, auth schemas, bcrypt password
hashing, JWT creation/verification, and register/login/me routes. Run pytest
again and commit the Green phase.

## Assistant

Added the backend test harness and minimal FastAPI app. All six tests failed
with 404 responses in the Red phase, and that setup was committed. Implemented
the auth endpoints; the six tests now pass.
