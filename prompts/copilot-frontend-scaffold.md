# Copilot chat: React frontend scaffold

## User

I am building a React SPA inside `frontend/` using Vite, React Router,
Tailwind CSS v4, and Axios. Create `src/api.js` with an Axios instance for
`http://localhost:8000/api`, a request interceptor that attaches the JWT from
localStorage, and a response interceptor that redirects to `/login` on 401.
Create a simple responsive navigation layout with Home, My Bookings, an Admin
link for admin users, and Logout. Set up `src/App.jsx` with routes for
`/login`, `/register`, `/`, `/bookings`, and `/admin`.

## Assistant

Added `frontend/src/api.js` and replaced the Vite starter in
`frontend/src/App.jsx` with the requested layout and routes. The login and
registration forms call the backend auth endpoints; login stores the access
token and user role. Added Axios and React Router to the frontend dependencies
because they were not declared by the frontend package.

## User

Apply the code, save the chat to `prompts/`, and commit the frontend.

## Verification

`npm run build` and `npm run lint` both pass from `frontend/`. The routes and
role-dependent Admin navigation were checked in the browser at
`http://localhost:5173`.
