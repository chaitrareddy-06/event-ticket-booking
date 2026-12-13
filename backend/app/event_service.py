from datetime import datetime, timezone

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models import Booking, Event
from app.schemas import EventCreate, EventDetails, EventSearch


class EventCodeTaken(Exception):
    pass


class EventInThePast(Exception):
    pass


class EventNotFound(Exception):
    pass


class EventAlreadyStarted(Exception):
    pass


class InvalidRange(Exception):
    pass


class EventHasBookings(Exception):
    pass


def has_started(starts_at: datetime) -> bool:
    return starts_at <= datetime.now(timezone.utc)



def ensure_not_started(event: Event) -> None:
    # An event that starts exactly now counts as started.
    if has_started(event.starts_at):
        raise EventAlreadyStarted

def create_event(db: Session, data: EventCreate) -> Event:
    if has_started(data.starts_at):
        raise EventInThePast
    event = Event(**data.model_dump())
    db.add(event)
    save_with_unique_code(db)
    return event


def search_events(db: Session, filters: EventSearch) -> list[Event]:
    """Return upcoming events that match every given filter, soonest first."""
    check_ranges(filters)
    query = select(Event).where(Event.starts_at > datetime.now(timezone.utc))
    # autoescape makes % and _ typed by the user count as normal characters.
    if filters.name:
        query = query.where(Event.name.icontains(filters.name, autoescape=True))
    if filters.venue:
        query = query.where(Event.venue.icontains(filters.venue, autoescape=True))
    if filters.category:
        query = query.where(Event.category == filters.category)
    if filters.date_from:
        query = query.where(Event.starts_at >= filters.date_from)
    if filters.date_to:
        query = query.where(Event.starts_at <= filters.date_to)
    if filters.min_price is not None:
        query = query.where(Event.price >= filters.min_price)
    if filters.max_price is not None:
        query = query.where(Event.price <= filters.max_price)
    return list(db.scalars(query.order_by(Event.starts_at)))


def check_ranges(filters: EventSearch) -> None:
    if None not in (filters.min_price, filters.max_price):
        if filters.min_price > filters.max_price:
            raise InvalidRange("Minimum price cannot be more than maximum price")
    if None not in (filters.date_from, filters.date_to):
        if filters.date_from > filters.date_to:
            raise InvalidRange("Start date cannot be after end date")


def update_event(db: Session, event_id: int, data: EventDetails) -> Event:
    event = find_event(db, event_id)
    # A started event is frozen, so old bookings cannot become cancellable again.
    ensure_not_started(event)
    if has_started(data.starts_at):
        raise EventInThePast
    for field, value in data.model_dump().items():
        setattr(event, field, value)
    save_with_unique_code(db)
    return event


def delete_event(db: Session, event_id: int) -> None:
    event = find_event(db, event_id)
    # Any booking, even a cancelled one, keeps the event, so booking history stays complete.
    first_booking = db.scalar(select(Booking.id).where(Booking.event_id == event_id).limit(1))
    if first_booking is not None:
        raise EventHasBookings
    db.delete(event)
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
