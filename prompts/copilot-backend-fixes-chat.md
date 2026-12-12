# Copilot chat: backend startup and browser auth fixes

## User

Test frontend registration and login in the browser, verify the token and user
are saved in localStorage, and confirm logout and login work.

## Assistant

Started the frontend and backend for browser testing. The initial registration
request exposed two backend setup issues: the browser's Vite origin was blocked
by CORS, and the backend database had no tables. Added CORS middleware for
`http://localhost:5173` and initialized SQLAlchemy tables during application
startup. Added a preflight test for the local frontend origin.

Registration and login then succeeded in the browser. The access token and user
were present in localStorage; logout cleared the session, and logging in again
restored it.

## Verification

All 36 backend tests passed. The frontend and backend both returned HTTP 200.
