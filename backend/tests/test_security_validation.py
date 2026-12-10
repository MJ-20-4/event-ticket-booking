from datetime import datetime, timedelta, timezone
from uuid import uuid4

from jose import jwt

from app.core.security import (
    ACCESS_TOKEN_EXPIRE_MINUTES,
    ALGORITHM,
    SECRET_KEY,
    create_access_token,
)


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


def test_creating_event_with_negative_seats_returns_unprocessable_entity(
    client, admin_auth_headers
):
    response = client.post(
        "/api/events",
        json=_event_payload(seats_available=-1),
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
    validation_error = response.json()["detail"][0]
    assert validation_error["loc"] == ["body", "tickets"]
    assert "greater than or equal to 1" in validation_error["msg"]


def test_access_token_expires_after_configured_interval():
    issued_at = datetime.now(timezone.utc)
    token = create_access_token("expiry-test@example.com", "user")

    claims = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
    expires_at = datetime.fromtimestamp(claims["exp"], timezone.utc)

    assert timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES) - timedelta(
        seconds=2
    ) <= expires_at - issued_at <= timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
