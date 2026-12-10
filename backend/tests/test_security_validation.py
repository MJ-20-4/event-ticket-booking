from datetime import datetime, timedelta, timezone
from uuid import uuid4


def _event_payload(**overrides):
    payload = {
        "code": f"VALIDATION-{uuid4().hex[:12]}",
        "name": "Validation test event",
        "venue": "Test Hall",
        "category": "concert",
        "starts_at": (datetime.now(timezone.utc) + timedelta(days=30)).isoformat(),
        "ticket_price": 45.50,
        "seats_available": 10,
    }
    payload.update(overrides)
    return payload


def test_registering_with_weak_password_returns_unprocessable_entity(client):
    response = client.post(
        "/api/auth/register",
        json={
            "email": f"weak-password-{uuid4().hex}@example.com",
            "password": "123",
        },
    )

    assert response.status_code == 422


def test_registering_with_invalid_email_returns_unprocessable_entity(client):
    response = client.post(
        "/api/auth/register",
        json={"email": "notanemail", "password": "Strong-test-password-123!"},
    )

    assert response.status_code == 422


def test_creating_event_with_negative_price_returns_unprocessable_entity(
    client, admin_auth_headers
):
    response = client.post(
        "/api/events",
        json=_event_payload(ticket_price=-1),
        headers=admin_auth_headers,
    )

    assert response.status_code == 422


def test_booking_with_negative_ticket_count_returns_unprocessable_entity(
    client, auth_headers, admin_auth_headers
):
    event_response = client.post(
        "/api/events",
        json=_event_payload(),
        headers=admin_auth_headers,
    )
    assert event_response.status_code == 201
    event_id = event_response.json()["id"]

    response = client.post(
        f"/api/events/{event_id}/book",
        json={"tickets": -1},
        headers=auth_headers,
    )

    assert response.status_code == 422
