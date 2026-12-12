# Event Ticket Booking

- **Live Demo:** [https://event-ticket-booking-one.vercel.app](https://event-ticket-booking-one.vercel.app)
- **Backend API:** [https://eventbooking-api-pl7y.onrender.com/docs](https://eventbooking-api-pl7y.onrender.com/docs)

A full-stack event booking app with a React and Tailwind CSS frontend and a
FastAPI backend.

## Features

- User authentication with JWT.
- Browse and search upcoming events.
- Book tickets and manage bookings, including cancellations.
- Transaction-safe booking logic with seat deduction and restoration.
- Admin tools to create, update, and delete events, and add seats.
- Event galleries support up to five image URLs with a navigable slideshow.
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

The backend test suite passed all 51 tests. It reported one Starlette/httpx
deprecation warning.

```text
51 passed, 1 warning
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

## Demo Deployment (Render + Vercel)

The repository includes a Render Blueprint in `render.yaml` and a Vercel SPA
rewrite in `frontend/vercel.json`.

1. In Render, create a Blueprint from this repository and use the free web
   service and PostgreSQL plans. Set `FRONTEND_ORIGINS` and
   `FRONTEND_BASE_URL` to the Vercel deployment origin.
2. In Vercel, import the repository with `frontend` as the root directory and
   set `VITE_API_BASE_URL` to the Render API URL ending in `/api`.
3. Redeploy the backend after setting the Vercel origin. Render generates
   `SECRET_KEY` and injects the PostgreSQL connection string.

Free Render web services spin down when idle, and free PostgreSQL databases
expire after 30 days without backups. This configuration is for a short-lived
demo, not durable production hosting. Password-reset links are printed to the
backend logs; configure email delivery before using password resets in
production.

## My AI Usage

I used GitHub Copilot in VS Code to help scaffold and implement backend and
frontend features, draft tests, and troubleshoot integration issues. I reviewed
the generated code and iterated on it using automated tests and browser QA,
especially for booking rules such as seat availability and cancellation.

Copilot accelerated repetitive implementation and test-writing work, while
review and verification remained important for correctness. The repository
contains selected saved prompt notes in the `prompts/` directory.
