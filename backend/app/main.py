from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app import auth_routes, booking_routes, event_routes
from app.database import Base, engine


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Create any missing tables when the server starts.
    Base.metadata.create_all(engine)
    yield


app = FastAPI(title="Event Ticket Booking API", lifespan=lifespan)
# Browsers block a website from calling another address unless the API allows it.
# These two addresses are our own website during development.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)
app.include_router(auth_routes.router)
app.include_router(event_routes.router)
app.include_router(booking_routes.router)
