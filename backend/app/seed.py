"""Seed script: makes the first admin and adds demo events.

Run it by hand from the backend folder with:  python -m app.seed
It is never run automatically.
"""
import os
import sys
from datetime import datetime, timedelta, timezone

from dotenv import load_dotenv
from sqlalchemy import select
from sqlalchemy.orm import Session

from app import auth_service
from app.database import Base, SessionLocal, engine
from app.models import Event, User
from app.schemas import MAX_PASSWORD_BYTES

# Same password rules as registration.
MIN_PASSWORD_LENGTH = 8


class SeedError(Exception):
    """A problem the person running the script can fix. The message is in plain words."""


def read_admin_settings() -> tuple[str, str]:
    """Read the admin email and password from the environment (the .env file)."""
    email = os.environ.get("ADMIN_EMAIL", "").strip()
    password = os.environ.get("ADMIN_PASSWORD", "")
    if not email or not password:
        raise SeedError(
            "Please set ADMIN_EMAIL and ADMIN_PASSWORD in the backend .env file, "
            "then run this again."
        )
    return email, password


def check_password(password: str) -> None:
    if len(password) < MIN_PASSWORD_LENGTH:
        raise SeedError("The admin password must have at least 8 characters.")
    # Some characters use more than one byte, so count bytes, not characters.
    if len(password.encode()) > MAX_PASSWORD_BYTES:
        raise SeedError("The admin password is too long (at most 72 bytes).")


def make_admin(db: Session, email: str, password: str) -> None:
    user = db.scalar(select(User).where(User.email == email))
    if user is None:
        # Reuse the normal registration, so the password is hashed in one place only.
        user = auth_service.register_user(db, email, password)
    # An existing user keeps their password and only gets the admin role.
    user.role = "admin"
    db.commit()


def demo_events() -> list[dict]:
    """Six demo events. Dates are counted from today, so they are never in the past."""
    evening = datetime.now(timezone.utc).replace(hour=18, minute=0, second=0, microsecond=0)

    def in_days(days: int) -> datetime:
        return evening + timedelta(days=days)

    return [
        dict(code="DEMO-01", name="Rock Night Live", venue="Gachibowli Indoor Stadium",
             category="concert", starts_at=in_days(35), price=1500, seats_available=200),
        dict(code="DEMO-02", name="Open Source Meetup", venue="T-Hub, Hyderabad",
             category="conference", starts_at=in_days(40), price=0, seats_available=150),
        dict(code="DEMO-03", name="Tech Leaders Summit", venue="HICC Convention Centre",
             category="conference", starts_at=in_days(50), price=2500, seats_available=300),
        dict(code="DEMO-04", name="Premier Cricket Night", venue="Uppal Stadium",
             category="sports", starts_at=in_days(60), price=800, seats_available=500),
        dict(code="DEMO-05", name="Midnight Mystery Play", venue="Ravindra Bharathi",
             category="theatre", starts_at=in_days(33), price=600, seats_available=3),
        dict(code="DEMO-06", name="Classic Comedy Evening", venue="Lamakaan",
             category="theatre", starts_at=in_days(55), price=400, seats_available=80),
    ]


def add_demo_events(db: Session) -> int:
    """Add the demo events whose code does not exist yet. Returns how many were added."""
    existing_codes = set(db.scalars(select(Event.code)))
    new_events = [Event(**data) for data in demo_events() if data["code"] not in existing_codes]
    db.add_all(new_events)
    db.commit()
    return len(new_events)


def seed_database(db: Session, email: str, password: str) -> int:
    """Make the admin and add the demo events. Safe to run more than once."""
    # Check the password first, so a bad password creates nothing at all.
    check_password(password)
    make_admin(db, email.strip().lower(), password)
    return add_demo_events(db)


def main() -> None:
    load_dotenv()
    try:
        email, password = read_admin_settings()
        # The database file may not exist yet if the server never ran.
        Base.metadata.create_all(engine)
        with SessionLocal() as db:
            added = seed_database(db, email, password)
    except SeedError as error:
        print(error)
        sys.exit(1)
    print(f"Admin ready: {email.strip().lower()}")
    print(f"Demo events added: {added}")


if __name__ == "__main__":
    main()
