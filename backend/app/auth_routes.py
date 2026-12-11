from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app import auth_service
from app.database import get_db
from app.schemas import LoginRequest, RegisterRequest, TokenResponse, UserResponse

router = APIRouter(prefix="/api/auth")


@router.post("/register", status_code=201, response_model=UserResponse)
def register(request: RegisterRequest, db: Session = Depends(get_db)):
    try:
        return auth_service.register_user(db, request.email, request.password)
    except auth_service.EmailAlreadyRegistered:
        raise HTTPException(409, "Email is already registered")


@router.post("/login", response_model=TokenResponse)
def login(request: LoginRequest, db: Session = Depends(get_db)):
    try:
        user = auth_service.authenticate_user(db, request.email, request.password)
    except auth_service.WrongCredentials:
        raise HTTPException(401, "Wrong email or password")
    return TokenResponse(access_token=auth_service.create_token(user), role=user.role)
