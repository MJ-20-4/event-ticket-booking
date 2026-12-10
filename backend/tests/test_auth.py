from uuid import uuid4


def _credentials():
    return {
        "email": f"auth-{uuid4().hex}@example.com",
        "password": "Strong-test-password-123!",
    }


def _register(client, credentials):
    return client.post("/api/auth/register", json=credentials)


def test_register_returns_user_without_password(client):
    credentials = _credentials()

    response = _register(client, credentials)

    assert response.status_code == 201
    user = response.json()
    assert user["email"] == credentials["email"]
    assert "id" in user
    assert "password" not in user


def test_registering_same_email_returns_conflict(client):
    credentials = _credentials()
    first_response = _register(client, credentials)
    assert first_response.status_code == 201

    response = _register(client, credentials)

    assert response.status_code == 409
    error = response.json()
    assert isinstance(error, dict)
    assert any(isinstance(value, str) and value.strip() for value in error.values())


def test_login_with_correct_credentials_returns_jwt(client):
    credentials = _credentials()
    _register(client, credentials)

    response = client.post("/api/auth/login", json=credentials)

    assert response.status_code == 200
    token = response.json()["access_token"]
    assert isinstance(token, str)
    assert len(token.split(".")) == 3


def test_login_with_wrong_password_returns_unauthorized(client):
    credentials = _credentials()
    register_response = _register(client, credentials)
    assert register_response.status_code == 201

    response = client.post(
        "/api/auth/login",
        json={"email": credentials["email"], "password": "incorrect-password"},
    )

    assert response.status_code == 401


def test_me_returns_user_with_valid_bearer_token(client):
    credentials = _credentials()
    register_response = _register(client, credentials)
    assert register_response.status_code == 201
    login_response = client.post("/api/auth/login", json=credentials)
    assert login_response.status_code == 200
    token = login_response.json()["access_token"]

    response = client.get(
        "/api/auth/me",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 200
    user = response.json()
    assert user["email"] == credentials["email"]
    assert "id" in user
    assert "password" not in user


def test_me_without_token_returns_unauthorized(client):
    response = client.get("/api/auth/me")

    assert response.status_code == 401


def test_auth_endpoint_allows_local_frontend_preflight(client):
    response = client.options(
        "/api/auth/register",
        headers={
            "Origin": "http://localhost:5173",
            "Access-Control-Request-Method": "POST",
            "Access-Control-Request-Headers": "content-type",
        },
    )

    assert response.status_code == 200
    assert response.headers["access-control-allow-origin"] == "http://localhost:5173"
