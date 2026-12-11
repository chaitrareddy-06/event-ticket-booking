from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_register_creates_a_normal_user():
    response = client.post(
        "/api/auth/register",
        json={"email": "asha@example.com", "password": "secret123"},
    )

    assert response.status_code == 201
    body = response.json()
    assert body["email"] == "asha@example.com"
    assert body["role"] == "user"
    assert "password" not in body
    assert "password_hash" not in body
