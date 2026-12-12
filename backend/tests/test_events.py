from datetime import datetime, timedelta, timezone

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import update

from app.main import app
from app.models import Event, User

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


def days_from_now(days):
    return (datetime.now(timezone.utc) + timedelta(days=days)).isoformat()


def insert_event(test_database, **changes):
    """Save an event straight into the database, because the API cannot create past events."""
    data = event_data(**changes)
    data["starts_at"] = datetime.fromisoformat(data["starts_at"])
    with test_database() as db:
        event = Event(**data)
        db.add(event)
        db.commit()
        return event.id


def test_listing_events_needs_a_token():
    assert client.get("/api/events").status_code == 401


def test_list_shows_only_upcoming_events_soonest_first(test_database, user_headers):
    insert_event(test_database, code="LATER01", starts_at=days_from_now(20))
    insert_event(test_database, code="PAST01", starts_at=days_from_now(-1))
    insert_event(test_database, code="SOON01", starts_at=days_from_now(5))

    response = client.get("/api/events", headers=user_headers)

    assert response.status_code == 200
    assert [event["code"] for event in response.json()] == ["SOON01", "LATER01"]


def test_update_needs_a_token():
    assert client.put("/api/events/1", json=event_data()).status_code == 401


def test_normal_user_cannot_update_an_event(test_database, user_headers):
    event_id = insert_event(test_database)

    response = client.put(f"/api/events/{event_id}", json=event_data(), headers=user_headers)

    assert response.status_code == 403


def test_admin_updates_details_but_not_seats(test_database, admin_headers):
    event_id = insert_event(test_database)
    changes = event_data(name="Jazz Night", price=700, seats_available=999)

    response = client.put(f"/api/events/{event_id}", json=changes, headers=admin_headers)

    assert response.status_code == 200
    saved = client.get("/api/events", headers=admin_headers).json()[0]
    assert saved["name"] == "Jazz Night"
    assert saved["price"] == 700
    assert saved["seats_available"] == 100


def test_update_rejects_another_events_code(test_database, admin_headers):
    insert_event(test_database, code="TAKEN01")
    event_id = insert_event(test_database, code="ROCK01")

    response = client.put(
        f"/api/events/{event_id}", json=event_data(code="taken01"), headers=admin_headers
    )

    assert response.status_code == 409


def test_started_event_cannot_be_edited(test_database, admin_headers):
    event_id = insert_event(test_database, starts_at=days_from_now(-1))

    response = client.put(f"/api/events/{event_id}", json=event_data(), headers=admin_headers)

    assert response.status_code == 400


def test_update_rejects_a_past_date(test_database, admin_headers):
    event_id = insert_event(test_database)
    changes = event_data(starts_at=days_from_now(-1))

    response = client.put(f"/api/events/{event_id}", json=changes, headers=admin_headers)

    assert response.status_code == 400


def test_updating_an_unknown_event_is_404(admin_headers):
    response = client.put("/api/events/999", json=event_data(), headers=admin_headers)

    assert response.status_code == 404
    assert response.json()["detail"] == "Event not found"


@pytest.mark.parametrize(
    "changes",
    [{"name": "   "}, {"price": -1}, {"starts_at": "2030-01-01T10:00:00"}],
)
def test_update_rejects_invalid_input(test_database, admin_headers, changes):
    event_id = insert_event(test_database)

    response = client.put(
        f"/api/events/{event_id}", json=event_data(**changes), headers=admin_headers
    )

    assert response.status_code == 422


def test_delete_needs_a_token():
    assert client.delete("/api/events/1").status_code == 401


def test_normal_user_cannot_delete_an_event(test_database, user_headers):
    event_id = insert_event(test_database)

    response = client.delete(f"/api/events/{event_id}", headers=user_headers)

    assert response.status_code == 403


def test_admin_deletes_an_event(test_database, admin_headers):
    event_id = insert_event(test_database)

    response = client.delete(f"/api/events/{event_id}", headers=admin_headers)

    assert response.status_code == 204
    assert client.get("/api/events", headers=admin_headers).json() == []


