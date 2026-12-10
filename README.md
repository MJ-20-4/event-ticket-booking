# Event Ticket Booking

A full-stack event booking app with a React and Tailwind frontend and a FastAPI
backend.

## Features

- Browse and search upcoming events.
- Book tickets and manage bookings, including cancellations.
- Administer events, update details, delete events, and add seats.

## QA test report

The browser QA flow used an event named **Incubyte Test Event** with 10 seats:

1. Booked 2 tickets; availability dropped from 10 to 8.
2. Cancelled the booking; its status changed to `cancelled` and the 2 seats
   were restored.
3. Added 5 seats; availability increased from 10 to 15.

The final count is 15 because cancellation restores the booked seats before
the additional seats are added.

## Screenshots

### Home page

![Home page](./screenshots/home.png)

### Booking modal

![Booking modal](./screenshots/booking-modal.png)

### My bookings

![My bookings](./screenshots/my-bookings.png)

### Admin dashboard

![Admin dashboard](./screenshots/admin-dashboard.png)

## Run locally

Start the backend:

```bash
cd backend
python -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
uvicorn app.main:app --reload
```

In another terminal, start the frontend:

```bash
cd frontend
npm install
npm run dev
```

The API documentation is available at [http://localhost:8000/docs](http://localhost:8000/docs).
