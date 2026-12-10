# Event Ticket Booking

A full-stack event booking app with a React and Tailwind CSS frontend and a
FastAPI backend.

## Features

- User authentication with JWT.
- Browse and search upcoming events.
- Book tickets and manage bookings, including cancellations.
- Transaction-safe booking logic with seat deduction and restoration.
- Admin tools to create, update, and delete events, and add seats.
- Password reset with generic forgot-password responses and single-use,
  15-minute reset tokens.
- Strict request validation for email, password, event prices, seat counts,
  and booking ticket quantities.
- Client-side input length limits for authentication and event forms.

## Tech Stack

- **Backend:** Python, FastAPI, SQLAlchemy, Pytest, Passlib, and JWT.
- **Frontend:** React, Vite, React Router, Tailwind CSS, and Axios.
- **Database:** SQLite by default for local development.

## Test Report

The backend test suite passed all 47 tests. It reported one Starlette/httpx
deprecation warning.

```text
47 passed, 1 warning
```

Password reset links are currently printed to the backend console. Configure a
transactional email provider before using the flow in production.

## Manual QA

The browser QA flow used an event named **Incubyte Test Event** with 10 seats:

1. Booked 2 tickets; availability dropped from 10 to 8.
2. Cancelled the booking; its status changed to `cancelled` and the seats were
   restored, bringing availability back to 10.
3. Added 5 seats; availability increased to 15.

## Screenshots

### Home page

![Home page](./screenshots/home.png)

### Booking modal

![Booking modal](./screenshots/booking-modal.png)

### My bookings

![My bookings](./screenshots/my-bookings.png)

### Admin dashboard

![Admin dashboard](./screenshots/admin-dashboard.png)

## Run Locally

### Backend

```bash
cd backend
python -m venv .venv
source .venv/bin/activate  # Windows: .venv\Scripts\activate
python -m pip install -r requirements.txt
uvicorn app.main:app --reload
```

The API documentation is available at [http://localhost:8000/docs](http://localhost:8000/docs).

### Frontend

In another terminal:

```bash
cd frontend
npm install
npm run dev
```

## My AI Usage

I used GitHub Copilot in VS Code to help scaffold and implement backend and
frontend features, draft tests, and troubleshoot integration issues. I reviewed
the generated code and iterated on it using automated tests and browser QA,
especially for booking rules such as seat availability and cancellation.

Copilot accelerated repetitive implementation and test-writing work, while
review and verification remained important for correctness. The repository
contains selected saved prompt notes in the `prompts/` directory.
