from datetime import datetime, timezone

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import select

from app.main import app
from app.models import Event, User

client = TestClient(app)


def run_seed(test_database, email="admin@example.com", password="adminpass1"):
    from app import seed

    with test_database() as db:
        seed.seed_database(db, email, password)


def all_users(test_database):
    with test_database() as db:
        return list(db.scalars(select(User)))


def all_events(test_database):
    with test_database() as db:
        return list(db.scalars(select(Event)))


def login(email, password):
    return client.post("/api/auth/login", json={"email": email, "password": password})


def test_seed_creates_an_admin_who_can_log_in(test_database):
    run_seed(test_database)

    response = login("admin@example.com", "adminpass1")

    assert response.status_code == 200
    assert response.json()["role"] == "admin"


def test_seed_saves_the_admin_email_in_lowercase(test_database):
    run_seed(test_database, email="Admin@Example.COM")

    assert [user.email for user in all_users(test_database)] == ["admin@example.com"]


def test_seed_makes_an_existing_user_admin_without_changing_the_password(test_database):
    client.post(
        "/api/auth/register", json={"email": "admin@example.com", "password": "secret123"}
    )

    run_seed(test_database, password="adminpass1")

    users = all_users(test_database)
    assert len(users) == 1
    assert users[0].role == "admin"
    assert login("admin@example.com", "secret123").status_code == 200
    assert login("admin@example.com", "adminpass1").status_code == 401


def test_seed_adds_six_future_demo_events_in_every_category(test_database):
    run_seed(test_database)

    events = all_events(test_database)

    assert len(events) == 6
    assert {event.category for event in events} == {"concert", "conference", "sports", "theatre"}
    assert all(event.starts_at > datetime.now(timezone.utc) for event in events)
    assert any(event.price == 0 for event in events)
    assert any(event.seats_available <= 5 for event in events)


def test_running_the_seed_twice_adds_nothing_new(test_database):
    run_seed(test_database)
    run_seed(test_database)

    assert len(all_users(test_database)) == 1
    assert len(all_events(test_database)) == 6


def test_seed_skips_a_demo_event_that_already_exists(test_database):
    run_seed(test_database)
    with test_database() as db:
        event = db.scalars(select(Event)).first()
        event.name = "Changed by hand"
        db.commit()

    run_seed(test_database)

    names = [event.name for event in all_events(test_database)]
    assert len(names) == 6
    assert "Changed by hand" in names


def test_seed_stops_with_a_plain_message_when_settings_are_missing(monkeypatch):
    from app import seed

    monkeypatch.delenv("ADMIN_EMAIL", raising=False)
    monkeypatch.delenv("ADMIN_PASSWORD", raising=False)

    with pytest.raises(seed.SeedError) as error:
        seed.read_admin_settings()

    assert "ADMIN_EMAIL" in str(error.value)
    assert "ADMIN_PASSWORD" in str(error.value)


@pytest.mark.parametrize("password", ["short", "\u00e9" * 37], ids=["too short", "over 72 bytes"])
def test_seed_rejects_a_bad_admin_password_and_creates_nothing(test_database, password):
    from app import seed

    with test_database() as db:
        with pytest.raises(seed.SeedError):
            seed.seed_database(db, "admin@example.com", password)

    assert all_users(test_database) == []
    assert all_events(test_database) == []
