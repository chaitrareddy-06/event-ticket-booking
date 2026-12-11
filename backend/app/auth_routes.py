from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app import auth_service
from app.database import get_db
from app.schemas import RegisterRequest, UserResponse

router = APIRouter(prefix="/api/auth")


@router.post("/register", status_code=201, response_model=UserResponse)
def register(request: RegisterRequest, db: Session = Depends(get_db)):
    try:
        return auth_service.register_user(db, request.email, request.password)
    except auth_service.EmailAlreadyRegistered:
        raise HTTPException(409, "Email is already registered")
