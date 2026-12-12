from typing import Annotated, Literal

from pydantic import (
    AwareDatetime,
    BaseModel,
    ConfigDict,
    EmailStr,
    Field,
    StrictInt,
    StringConstraints,
    field_validator,
)

# bcrypt cannot handle longer passwords.
MAX_PASSWORD_BYTES = 72


class RegisterRequest(BaseModel):
    # There is no role field, so a role sent by the client is ignored.
    email: EmailStr
    password: str = Field(min_length=8)

    @field_validator("email")
    @classmethod
    def lowercase_email(cls, email: str) -> str:
        return email.lower()

    @field_validator("password")
    @classmethod
    def password_fits_bcrypt(cls, password: str) -> str:
        # Some characters use more than one byte, so count bytes, not characters.
        if len(password.encode()) > MAX_PASSWORD_BYTES:
            raise ValueError("Password must be at most 72 bytes")
        return password


class LoginRequest(BaseModel):
    email: str
    password: str

    @field_validator("email")
    @classmethod
    def lowercase_email(cls, email: str) -> str:
        return email.lower()


class UserResponse(BaseModel):
    # Only these fields are returned, so the password hash never leaves the server.
    model_config = ConfigDict(from_attributes=True)

    id: int
    email: str
    role: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    role: str


# Spaces are trimmed first, so text made only of spaces counts as blank.
RequiredText = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1)]
EventCode = Annotated[
    str, StringConstraints(strip_whitespace=True, to_upper=True, min_length=1)
]
Category = Literal["concert", "conference", "sports", "theatre"]


class EventDetails(BaseModel):
    """The fields an admin can both set and later edit."""

    code: EventCode
    name: RequiredText
    venue: RequiredText
    category: Category
    # AwareDatetime rejects a time that has no timezone.
    starts_at: AwareDatetime
    # StrictInt rejects values like 99.5, "5" and true.
    price: StrictInt = Field(ge=0)


class EventCreate(EventDetails):
    # Only creation takes a seat count. An update that sends one has it ignored.
    seats_available: StrictInt = Field(ge=1)


class EventSearch(BaseModel):
    """Optional search filters. A filter that is left out is not applied."""

    name: str | None = None
    venue: str | None = None
    category: Category | None = None
    date_from: AwareDatetime | None = None
    date_to: AwareDatetime | None = None
    min_price: int | None = None
    max_price: int | None = None


class EventResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    code: str
    name: str
    venue: str
    category: str
    starts_at: AwareDatetime
    price: int
    seats_available: int


class BookingRequest(BaseModel):
    # StrictInt rejects values like 2.5, "2" and true.
    tickets: StrictInt = Field(ge=1)


class BookingResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    event_id: int
    tickets: int
    total_price: int
    booked_at: AwareDatetime
    status: str


class MyBookingResponse(BaseModel):
    """A booking together with the details of its event, for the My Bookings page."""

    id: int
    event_id: int
    event_name: str
    venue: str
    starts_at: AwareDatetime
    tickets: int
    total_price: int
    booked_at: AwareDatetime
    status: str


class AddSeatsRequest(BaseModel):
    # StrictInt rejects values like 2.5, "50" and true.
    seats: StrictInt = Field(ge=1)
