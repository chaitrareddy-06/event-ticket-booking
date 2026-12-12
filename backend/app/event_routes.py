from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app import event_service
from app.auth_dependencies import get_current_user, require_admin
from app.database import get_db
from app.schemas import EventCreate, EventDetails, EventResponse, EventSearch

router = APIRouter(prefix="/api/events")

CODE_TAKEN = "An event with this code already exists"
IN_THE_PAST = "Event date and time must be in the future"
NOT_FOUND = "Event not found"


@router.post(
    "", status_code=201, response_model=EventResponse, dependencies=[Depends(require_admin)]
)
def create_event(request: EventCreate, db: Session = Depends(get_db)):
    try:
        return event_service.create_event(db, request)
    except event_service.EventCodeTaken:
        raise HTTPException(409, CODE_TAKEN)
    except event_service.EventInThePast:
        raise HTTPException(400, IN_THE_PAST)


@router.get("", response_model=list[EventResponse], dependencies=[Depends(get_current_user)])
def list_events(db: Session = Depends(get_db)):
    # Listing is a search with no filters, so the "upcoming" rule lives in one place.
    return event_service.search_events(db, EventSearch())


@router.get(
    "/search", response_model=list[EventResponse], dependencies=[Depends(get_current_user)]
)
def search_events(filters: Annotated[EventSearch, Query()], db: Session = Depends(get_db)):
    try:
        return event_service.search_events(db, filters)
    except event_service.InvalidRange as error:
        raise HTTPException(400, str(error))


@router.put("/{event_id}", response_model=EventResponse, dependencies=[Depends(require_admin)])
def update_event(event_id: int, request: EventDetails, db: Session = Depends(get_db)):
    try:
        return event_service.update_event(db, event_id, request)
    except event_service.EventNotFound:
        raise HTTPException(404, NOT_FOUND)
    except event_service.EventAlreadyStarted:
        raise HTTPException(400, "An event that has started cannot be edited")
    except event_service.EventCodeTaken:
        raise HTTPException(409, CODE_TAKEN)
    except event_service.EventInThePast:
        raise HTTPException(400, IN_THE_PAST)


@router.delete("/{event_id}", status_code=204, dependencies=[Depends(require_admin)])
def delete_event(event_id: int, db: Session = Depends(get_db)):
    try:
        event_service.delete_event(db, event_id)
    except event_service.EventNotFound:
        raise HTTPException(404, NOT_FOUND)
    except event_service.EventHasBookings:
        raise HTTPException(409, "An event with bookings cannot be deleted")
