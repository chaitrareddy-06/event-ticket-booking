from datetime import datetime, timezone

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models import Event
from app.schemas import EventCreate, EventDetails


class EventCodeTaken(Exception):
    pass


class EventInThePast(Exception):
    pass


class EventNotFound(Exception):
    pass


class EventAlreadyStarted(Exception):
    pass


def has_started(starts_at: datetime) -> bool:
    return starts_at <= datetime.now(timezone.utc)


def create_event(db: Session, data: EventCreate) -> Event:
    if has_started(data.starts_at):
        raise EventInThePast
    event = Event(**data.model_dump())
    db.add(event)
    save_with_unique_code(db)
    return event


def list_upcoming_events(db: Session) -> list[Event]:
    now = datetime.now(timezone.utc)
    query = select(Event).where(Event.starts_at > now).order_by(Event.starts_at)
    return list(db.scalars(query))


def update_event(db: Session, event_id: int, data: EventDetails) -> Event:
    event = find_event(db, event_id)
    # A started event is frozen, so old bookings cannot become cancellable again.
    if has_started(event.starts_at):
        raise EventAlreadyStarted
    if has_started(data.starts_at):
        raise EventInThePast
    for field, value in data.model_dump().items():
        setattr(event, field, value)
    save_with_unique_code(db)
    return event


def delete_event(db: Session, event_id: int) -> None:
    db.delete(find_event(db, event_id))
    db.commit()


def find_event(db: Session, event_id: int) -> Event:
    event = db.get(Event, event_id)
    if event is None:
        raise EventNotFound
    return event


def save_with_unique_code(db: Session) -> None:
    try:
        db.commit()
    except IntegrityError:
        # The unique code column rejects duplicates.
        db.rollback()
        raise EventCodeTaken
