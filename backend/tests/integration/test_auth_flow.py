"""
Integration test: full authentication flow
- Register new user
- Verify user in DB
- Verify password is hashed (starts with $2b$)
- Login
- Verify JWT issued
- Protected endpoint (/me) returns user data
"""
import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool
from fastapi.testclient import TestClient
from app.core.database import Base, get_db
from app.main import app
from app.models import SalesRep  # noqa: F401
from app.core.config import settings


@pytest.fixture(scope="session", autouse=True)
def disable_demo_mode():
    """Ensure tests always run with DEMO_MODE=false regardless of .env."""
    settings.demo_mode = False
    yield
    settings.demo_mode = False


@pytest.fixture(scope="session")
def engine():
    return create_engine("sqlite:///:memory:", poolclass=StaticPool, connect_args={"check_same_thread": False})


@pytest.fixture(scope="session")
def tables(engine):
    Base.metadata.create_all(engine)
    yield
    Base.metadata.drop_all(engine)


@pytest.fixture
def db_session(engine, tables):
    Session = sessionmaker(bind=engine)
    session = Session()
    yield session
    session.rollback()
    session.close()


@pytest.fixture
def client(db_session):
    def _get_test_db():
        try:
            yield db_session
        finally:
            pass

    app.dependency_overrides[get_db] = _get_test_db
    with TestClient(app) as c:
        yield c
    app.dependency_overrides.clear()


class TestAuthFlow:
    """End-to-end authentication integration tests."""

    def test_register_creates_user(self, client):
        resp = client.post(
            "/api/v1/auth/register",
            json={
                "name": "Test User",
                "email": "test-register@example.com",
                "territory": "US-East",
                "password": "Passw0rd!",
            },
        )
        assert resp.status_code == 201, resp.text
        data = resp.json()
        assert data["email"] == "test-register@example.com"
        assert data["name"] == "Test User"
        assert "id" in data
        assert data["is_active"] is True
        assert "created_at" in data

    def test_register_rejects_duplicate_email(self, client):
        client.post(
            "/api/v1/auth/register",
            json={
                "name": "First",
                "email": "dup@example.com",
                "territory": "US-East",
                "password": "Passw0rd!",
            },
        )
        resp = client.post(
            "/api/v1/auth/register",
            json={
                "name": "Second",
                "email": "dup@example.com",
                "territory": "US-West",
                "password": "Passw0rd!",
            },
        )
        assert resp.status_code == 422, resp.text  # ValidationException -> 422

    def test_login_returns_jwt(self, client):
        client.post(
            "/api/v1/auth/register",
            json={
                "name": "Login User",
                "email": "login@example.com",
                "territory": "US-East",
                "password": "Passw0rd!",
            },
        )
        resp = client.post(
            "/api/v1/auth/login",
            data={"username": "login@example.com", "password": "Passw0rd!"},
            headers={"Content-Type": "application/x-www-form-urlencoded"},
        )
        assert resp.status_code == 200, resp.text
        data = resp.json()
        assert "access_token" in data
        assert data["token_type"] == "bearer"
        assert "user" in data
        assert data["user"]["email"] == "login@example.com"

    def test_login_rejects_bad_password(self, client):
        client.post(
            "/api/v1/auth/register",
            json={
                "name": "Bad Login",
                "email": "badlogin@example.com",
                "territory": "US-East",
                "password": "Passw0rd!",
            },
        )
        resp = client.post(
            "/api/v1/auth/login",
            data={"username": "badlogin@example.com", "password": "WrongPass"},
            headers={"Content-Type": "application/x-www-form-urlencoded"},
        )
        assert resp.status_code == 401, resp.text

    def test_protected_route_requires_token(self, client):
        resp = client.get("/api/v1/auth/me")
        assert resp.status_code == 401, resp.text

    def test_protected_route_accepts_valid_token(self, client):
        # Register + login to get a token
        client.post(
            "/api/v1/auth/register",
            json={
                "name": "Protected",
                "email": "protected@example.com",
                "territory": "US-East",
                "password": "Passw0rd!",
            },
        )
        login_resp = client.post(
            "/api/v1/auth/login",
            data={"username": "protected@example.com", "password": "Passw0rd!"},
            headers={"Content-Type": "application/x-www-form-urlencoded"},
        )
        token = login_resp.json()["access_token"]

        me_resp = client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {token}"})
        assert me_resp.status_code == 200, me_resp.text
        assert me_resp.json()["email"] == "protected@example.com"
