from secrets import compare_digest

from fastapi import APIRouter, Depends, HTTPException, Request, status
from fastapi.concurrency import run_in_threadpool
from pydantic import BaseModel, Field
from pymongo.errors import DuplicateKeyError

from app.config import get_settings
from app.core.limits import limit_auth
from app.core.security import create_token, current_user_email, hash_password, verify_password
from app.database import get_db

router = APIRouter(prefix="/api/auth", tags=["Auth"])


class Credentials(BaseModel):
    email: str = Field(pattern=r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
    password: str = Field(min_length=8, max_length=128)


class Registration(Credentials):
    invite_code: str = Field("", max_length=256)


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"


@router.post("/register", response_model=Token, status_code=201)
async def register(request: Request, body: Registration, db=Depends(get_db)):
    """The first account becomes the farm owner; registration then closes."""
    await limit_auth(db, request, "register")
    invite = get_settings().invite_code
    if not invite.strip() or not compare_digest(body.invite_code.encode(), invite.encode()):
        raise HTTPException(403, "Invalid invite code")
    # Legacy owners have ObjectIds. New owners always compete for one unique _id.
    if await db.users.find_one({}, {"_id": 1}):
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Registration is closed")
    email = body.email.lower()
    hashed = await run_in_threadpool(hash_password, body.password)
    try:
        await db.users.insert_one({"_id": "owner", "email": email, "password_hash": hashed})
    except DuplicateKeyError:
        raise HTTPException(403, "Registration is closed") from None
    return Token(access_token=create_token(email))


@router.post("/login", response_model=Token)
async def login(request: Request, body: Credentials, db=Depends(get_db)):
    await limit_auth(db, request, "login")
    user = await db.users.find_one({"email": body.email.lower()})
    if not user or not await run_in_threadpool(verify_password, body.password, user["password_hash"]):
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Wrong email or password")
    return Token(access_token=create_token(user["email"]))


@router.get("/me")
async def me(email: str = Depends(current_user_email)):
    return {"email": email}
