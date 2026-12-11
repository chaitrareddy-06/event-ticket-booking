import pytest
from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def register(email="asha@example.com", password="secret123", **extra):
    return client.post(
        "/api/auth/register",
        json={"email": email, "password": password, **extra},
    )


def test_register_creates_a_normal_user():
    response = register()

    assert response.status_code == 201
    body = response.json()
    assert body["email"] == "asha@example.com"
    assert body["role"] == "user"
    assert "password" not in body
    assert "password_hash" not in body


def test_register_ignores_a_role_sent_by_the_client():
    response = register(role="admin")

    assert response.json()["role"] == "user"


def test_register_rejects_duplicate_email_in_any_capitals():
    register(email="asha@example.com")

    response = register(email="Asha@Example.com")

    assert response.status_code == 409
    assert response.json()["detail"] == "Email is already registered"


# "\u00e9" is an accented e: 1 character but 2 bytes, so 37 of them are 74 bytes.
@pytest.mark.parametrize("password", ["a" * 7, "a" * 73, "\u00e9" * 37])
def test_register_rejects_password_outside_the_limits(password):
    assert register(password=password).status_code == 422


@pytest.mark.parametrize("password", ["a" * 8, "a" * 72])
def test_register_accepts_password_at_the_limits(password):
    assert register(password=password).status_code == 201


def login(email="asha@example.com", password="secret123"):
    return client.post("/api/auth/login", json={"email": email, "password": password})


def test_login_returns_a_token_and_role():
    register()

    response = login()

    assert response.status_code == 200
    body = response.json()
    assert body["access_token"]
    assert body["token_type"] == "bearer"
    assert body["role"] == "user"


def test_login_ignores_capitals_in_email():
    register()

    assert login(email="ASHA@example.com").status_code == 200


@pytest.mark.parametrize(
    "email, password",
    [
        ("asha@example.com", "wrongpassword"),
        ("nobody@example.com", "secret123"),
        ("asha@example.com", "a" * 73),
    ],
)
def test_login_rejects_bad_credentials_with_the_same_message(email, password):
    register()

    response = login(email, password)

    assert response.status_code == 401
    assert response.json()["detail"] == "Wrong email or password"
