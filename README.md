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

## 🏗️ Engineering & Architecture Highlights

Building a ticketing system requires more than basic CRUD operations; it requires guaranteeing data integrity under concurrent loads. Here is how this application was engineered to solve those real-world problems:

- **Transactional Integrity & Concurrency:** The booking engine is built around a robust `BookingService` using SQLAlchemy transaction blocks (`with db.begin():`). This ensures ACID compliance. If a seat deduction fails mid-request, the transaction is rolled back, preventing data corruption and guaranteeing that seats are never permanently lost.
- **Atomic Seat Restoration:** The cancellation flow isn't just a status change. It validates the event's start time, verifies user ownership, atomically marks the booking as cancelled, and securely restores the exact ticket count back to the event's inventory. 
- **Strict Validation & Security:** Utilized Pydantic models to enforce strict schema validation (e.g., email formats, password lengths, positive pricing, and ticket quantity limits) at the boundary of the application, mitigating SQL injection and XSS risks before data hits the database.

## 📋 Business Rules Handled

The application strictly enforces every business rule required by the assessment:
- **Unique Event Code:** No two events can share an event code. The backend rejects duplicates with a `409 Conflict`.
- **Ticket Count Limits:** Tickets must be a whole number >= 1 and cannot exceed seats available. Invalid requests return `400 Bad Request` and do not alter the database.
- **No Past Events:** Events that have already started cannot be booked or cancelled.
- **Price Snapshot:** Every booking stores the `total_price` (ticket price at time of booking multiplied by tickets), so future price changes do not affect past bookings.
- **Cancellation Integrity:** Only the user who made the booking can cancel it, only before the event starts, and a booking cannot be cancelled twice. Cancelling automatically restores the seats.

## Test Report

The backend test suite passed all 51 tests. It reported one Starlette/httpx
deprecation warning.

```text
51 passed, 1 warning
```
### Comprehensive Test Coverage Breakdown

Here is exactly what the 51 tests cover, mapped directly to the assessment's business rules:

**1. Authentication & Security (`test_auth.py`, `test_security_validation.py`)**
- Register a new user and receive a 201 response.
- Reject registration if the email already exists (409 Conflict).
- Reject weak passwords and invalid email formats (422 Validation Error).
- Login with correct credentials returns a valid JWT.
- Login with incorrect password returns 401 Unauthorized.
- Access protected routes with a valid, invalid, and tampered JWT.
- Reject event creation with negative prices or invalid seat counts.

**2. Event Management & Search (`test_events.py`, `test_search.py`)**
- Admin can create, update, and delete events.
- Standard users receive 403 Forbidden when trying to create/update/delete events.
- Reject creating an event with a duplicate event code (409 Conflict).
- Reject updating an event to a code that belongs to another event.
- Search filters correctly by name (case-insensitive), venue, category, min/max price, and date range.

**3. Booking Engine & Transactions (`test_bookings.py`)**
- Successfully book tickets; assert `seats_available` decreases correctly and `total_price` is accurately calculated.
- Reject booking more tickets than are available; assert `seats_available` does *not* change.
- Reject booking an event that has already started.
- Verify `total_price` is a snapshot (changing the event's ticket price later does *not* alter past booking records).
- Admin can successfully add seats to an event.

**4. Cancellations (`test_bookings.py`)**
- User can cancel their own booking; assert status changes to `cancelled` and `seats_available` is atomically restored.
- Reject cancellation if requested by a different user (403 Forbidden).
- Reject cancellation if the event has already started.
- Reject double-cancellation (cancelling a booking that is already cancelled).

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
## 🤖 My AI Usage

**Tools Used:** GitHub Copilot (VS Code).

**How I used it:**
- **TDD Acceleration:** I used Copilot to generate the initial Pytest boilerplate and mock payloads for complex edge cases (like concurrent booking attempts). This allowed me to focus my mental energy on the actual database constraints and business logic.
- **Refactoring:** I used Copilot to analyze my route handlers and extract the core booking logic into a dedicated `BookingService` class, adhering to the Single Responsibility Principle.
- **Debugging:** I used Copilot to troubleshoot a complex CORS configuration issue between Vercel and Render, and to diagnose SQLAlchemy transaction rollback behavior during failed bookings.
- **UI Development:** I used Copilot to scaffold the Tailwind CSS grid layouts and modal components, which I then customized heavily to create the custom dark-mode design system and event slideshow.

**Reflection on AI Impact:**
Using Copilot felt like pair-programming with a fast typist. It was incredibly helpful for generating repetitive boilerplate and comprehensive test cases. However, it required strict review. For example, when generating the transactional booking logic, I had to manually verify that SQLAlchemy correctly rolled back the seat deduction if the booking creation failed. I learned that AI is best used for syntax and structure, while architectural decisions, system design, and data integrity remain the developer's absolute responsibility.

*All raw prompt histories are saved in the `prompts/` directory at the root of this repository, exactly as exported.*.
