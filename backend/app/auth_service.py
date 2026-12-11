import os
from datetime import datetime, timedelta, timezone

import bcrypt
import jwt
from dotenv import load_dotenv
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models import User
from app.schemas import MAX_PASSWORD_BYTES

load_dotenv()
# The app refuses to start without a secret, so no weak default can slip in.
SECRET_KEY = os.environ["SECRET_KEY"]
TOKEN_LIFETIME = timedelta(minutes=60)


class EmailAlreadyRegistered(Exception):
    pass


class WrongCredentials(Exception):
    pass


def register_user(db: Session, email: str, password: str) -> User:
    password_hash = bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()
    user = User(email=email, password_hash=password_hash)
    db.add(user)
    try:
        db.commit()
    except IntegrityError:
        # The unique email column rejects duplicates, even for simultaneous requests.
        db.rollback()
        raise EmailAlreadyRegistered
    return user


def authenticate_user(db: Session, email: str, password: str) -> User:
    user = db.scalar(select(User).where(User.email == email))
    if user is None or not password_matches(password, user.password_hash):
        raise WrongCredentials
    return user


def password_matches(password: str, password_hash: str) -> bool:
    encoded = password.encode()
    if len(encoded) > MAX_PASSWORD_BYTES:
        return False
    return bcrypt.checkpw(encoded, password_hash.encode())


def create_token(user: User) -> str:
    expires_at = datetime.now(timezone.utc) + TOKEN_LIFETIME
    return jwt.encode({"sub": str(user.id), "exp": expires_at}, SECRET_KEY, algorithm="HS256")


def read_token(token: str) -> int:
    """Return the user id in the token. Raises if the token is fake or expired."""
    payload = jwt.decode(token, SECRET_KEY, algorithms=["HS256"])
    return int(payload["sub"])
