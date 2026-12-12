from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app import booking_service, event_service
from app.auth_dependencies import get_current_user
from app.database import get_db
from app.models import User
from app.schemas import BookingRequest, BookingResponse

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
