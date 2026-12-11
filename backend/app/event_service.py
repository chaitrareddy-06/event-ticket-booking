from datetime import datetime, timezone

from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models import Event
from app.schemas import EventCreate


class EventCodeTaken(Exception):
    pass


class EventInThePast(Exception):
    pass


def create_event(db: Session, data: EventCreate) -> Event:
    if data.starts_at <= datetime.now(timezone.utc):
        raise EventInThePast
    event = Event(**data.model_dump())
    db.add(event)
    try:
        db.commit()
    except IntegrityError:
        # The unique code column rejects duplicates.
        db.rollback()
        raise EventCodeTaken
    return event
