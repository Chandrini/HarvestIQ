from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field

from app.core.security import create_token, current_user_email, hash_password, verify_password
from app.database import get_db

router = APIRouter(prefix="/api/auth", tags=["Auth"])


class Credentials(BaseModel):
    email: str = Field(pattern=r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
    password: str = Field(min_length=8, max_length=128)


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"


@router.post("/register", response_model=Token, status_code=201)
async def register(body: Credentials, db=Depends(get_db)):
    """The first account becomes the farm owner; registration then closes."""
    if await db.users.count_documents({}) > 0:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Registration is closed")
    email = body.email.lower()
    await db.users.insert_one({"email": email, "password_hash": hash_password(body.password)})
    return Token(access_token=create_token(email))


@router.post("/login", response_model=Token)
async def login(body: Credentials, db=Depends(get_db)):
    user = await db.users.find_one({"email": body.email.lower()})
    if not user or not verify_password(body.password, user["password_hash"]):
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Wrong email or password")
    return Token(access_token=create_token(user["email"]))


@router.get("/me")
async def me(email: str = Depends(current_user_email)):
    return {"email": email}
