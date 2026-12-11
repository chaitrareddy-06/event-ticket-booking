from pydantic import BaseModel, ConfigDict, EmailStr


class RegisterRequest(BaseModel):
    # There is no role field, so a role sent by the client is ignored.
    email: EmailStr
    password: str


class UserResponse(BaseModel):
    # Only these fields are returned, so the password hash never leaves the server.
    model_config = ConfigDict(from_attributes=True)

    id: int
    email: str
    role: str
