from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app import booking_service, event_service
from app.auth_dependencies import get_current_user, require_admin
from app.database import get_db
from app.models import User
from app.schemas import (
    AddSeatsRequest,
    BookingRequest,
    BookingResponse,
    EventResponse,
    MyBookingResponse,
)

router = APIRouter(prefix="/api")


@router.post("/events/{event_id}/book", status_code=201, response_model=BookingResponse)
def book_tickets(
    event_id: int,
    request: BookingRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    try:
        return booking_service.book_tickets(db, user, event_id, request.tickets)
    except event_service.EventNotFound:
        raise HTTPException(404, "Event not found")
    except event_service.EventAlreadyStarted:
        raise HTTPException(400, "This event has already started")
    except booking_service.NotEnoughSeats:
        raise HTTPException(409, "Not enough seats available")


@router.get("/bookings/me", response_model=list[MyBookingResponse])
def my_bookings(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return booking_service.my_bookings(db, user)


@router.post("/bookings/{booking_id}/cancel", response_model=BookingResponse)
def cancel_booking(
    booking_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    try:
        return booking_service.cancel_booking(db, user, booking_id)
    except booking_service.BookingNotFound:
        raise HTTPException(
            404, "We could not find this booking. Please check your bookings list and try again."
        )
    except booking_service.NotYourBooking:
        raise HTTPException(403, "You can only cancel your own bookings.")
    except event_service.EventAlreadyStarted:
        raise HTTPException(
            400, "This event has already started, so the booking can no longer be cancelled."
        )
    except booking_service.BookingAlreadyCancelled:
        raise HTTPException(409, "This booking is already cancelled.")


@router.post(
    "/events/{event_id}/add-seats",
    response_model=EventResponse,
    dependencies=[Depends(require_admin)],
)
def add_seats(event_id: int, request: AddSeatsRequest, db: Session = Depends(get_db)):
    try:
        return booking_service.add_seats(db, event_id, request.seats)
    except event_service.EventNotFound:
        raise HTTPException(404, "Event not found")
    except event_service.EventAlreadyStarted:
        raise HTTPException(
            400, "This event has already started, so seats can no longer be added."
        )
