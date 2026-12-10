from uuid import uuid4

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, select
from sqlalchemy.orm import sessionmaker

from app.database import Base, get_db
from app.main import app
from app.models.user import User

TEST_DATABASE_URL = "sqlite:///./test.db"
engine = create_engine(TEST_DATABASE_URL, connect_args={"check_same_thread": False})
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


@pytest.fixture(autouse=True)
def setup_db():
    Base.metadata.create_all(bind=engine)
    yield
    Base.metadata.drop_all(bind=engine)


@pytest.fixture
def client():
    def override_get_db():
        db = TestingSessionLocal()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    yield TestClient(app)
    app.dependency_overrides.clear()


@pytest.fixture
def auth_headers(client):
    return _create_auth_headers(client, "user")


@pytest.fixture
def admin_auth_headers(client):
    return _create_auth_headers(client, "admin")


def _create_auth_headers(client, role):
    credentials = {
        "email": f"events-{uuid4().hex}@example.com",
        "password": "Strong-test-password-123!",
    }
    register_response = client.post("/api/auth/register", json=credentials)
    assert register_response.status_code == 201

    with TestingSessionLocal() as db:
        user = db.scalar(select(User).where(User.email == credentials["email"]))
        assert user is not None
        user.role = role
        db.commit()

    login_response = client.post("/api/auth/login", json=credentials)
    assert login_response.status_code == 200
    token = login_response.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}
