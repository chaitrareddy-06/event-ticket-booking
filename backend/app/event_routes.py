from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app import event_service
from app.auth_dependencies import require_admin
from app.database import get_db
from app.schemas import EventCreate, EventResponse

router = APIRouter(prefix="/api/events")


@router.post(
    "", status_code=201, response_model=EventResponse, dependencies=[Depends(require_admin)]
)
def create_event(request: EventCreate, db: Session = Depends(get_db)):
    try:
        return event_service.create_event(db, request)
    except event_service.EventCodeTaken:
        raise HTTPException(409, "An event with this code already exists")
    except event_service.EventInThePast:
        raise HTTPException(400, "Event date and time must be in the future")
