# Copilot chat: Events frontend

## User

Create `frontend/src/pages/Events.jsx` as the Home page:

1. Fetch `GET /events` on mount and display upcoming events.
2. Show name, venue, category, formatted date/time, price, and available seats
   in a responsive grid of Tailwind cards.
3. Add filters for name, category, minimum and maximum price, and date range.
   Submit them to `GET /events/search` as query parameters.
4. Add a Book button to each card and disable it when no seats remain or the
   event has started.

## Assistant

Created the Events page, connected it to the Home route, and used the existing
Axios API client. The page includes loading and error states, event search and
clear filters, and a one-ticket booking action. A timer updates each event's
Book button when its start time is reached.

## User

Apply the code to `src/pages/Events.jsx`, save the chat to
`prompts/copilot-events-frontend.md`, and commit `frontend/src/pages/Events.jsx`
with the requested feature commit message.

## Verification

`npm run lint` and `npm run build` both pass from `frontend/`.
