from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone
from threading import Barrier

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import select

from app import models
from app.main import app

client = TestClient(app)


@pytest.fixture
def user_headers():
    account = {"email": "buyer@example.com", "password": "secret123"}
    client.post("/api/auth/register", json=account)
    token = client.post("/api/auth/login", json=account).json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


def insert_event(test_database, seats=100, starts_in_days=30):
    """Save an event directly in the database and return its id."""
    with test_database() as db:
        event = models.Event(
            code="ROCK01",
            name="Rock Night",
            venue="City Hall",
            category="concert",
            starts_at=datetime.now(timezone.utc) + timedelta(days=starts_in_days),
            price=500,
            seats_available=seats,
        )
        db.add(event)
        db.commit()
        return event.id


def seats_left(test_database, event_id):
    with test_database() as db:
        return db.get(models.Event, event_id).seats_available


def book(event_id, headers, body):
    return client.post(f"/api/events/{event_id}/book", json=body, headers=headers)


def test_booking_needs_login(test_database):
    event_id = insert_event(test_database)

    response = book(event_id, {}, {"tickets": 2})

    assert response.status_code == 401


def test_booking_reduces_seats(test_database, user_headers):
    event_id = insert_event(test_database)

    response = book(event_id, user_headers, {"tickets": 2})

    assert response.status_code == 201
    booking = response.json()
    assert booking["event_id"] == event_id
    assert booking["tickets"] == 2
    assert booking["total_price"] == 1000
    assert booking["status"] == "confirmed"
    assert booking["booked_at"]
    assert seats_left(test_database, event_id) == 98


def test_booking_is_stored_and_keeps_its_price(test_database, user_headers):
    event_id = insert_event(test_database)
    book(event_id, user_headers, {"tickets": 2})

    with test_database() as db:
        db.get(models.Event, event_id).price = 900
        db.commit()
        stored = db.scalars(select(models.Booking)).one()
        buyer = db.scalars(select(models.User)).one()

        assert stored.user_id == buyer.id
        assert stored.event_id == event_id
        assert stored.total_price == 1000


@pytest.mark.parametrize(
    "body",
    [
        {"tickets": 0},
        {"tickets": -1},
        {"tickets": 2.5},
        {"tickets": "2"},
        {"tickets": True},
        {"tickets": None},
        {},
    ],
)
def test_invalid_ticket_count_is_rejected(test_database, user_headers, body):
    event_id = insert_event(test_database)

    response = book(event_id, user_headers, body)

    assert response.status_code == 422
    assert seats_left(test_database, event_id) == 100


def test_cannot_book_more_than_available(test_database, user_headers):
    event_id = insert_event(test_database, seats=3)

    response = book(event_id, user_headers, {"tickets": 4})

    assert response.status_code == 409
    assert seats_left(test_database, event_id) == 3


def test_can_book_all_remaining_seats(test_database, user_headers):
    event_id = insert_event(test_database, seats=3)

    response = book(event_id, user_headers, {"tickets": 3})

    assert response.status_code == 201
    assert seats_left(test_database, event_id) == 0


def test_same_user_can_book_twice(test_database, user_headers):
    event_id = insert_event(test_database)

    first = book(event_id, user_headers, {"tickets": 1})
    second = book(event_id, user_headers, {"tickets": 2})

    assert first.status_code == 201
    assert second.status_code == 201
    assert seats_left(test_database, event_id) == 97


def test_cannot_book_a_started_event(test_database, user_headers):
    event_id = insert_event(test_database, starts_in_days=-1)

    response = book(event_id, user_headers, {"tickets": 1})

    assert response.status_code == 400
    assert seats_left(test_database, event_id) == 100


def test_cannot_book_an_unknown_event(user_headers):
    response = book(999, user_headers, {"tickets": 1})

    assert response.status_code == 404
    assert response.json()["detail"] == "Event not found"


def test_simultaneous_bookings_never_oversell(test_database, user_headers):
    event_id = insert_event(test_database, seats=5)
    buyers = 10
    # The barrier holds every thread until all are ready, so they start together.
    start_together = Barrier(buyers)

    def try_to_book(_):
        start_together.wait()
        return book(event_id, user_headers, {"tickets": 1}).status_code

    with ThreadPoolExecutor(max_workers=buyers) as pool:
        results = list(pool.map(try_to_book, range(buyers)))

    assert results.count(201) == 5
    assert results.count(409) == 5
    assert seats_left(test_database, event_id) == 0


@pytest.fixture
def admin_headers(test_database):
    account = {"email": "admin@example.com", "password": "secret123"}
    client.post("/api/auth/register", json=account)
    with test_database() as db:
        query = select(models.User).where(models.User.email == account["email"])
        db.scalars(query).one().role = "admin"
        db.commit()
    token = client.post("/api/auth/login", json=account).json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


