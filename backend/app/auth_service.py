import bcrypt
from sqlalchemy.orm import Session

from app.models import User


def register_user(db: Session, email: str, password: str) -> User:
    password_hash = bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()
    user = User(email=email, password_hash=password_hash)
    db.add(user)
    db.commit()
    return user
