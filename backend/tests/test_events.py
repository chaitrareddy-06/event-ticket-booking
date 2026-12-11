from datetime import datetime, timedelta, timezone

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import update

from app.main import app
from app.models import User

client = TestClient(app)


def login_headers(email):
    credentials = {"email": email, "password": "secret123"}
    client.post("/api/auth/register", json=credentials)
    token = client.post("/api/auth/login", json=credentials).json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture
def user_headers():
    return login_headers("user@example.com")


@pytest.fixture
def admin_headers(test_database):
    headers = login_headers("admin@example.com")
    # The API cannot create admins, so the test changes the role in the database.
    with test_database() as db:
        db.execute(update(User).where(User.email == "admin@example.com").values(role="admin"))
        db.commit()
    return headers


def event_data(**changes):
    next_month = datetime.now(timezone.utc) + timedelta(days=30)
    data = {
        "code": "ROCK01",
        "name": "Rock Night",
        "venue": "City Hall",
        "category": "concert",
        "starts_at": next_month.isoformat(),
        "price": 500,
        "seats_available": 100,
    }
    return {**data, **changes}


def create_event(headers=None, **changes):
    return client.post("/api/events", json=event_data(**changes), headers=headers)


def test_create_event_without_a_token_is_rejected():
    assert create_event().status_code == 401


def test_create_event_with_a_bad_token_is_rejected():
    headers = {"Authorization": "Bearer not-a-real-token"}

    assert create_event(headers).status_code == 401


def test_normal_user_cannot_create_an_event(user_headers):
    assert create_event(user_headers).status_code == 403


def test_admin_can_create_an_event(admin_headers):
    response = create_event(admin_headers, code="  rock01 ")

    assert response.status_code == 201
    body = response.json()
    assert body["id"]
    assert body["code"] == "ROCK01"
    assert body["seats_available"] == 100


def test_event_time_keeps_the_same_moment(admin_headers):
    sent = "2030-01-10T18:00:00+05:30"

    response = create_event(admin_headers, starts_at=sent)

    assert response.status_code == 201
    returned = datetime.fromisoformat(response.json()["starts_at"])
    assert returned == datetime.fromisoformat(sent)


def test_duplicate_event_code_is_rejected(admin_headers):
    create_event(admin_headers, code="ROCK01")

    response = create_event(admin_headers, code=" rock01 ")

    assert response.status_code == 409


def test_event_in_the_past_is_rejected(admin_headers):
    response = create_event(admin_headers, starts_at="2020-01-01T10:00:00Z")

    assert response.status_code == 400


def test_event_time_without_a_timezone_is_rejected(admin_headers):
    response = create_event(admin_headers, starts_at="2030-01-10T18:00:00")

    assert response.status_code == 422
    assert "timezone" in response.text


@pytest.mark.parametrize(
    "changes",
    [
        {"code": "   "},
        {"name": ""},
        {"venue": "   "},
        {"category": "party"},
        {"price": -1},
        {"price": 99.5},
        {"seats_available": 0},
        {"seats_available": 2.5},
    ],
)
def test_invalid_event_input_is_rejected(admin_headers, changes):
    assert create_event(admin_headers, **changes).status_code == 422
