import jwt
from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from app import auth_service
from app.database import get_db
from app.models import User

# auto_error is off so that we choose the status code and message ourselves.
bearer = HTTPBearer(auto_error=False)


def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer),
    db: Session = Depends(get_db),
) -> User:
    not_logged_in = HTTPException(401, "Please log in again")
    if credentials is None:
        raise not_logged_in
    try:
        user_id = auth_service.read_token(credentials.credentials)
    except jwt.InvalidTokenError:
        raise not_logged_in
    user = db.get(User, user_id)
    if user is None:
        raise not_logged_in
    return user


def require_admin(user: User = Depends(get_current_user)) -> User:
    if user.role != "admin":
        raise HTTPException(403, "Only an admin can do this")
    return user
