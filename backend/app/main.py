import os
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app import auth_routes, booking_routes, event_routes
from app.database import Base, engine


# The website addresses that may call this API: our own website during development.
LOCAL_WEBSITES = ["http://localhost:5173", "http://127.0.0.1:5173"]


def allowed_origins() -> list[str]:
    """Our local website, plus the websites named in the ALLOWED_ORIGINS setting (comma separated)."""
    extra = os.environ.get("ALLOWED_ORIGINS", "")
    # An address copied from a browser may end in a slash, but browsers send it without one.
    websites = [item.strip().rstrip("/") for item in extra.split(",")]
    return LOCAL_WEBSITES + [site for site in websites if site]


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Create any missing tables when the server starts.
    Base.metadata.create_all(engine)
    yield


app = FastAPI(title="Event Ticket Booking API", lifespan=lifespan)
# Browsers block a website from calling another address unless the API allows it.
# Our local website, plus the live website from the ALLOWED_ORIGINS setting.
app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins(),
    allow_methods=["*"],
    allow_headers=["*"],
)
app.include_router(auth_routes.router)
app.include_router(event_routes.router)
app.include_router(booking_routes.router)
