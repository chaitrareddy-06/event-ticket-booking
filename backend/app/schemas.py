from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator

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
