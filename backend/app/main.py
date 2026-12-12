from contextlib import asynccontextmanager

from fastapi import FastAPI

from app import auth_routes, booking_routes, event_routes
from app.database import Base, engine


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Create any missing tables when the server starts.
    Base.metadata.create_all(engine)
    yield


app = FastAPI(title="Event Ticket Booking API", lifespan=lifespan)
app.include_router(auth_routes.router)
app.include_router(event_routes.router)
app.include_router(booking_routes.router)
