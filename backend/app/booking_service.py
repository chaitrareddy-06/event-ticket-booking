from datetime import datetime, timezone

from sqlalchemy import select, update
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


class BookingNotFound(Exception):
    pass


class NotYourBooking(Exception):
    pass


class BookingAlreadyCancelled(Exception):
    pass


def cancel_booking(db: Session, user: User, booking_id: int) -> Booking:
    booking = db.get(Booking, booking_id)
    if booking is None:
        raise BookingNotFound
    # Only the person who made the booking can cancel it, even an admin cannot.
    if booking.user_id != user.id:
        raise NotYourBooking
    event = find_event(db, booking.event_id)
    if has_started(event.starts_at):
        raise EventAlreadyStarted
    # One statement means "cancel only if it is still confirmed". If two requests
    # arrive together, only one can change the row, so the seats return only once.
    result = db.execute(
        update(Booking)
        .where(Booking.id == booking_id, Booking.status == "confirmed")
        .values(status="cancelled")
    )
    if result.rowcount == 0:
        raise BookingAlreadyCancelled
    db.execute(
        update(Event)
        .where(Event.id == event.id)
        .values(seats_available=Event.seats_available + booking.tickets)
    )
    # The status change and the seats coming back are saved together, or not at all.
    db.commit()
    return booking


def my_bookings(db: Session, user: User) -> list[dict]:
    """Return the user's own bookings (confirmed and cancelled), newest first."""
    rows = db.execute(
        select(Booking, Event)
        .join(Event, Booking.event_id == Event.id)
        .where(Booking.user_id == user.id)
        # The id breaks ties when two bookings are made at the same moment.
        .order_by(Booking.booked_at.desc(), Booking.id.desc())
    )
    return [
        {
            "id": booking.id,
            "event_id": event.id,
            "event_name": event.name,
            "venue": event.venue,
            "starts_at": event.starts_at,
            "tickets": booking.tickets,
            "total_price": booking.total_price,
            "booked_at": booking.booked_at,
            "status": booking.status,
        }
        for booking, event in rows
    ]


def add_seats(db: Session, event_id: int, seats: int) -> Event:
    event = find_event(db, event_id)
    if has_started(event.starts_at):
        raise EventAlreadyStarted
    # The database adds the seats itself, so two admins adding at the same moment both count.
    db.execute(
        update(Event)
        .where(Event.id == event_id)
        .values(seats_available=Event.seats_available + seats)
    )
    db.commit()
    return event
