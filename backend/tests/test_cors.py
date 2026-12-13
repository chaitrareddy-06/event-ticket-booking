import pytest
from fastapi.testclient import TestClient

from app.main import allowed_origins, app

client = TestClient(app)


def ask_permission(origin):
    """What a browser asks before a website calls a server on another address."""
    return client.options(
        "/api/events",
        headers={"Origin": origin, "Access-Control-Request-Method": "GET"},
    )


@pytest.mark.parametrize("origin", ["http://localhost:5173", "http://127.0.0.1:5173"])
def test_our_website_is_allowed(origin):
    response = ask_permission(origin)

    assert response.status_code == 200
    assert response.headers["access-control-allow-origin"] == origin


def test_other_websites_are_not_allowed():
    response = ask_permission("http://some-other-site.example")

    assert "access-control-allow-origin" not in response.headers


def test_without_a_setting_only_our_local_website_is_listed(monkeypatch):
    monkeypatch.delenv("ALLOWED_ORIGINS", raising=False)

    assert allowed_origins() == ["http://localhost:5173", "http://127.0.0.1:5173"]


def test_websites_in_the_setting_are_added(monkeypatch):
    monkeypatch.setenv("ALLOWED_ORIGINS", "https://eventwave.example, https://other.example")

    assert allowed_origins() == [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "https://eventwave.example",
        "https://other.example",
    ]


def test_spaces_blank_entries_and_a_last_slash_are_ignored(monkeypatch):
    monkeypatch.setenv("ALLOWED_ORIGINS", " https://eventwave.example/ ,, ")

    assert allowed_origins() == [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "https://eventwave.example",
    ]
