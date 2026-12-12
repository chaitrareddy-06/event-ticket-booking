from datetime import datetime, timezone

from sqlalchemy import update
from sqlalchemy.orm import Session

from app.event_service import EventAlreadyStarted, find_event, has_started
from app.models import Booking, Event, User


class NotEnoughSeats(Exception):
    pass


def book_tickets(db: Session, user: User, event_id: int, tickets: int) -> Booking:
    event = find_event(db, event_id)
    if has_started(event.starts_at):
        raise EventAlreadyStarted
    # One statement checks and takes the seats, so two buyers cannot both get the last one.
    result = db.execute(
        update(Event)
        .where(Event.id == event_id, Event.seats_available >= tickets)
        .values(seats_available=Event.seats_available - tickets)
    )
    if result.rowcount == 0:
        raise NotEnoughSeats
    booking = Booking(
        user_id=user.id,
        event_id=event_id,
        tickets=tickets,
        total_price=event.price * tickets,
        booked_at=datetime.now(timezone.utc),
    )
    db.add(booking)
    # The seat change and the booking are saved together, or not at all.
    db.commit()
    return booking
