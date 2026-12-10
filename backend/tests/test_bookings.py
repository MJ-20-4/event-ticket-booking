from datetime import datetime, timedelta, timezone
from uuid import uuid4

import pytest


def _event_payload(**overrides):
    payload = {
        "code": f"BOOK-{uuid4().hex[:12]}",
        "name": "Booking test event",
        "venue": "Test Hall",
        "category": "concert",
        "starts_at": (datetime.now(timezone.utc) + timedelta(days=30)).isoformat(),
        "ticket_price": 45.50,
        "seats_available": 10,
    }
    payload.update(overrides)
    return payload


def _create_event(client, admin_auth_headers, **overrides):
    response = client.post(
        "/api/events",
        json=_event_payload(**overrides),
        headers=admin_auth_headers,
    )
    assert response.status_code == 201
    return response.json()


def _create_user_auth_headers(client):
    credentials = {
        "email": f"booking-{uuid4().hex}@example.com",
        "password": "Strong-test-password-123!",
    }
    register_response = client.post("/api/auth/register", json=credentials)
    assert register_response.status_code == 201
    login_response = client.post("/api/auth/login", json=credentials)
    assert login_response.status_code == 200
    return {
        "Authorization": f"Bearer {login_response.json()['access_token']}"
    }


def _get_event(client, event_id):
    response = client.get("/api/events")
    assert response.status_code == 200
    return next(event for event in response.json() if event["id"] == event_id)


def test_booking_reduces_available_seats_and_returns_confirmed_booking(
    client, auth_headers, admin_auth_headers
):
    event = _create_event(client, admin_auth_headers)

    response = client.post(
        f"/api/events/{event['id']}/book",
        json={"tickets": 2},
        headers=auth_headers,
    )

    assert response.status_code == 201
    booking = response.json()
    assert booking["id"]
    assert booking["tickets"] == 2
    assert booking["total_price"] == 91.0
    assert booking["status"] == "confirmed"
    assert _get_event(client, event["id"])["seats_available"] == 8


@pytest.mark.parametrize("tickets", [0, -1])
def test_booking_non_positive_ticket_count_returns_unprocessable_entity_without_changing_seats(
    client, auth_headers, admin_auth_headers, tickets
):
    event = _create_event(client, admin_auth_headers)

    response = client.post(
        f"/api/events/{event['id']}/book",
        json={"tickets": tickets},
        headers=auth_headers,
    )

    assert response.status_code == 422
    assert _get_event(client, event["id"])["seats_available"] == 10


def test_booking_more_tickets_than_available_returns_bad_request_without_changing_seats(
    client, auth_headers, admin_auth_headers
):
    event = _create_event(client, admin_auth_headers, seats_available=1)

    response = client.post(
        f"/api/events/{event['id']}/book",
        json={"tickets": 2},
        headers=auth_headers,
    )

    assert response.status_code == 400
    assert _get_event(client, event["id"])["seats_available"] == 1


def test_booking_event_that_has_already_passed_returns_bad_request(
    client, auth_headers, admin_auth_headers
):
    event = _create_event(
        client,
        admin_auth_headers,
        starts_at=(datetime.now(timezone.utc) - timedelta(days=1)).isoformat(),
    )

    response = client.post(
        f"/api/events/{event['id']}/book",
        json={"tickets": 1},
        headers=auth_headers,
    )

    assert response.status_code == 400


def test_booking_total_price_is_ticket_price_snapshot(
    client, auth_headers, admin_auth_headers
):
    event = _create_event(client, admin_auth_headers, ticket_price=25.75)
    booking_response = client.post(
        f"/api/events/{event['id']}/book",
        json={"tickets": 3},
        headers=auth_headers,
    )
    assert booking_response.status_code == 201

    update_response = client.put(
        f"/api/events/{event['id']}",
        json={"ticket_price": 40.00},
        headers=admin_auth_headers,
    )

    assert update_response.status_code == 200
    assert booking_response.json()["total_price"] == 77.25