@pytest.mark.parametrize("status", ["confirmed", "cancelled"])
def test_event_with_bookings_cannot_be_deleted(
    test_database, user_headers, admin_headers, status
):
    event_id = insert_event(test_database)
    book(event_id, user_headers, {"tickets": 1})
    with test_database() as db:
        db.scalars(select(models.Booking)).one().status = status
        db.commit()

    response = client.delete(f"/api/events/{event_id}", headers=admin_headers)

    assert response.status_code == 409
    assert response.json()["detail"] == "An event with bookings cannot be deleted"
    assert seats_left(test_database, event_id) == 99


@pytest.fixture
def other_headers():
    account = {"email": "other@example.com", "password": "secret123"}
    client.post("/api/auth/register", json=account)
    token = client.post("/api/auth/login", json=account).json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


def cancel(booking_id, headers):
    return client.post(f"/api/bookings/{booking_id}/cancel", headers=headers)


def booking_status(test_database, booking_id):
    with test_database() as db:
        return db.get(models.Booking, booking_id).status


def test_cancelling_needs_login():
    response = cancel(1, {})

    assert response.status_code == 401


def test_cancelling_returns_the_seats(test_database, user_headers):
    event_id = insert_event(test_database)
    booking_id = book(event_id, user_headers, {"tickets": 2}).json()["id"]

    response = cancel(booking_id, user_headers)

    assert response.status_code == 200
    assert response.json()["status"] == "cancelled"
    assert booking_status(test_database, booking_id) == "cancelled"
    assert seats_left(test_database, event_id) == 100


def test_cannot_cancel_an_unknown_booking(user_headers):
    response = cancel(999, user_headers)

    assert response.status_code == 404
    assert response.json()["detail"] == (
        "We could not find this booking. Please check your bookings list and try again."
    )


def test_cannot_cancel_someone_elses_booking(test_database, user_headers, other_headers):
    event_id = insert_event(test_database)
    booking_id = book(event_id, user_headers, {"tickets": 2}).json()["id"]

    response = cancel(booking_id, other_headers)

    assert response.status_code == 403
    assert response.json()["detail"] == "You can only cancel your own bookings."
    assert booking_status(test_database, booking_id) == "confirmed"
    assert seats_left(test_database, event_id) == 98


def test_admin_cannot_cancel_someone_elses_booking(
    test_database, user_headers, admin_headers
):
    event_id = insert_event(test_database)
    booking_id = book(event_id, user_headers, {"tickets": 2}).json()["id"]

    response = cancel(booking_id, admin_headers)

    assert response.status_code == 403
    assert booking_status(test_database, booking_id) == "confirmed"


def test_cannot_cancel_after_the_event_started(test_database, user_headers):
    event_id = insert_event(test_database)
    booking_id = book(event_id, user_headers, {"tickets": 2}).json()["id"]
    with test_database() as db:
        started = datetime.now(timezone.utc) - timedelta(hours=1)
        db.get(models.Event, event_id).starts_at = started
        db.commit()

    response = cancel(booking_id, user_headers)

    assert response.status_code == 400
    assert response.json()["detail"] == (
        "This event has already started, so the booking can no longer be cancelled."
    )
    assert booking_status(test_database, booking_id) == "confirmed"
    assert seats_left(test_database, event_id) == 98


def test_cannot_cancel_twice(test_database, user_headers):
    event_id = insert_event(test_database)
    booking_id = book(event_id, user_headers, {"tickets": 2}).json()["id"]
    cancel(booking_id, user_headers)

    second = cancel(booking_id, user_headers)

    assert second.status_code == 409
    assert second.json()["detail"] == "This booking is already cancelled."
    # The seats came back once, not twice.
    assert seats_left(test_database, event_id) == 100


def test_simultaneous_cancels_return_seats_once(test_database, user_headers):
    event_id = insert_event(test_database)
    booking_id = book(event_id, user_headers, {"tickets": 2}).json()["id"]
    clicks = 10
    # The barrier holds every thread until all are ready, so they start together.
    start_together = Barrier(clicks)

    def try_to_cancel(_):
        start_together.wait()
        return cancel(booking_id, user_headers).status_code

    with ThreadPoolExecutor(max_workers=clicks) as pool:
        results = list(pool.map(try_to_cancel, range(clicks)))

    assert results.count(200) == 1
    assert results.count(409) == clicks - 1
    assert seats_left(test_database, event_id) == 100


def add_seats(event_id, headers, body):
    return client.post(f"/api/events/{event_id}/add-seats", json=body, headers=headers)


def test_adding_seats_needs_login(test_database):
    event_id = insert_event(test_database)

    response = add_seats(event_id, {}, {"seats": 50})

    assert response.status_code == 401


def test_normal_user_cannot_add_seats(test_database, user_headers):
    event_id = insert_event(test_database)

    response = add_seats(event_id, user_headers, {"seats": 50})

    assert response.status_code == 403
    assert seats_left(test_database, event_id) == 100


