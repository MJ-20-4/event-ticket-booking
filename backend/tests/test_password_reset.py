from datetime import datetime, timedelta
from uuid import uuid4

from app.api import auth as auth_api

RESET_PASSWORD_RESPONSE = {
    "message": "If an account exists for this email, reset instructions will be sent."
}


def _register_user(client):
    credentials = {
        "email": f"password-reset-{uuid4().hex}@example.com",
        "password": "Strong-test-password-123!",
    }
    response = client.post("/api/auth/register", json=credentials)
    assert response.status_code == 201
    return credentials


def _capture_reset_email(monkeypatch):
    sent_emails = []

    def capture(email, token):
        sent_emails.append({"email": email, "token": token})

    monkeypatch.setattr(
        auth_api,
        "send_password_reset_email",
        capture,
        raising=False,
    )
    return sent_emails


def test_forgot_password_sends_reset_token_for_registered_email(
    client, monkeypatch
):
    credentials = _register_user(client)
    sent_emails = _capture_reset_email(monkeypatch)

    response = client.post(
        "/api/auth/forgot-password",
        json={"email": credentials["email"]},
    )

    assert response.status_code == 200
    assert response.json() == RESET_PASSWORD_RESPONSE
    assert len(sent_emails) == 1
    assert sent_emails[0]["email"] == credentials["email"]
    assert sent_emails[0]["token"]
    assert sent_emails[0]["token"] not in response.text


def test_forgot_password_returns_generic_response_for_unknown_email(
    client, monkeypatch
):
    sent_emails = _capture_reset_email(monkeypatch)

    response = client.post(
        "/api/auth/forgot-password",
        json={"email": f"unknown-{uuid4().hex}@example.com"},
    )

    assert response.status_code == 200
    assert response.json() == RESET_PASSWORD_RESPONSE
    assert sent_emails == []


def test_reset_password_with_valid_token_updates_password(client, monkeypatch):
    credentials = _register_user(client)
    sent_emails = _capture_reset_email(monkeypatch)
    forgot_response = client.post(
        "/api/auth/forgot-password",
        json={"email": credentials["email"]},
    )
    assert forgot_response.status_code == 200
    assert sent_emails

    new_password = "New-strong-password-456!"
    response = client.post(
        "/api/auth/reset-password",
        json={
            "token": sent_emails[0]["token"],
            "new_password": new_password,
        },
    )

    assert response.status_code == 200

    login_response = client.post(
        "/api/auth/login",
        json={"email": credentials["email"], "password": new_password},
    )
    assert login_response.status_code == 200


def test_reset_password_with_invalid_token_returns_bad_request(client):
    response = client.post(
        "/api/auth/reset-password",
        json={
            "token": "invalid-reset-token",
            "new_password": "New-strong-password-456!",
        },
    )

    assert response.status_code == 400


def test_reset_password_with_expired_token_returns_bad_request(
    client, monkeypatch
):
    credentials = _register_user(client)
    sent_emails = _capture_reset_email(monkeypatch)
    forgot_response = client.post(
        "/api/auth/forgot-password",
        json={"email": credentials["email"]},
    )
    assert forgot_response.status_code == 200

    class FutureDateTime(datetime):
        @classmethod
        def now(cls, tz=None):
            return datetime.now(tz) + timedelta(minutes=16)

    monkeypatch.setattr(auth_api, "datetime", FutureDateTime)
    response = client.post(
        "/api/auth/reset-password",
        json={
            "token": sent_emails[0]["token"],
            "new_password": "New-strong-password-456!",
        },
    )

    assert response.status_code == 400
