# Copilot chat: frontend login and registration

## User

Create `src/pages/Login.jsx` and `src/pages/Register.jsx` inside the `frontend`
folder. Use controlled forms. On submit, use the `api` instance from
`src/api.js` to call `POST /auth/login` or `POST /auth/register`. On successful
login/register, store the JWT (from the response's `access_token` or `token`
field) and the user object in localStorage, and navigate to `/` (Home). Display
server error messages inline. Style the pages with Tailwind using a centered
card, inputs, and buttons.

## Assistant

Added controlled login and registration pages. Login stores the token and
retrieves the user from `/auth/me` when the login response does not include one.
Registration signs in after account creation because the current register
endpoint returns a user but no token. Both pages store the user and token,
display API errors inline, and navigate to Home after success. The app routes
were updated to use the standalone pages.

## Verification

`npm run lint` and `npm run build` both pass from `frontend/`.