def test_deleting_an_unknown_event_is_404(admin_headers):
    response = client.delete("/api/events/999", headers=admin_headers)

    assert response.status_code == 404
    assert response.json()["detail"] == "Event not found"


def search_codes(headers, **filters):
    response = client.get("/api/events/search", params=filters, headers=headers)
    assert response.status_code == 200
    return [event["code"] for event in response.json()]


def test_search_needs_a_token():
    assert client.get("/api/events/search").status_code == 401


def test_search_without_filters_shows_upcoming_events_soonest_first(test_database, user_headers):
    insert_event(test_database, code="LATER01", starts_at=days_from_now(20))
    insert_event(test_database, code="PAST01", starts_at=days_from_now(-1))
    insert_event(test_database, code="SOON01", starts_at=days_from_now(5))

    assert search_codes(user_headers) == ["SOON01", "LATER01"]


def test_search_by_part_of_the_name_ignoring_capitals(test_database, user_headers):
    insert_event(test_database, code="ROCK01", name="Rock Night")
    insert_event(test_database, code="JAZZ01", name="Jazz Evening")

    assert search_codes(user_headers, name="oCk") == ["ROCK01"]


def test_search_by_part_of_the_venue_ignoring_capitals(test_database, user_headers):
    insert_event(test_database, code="HALL01", venue="City Hall")
    insert_event(test_database, code="PARK01", venue="Lake Park")

    assert search_codes(user_headers, venue="hall") == ["HALL01"]


def test_search_treats_percent_as_normal_text(test_database, user_headers):
    insert_event(test_database)

    assert search_codes(user_headers, name="%") == []


def test_search_by_category(test_database, user_headers):
    insert_event(test_database, code="ROCK01", category="concert")
    insert_event(test_database, code="GAME01", category="sports")

    assert search_codes(user_headers, category="sports") == ["GAME01"]


def test_price_range_includes_both_ends(test_database, user_headers):
    insert_event(test_database, code="CHEAP01", price=100)
    insert_event(test_database, code="MID01", price=500)
    insert_event(test_database, code="COSTLY01", price=900)

    codes = search_codes(user_headers, min_price=100, max_price=500)

    assert sorted(codes) == ["CHEAP01", "MID01"]


def test_date_range_includes_both_ends_in_any_timezone(test_database, user_headers):
    start, end = days_from_now(10), days_from_now(20)
    insert_event(test_database, code="EARLY01", starts_at=days_from_now(5))
    insert_event(test_database, code="FIRST01", starts_at=start)
    insert_event(test_database, code="LAST01", starts_at=end)
    insert_event(test_database, code="AFTER01", starts_at=days_from_now(25))
    india = timezone(timedelta(hours=5, minutes=30))

    codes = search_codes(
        user_headers,
        date_from=datetime.fromisoformat(start).astimezone(india).isoformat(),
        date_to=datetime.fromisoformat(end).astimezone(india).isoformat(),
    )

    assert codes == ["FIRST01", "LAST01"]


def test_search_filters_work_together(test_database, user_headers):
    insert_event(test_database, code="ROCK01", name="Rock Night", price=500)
    insert_event(test_database, code="ROCK02", name="Rock Gala", price=900)
    insert_event(test_database, code="JAZZ01", name="Jazz Evening", price=500)

    assert search_codes(user_headers, name="rock", max_price=600) == ["ROCK01"]


def test_min_price_above_max_price_is_rejected(user_headers):
    response = client.get(
        "/api/events/search", params={"min_price": 500, "max_price": 100}, headers=user_headers
    )

    assert response.status_code == 400


def test_date_from_after_date_to_is_rejected(user_headers):
    response = client.get(
        "/api/events/search",
        params={"date_from": days_from_now(20), "date_to": days_from_now(10)},
        headers=user_headers,
    )

    assert response.status_code == 400


@pytest.mark.parametrize(
    "filters",
    [{"date_from": "2030-01-01T00:00:00"}, {"category": "picnic"}, {"min_price": "abc"}],
)
def test_search_rejects_badly_formed_filters(user_headers, filters):
    response = client.get("/api/events/search", params=filters, headers=user_headers)

    assert response.status_code == 422
