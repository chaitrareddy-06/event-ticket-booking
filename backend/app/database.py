from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, sessionmaker

# SQLite stores everything in a local file, so data survives restarts.
engine = create_engine("sqlite:///./booking.db", connect_args={"check_same_thread": False})
SessionLocal = sessionmaker(bind=engine)


class Base(DeclarativeBase):
    pass


def get_db():
    """Give each request its own database session and close it afterwards."""
    with SessionLocal() as db:
        yield db