def test_admin_can_add_seats(test_database, admin_headers):
    event_id = insert_event(test_database)

    response = add_seats(event_id, admin_headers, {"seats": 50})

    assert response.status_code == 200
    assert response.json()["seats_available"] == 150
    assert seats_left(test_database, event_id) == 150


@pytest.mark.parametrize(
    "body",
    [
        {"seats": 0},
        {"seats": -5},
        {"seats": 2.5},
        {"seats": "50"},
        {"seats": True},
        {"seats": None},
        {},
    ],
)
def test_invalid_seat_count_is_rejected(test_database, admin_headers, body):
    event_id = insert_event(test_database)

    response = add_seats(event_id, admin_headers, body)

    assert response.status_code == 422
    assert seats_left(test_database, event_id) == 100


def test_cannot_add_seats_to_an_unknown_event(admin_headers):
    response = add_seats(999, admin_headers, {"seats": 50})

    assert response.status_code == 404
    assert response.json()["detail"] == "Event not found"


def test_cannot_add_seats_after_the_event_started(test_database, admin_headers):
    event_id = insert_event(test_database, starts_in_days=-1)

    response = add_seats(event_id, admin_headers, {"seats": 50})

    assert response.status_code == 400
    assert response.json()["detail"] == (
        "This event has already started, so seats can no longer be added."
    )
    assert seats_left(test_database, event_id) == 100


def test_simultaneous_seat_additions_all_count(test_database, admin_headers):
    event_id = insert_event(test_database, seats=0)
    admins = 10
    # The barrier holds every thread until all are ready, so they start together.
    start_together = Barrier(admins)

    def try_to_add(_):
        start_together.wait()
        return add_seats(event_id, admin_headers, {"seats": 5}).status_code

    with ThreadPoolExecutor(max_workers=admins) as pool:
        results = list(pool.map(try_to_add, range(admins)))

    assert results.count(200) == admins
    assert seats_left(test_database, event_id) == 50


def my_bookings(headers=None):
    return client.get("/api/bookings/me", headers=headers)


def test_my_bookings_needs_login():
    response = my_bookings()

    assert response.status_code == 401
    assert response.json()["detail"] == "Please log in again"


def test_my_bookings_is_empty_for_a_new_user(user_headers):
    response = my_bookings(user_headers)

    assert response.status_code == 200
    assert response.json() == []


def test_my_bookings_shows_booking_and_event_details(test_database, user_headers):
    event_id = insert_event(test_database)
    booked = book(event_id, user_headers, {"tickets": 2}).json()

    response = my_bookings(user_headers)

    assert response.status_code == 200
    items = response.json()
    assert len(items) == 1
    item = items[0]
    assert set(item) == {
        "id", "event_id", "event_name", "venue", "starts_at",
        "tickets", "total_price", "booked_at", "status",
    }
    assert item["id"] == booked["id"]
    assert item["event_id"] == event_id
    assert item["event_name"] == "Rock Night"
    assert item["venue"] == "City Hall"
    assert item["tickets"] == 2
    assert item["total_price"] == 1000
    assert item["status"] == "confirmed"


def test_my_bookings_shows_only_my_own_bookings(test_database, user_headers, other_headers):
    event_id = insert_event(test_database)
    mine = book(event_id, user_headers, {"tickets": 1}).json()
    theirs = book(event_id, other_headers, {"tickets": 3}).json()

    my_ids = [item["id"] for item in my_bookings(user_headers).json()]
    their_ids = [item["id"] for item in my_bookings(other_headers).json()]

    assert my_ids == [mine["id"]]
    assert their_ids == [theirs["id"]]


def test_my_bookings_newest_first(test_database, user_headers):
    event_id = insert_event(test_database)
    first = book(event_id, user_headers, {"tickets": 1}).json()
    second = book(event_id, user_headers, {"tickets": 3}).json()

    ids = [item["id"] for item in my_bookings(user_headers).json()]

    assert ids == [second["id"], first["id"]]


def test_my_bookings_includes_cancelled_bookings(test_database, user_headers):
    event_id = insert_event(test_database)
    booked = book(event_id, user_headers, {"tickets": 2}).json()
    cancel(booked["id"], user_headers)

    items = my_bookings(user_headers).json()

    assert len(items) == 1
    assert items[0]["id"] == booked["id"]
    assert items[0]["status"] == "cancelled"


def test_token_of_a_deleted_user_is_rejected(test_database, user_headers):
    from app.models import User

    # The token is still valid, but the account behind it is gone.
    with test_database() as db:
        db.delete(db.scalars(select(User)).one())
        db.commit()

    response = my_bookings(user_headers)

    assert response.status_code == 401
    assert response.json()["detail"] == "Please log in again"
