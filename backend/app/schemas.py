from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator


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
        # bcrypt only accepts 72 bytes, and some characters use more than one.
        if len(password.encode()) > 72:
            raise ValueError("Password must be at most 72 bytes")
        return password


class UserResponse(BaseModel):
    # Only these fields are returned, so the password hash never leaves the server.
    model_config = ConfigDict(from_attributes=True)

    id: int
    email: str
    role: str