def test_admin_can_add_event_seats(client, admin_auth_headers):
    event = _create_event(client, admin_auth_headers)

    response = client.post(
        f"/api/events/{event['id']}/add-seats",
        json={"seats": 50},
        headers=admin_auth_headers,
    )

    assert response.status_code == 200
    assert _get_event(client, event["id"])["seats_available"] == 60


def test_non_admin_cannot_add_event_seats(
    client, auth_headers, admin_auth_headers
):
    event = _create_event(client, admin_auth_headers)

    response = client.post(
        f"/api/events/{event['id']}/add-seats",
        json={"seats": 50},
        headers=auth_headers,
    )

    assert response.status_code == 403


def test_get_my_bookings_returns_only_current_users_bookings(
    client, auth_headers, admin_auth_headers
):
    event = _create_event(client, admin_auth_headers)
    other_user_headers = _create_user_auth_headers(client)
    first_booking_response = client.post(
        f"/api/events/{event['id']}/book",
        json={"tickets": 1},
        headers=auth_headers,
    )
    second_booking_response = client.post(
        f"/api/events/{event['id']}/book",
        json={"tickets": 1},
        headers=other_user_headers,
    )
    assert first_booking_response.status_code == 201
    assert second_booking_response.status_code == 201

    response = client.get("/api/bookings/me", headers=auth_headers)

    assert response.status_code == 200
    booking_ids = {booking["id"] for booking in response.json()}
    assert booking_ids == {first_booking_response.json()["id"]}
    booking = response.json()[0]
    assert booking["event"]["name"] == "Booking test event"
    assert booking["event"]["starts_at"].endswith("Z")


def test_booking_owner_can_cancel_before_event_and_seats_are_restored(
    client, auth_headers, admin_auth_headers
):
    event = _create_event(client, admin_auth_headers)
    booking_response = client.post(
        f"/api/events/{event['id']}/book",
        json={"tickets": 2},
        headers=auth_headers,
    )
    assert booking_response.status_code == 201
    booking_id = booking_response.json()["id"]
    assert _get_event(client, event["id"])["seats_available"] == 8

    response = client.post(
        f"/api/bookings/{booking_id}/cancel",
        headers=auth_headers,
    )

    assert response.status_code == 200
    assert response.json()["status"] == "cancelled"
    assert _get_event(client, event["id"])["seats_available"] == 10


def test_cannot_cancel_another_users_booking(
    client, auth_headers, admin_auth_headers
):
    event = _create_event(client, admin_auth_headers)
    booking_response = client.post(
        f"/api/events/{event['id']}/book",
        json={"tickets": 1},
        headers=auth_headers,
    )
    assert booking_response.status_code == 201
    other_user_headers = _create_user_auth_headers(client)

    response = client.post(
        f"/api/bookings/{booking_response.json()['id']}/cancel",
        headers=other_user_headers,
    )

    assert response.status_code == 403


def test_cannot_cancel_booking_twice(client, auth_headers, admin_auth_headers):
    event = _create_event(client, admin_auth_headers)
    booking_response = client.post(
        f"/api/events/{event['id']}/book",
        json={"tickets": 1},
        headers=auth_headers,
    )
    assert booking_response.status_code == 201
    cancel_url = f"/api/bookings/{booking_response.json()['id']}/cancel"
    first_cancel_response = client.post(cancel_url, headers=auth_headers)
    assert first_cancel_response.status_code == 200

    response = client.post(cancel_url, headers=auth_headers)

    assert response.status_code == 400


def test_cannot_cancel_booking_after_event_has_started(
    client, auth_headers, admin_auth_headers
):
    event = _create_event(client, admin_auth_headers)
    booking_response = client.post(
        f"/api/events/{event['id']}/book",
        json={"tickets": 1},
        headers=auth_headers,
    )
    assert booking_response.status_code == 201
    update_response = client.put(
        f"/api/events/{event['id']}",
        json={
            "starts_at": (datetime.now(timezone.utc) - timedelta(minutes=1)).isoformat()
        },
        headers=admin_auth_headers,
    )
    assert update_response.status_code == 200

    response = client.post(
        f"/api/bookings/{booking_response.json()['id']}/cancel",
        headers=auth_headers,
    )

    assert response.status_code == 400
