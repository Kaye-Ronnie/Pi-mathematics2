"""
app/auth/service.py
Authentication — signup, login, JWT tokens
"""

import bcrypt
import jwt
from datetime import datetime, timedelta, timezone
from uuid import UUID
from fastapi import HTTPException, status

from app.config import settings
from app.database import get_supabase


# ── Password hashing ──────────────────────────────────────────────
def hash_password(password: str) -> str:
    salt = bcrypt.gensalt(rounds=12)
    return bcrypt.hashpw(password.encode(), salt).decode()


def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode(), hashed.encode())


# ── JWT tokens ────────────────────────────────────────────────────
def create_token(user_id: str, role: str) -> str:
    payload = {
        "sub": user_id,
        "role": role,
        "iat": datetime.now(timezone.utc),
        "exp": datetime.now(timezone.utc) + timedelta(hours=settings.JWT_EXPIRE_HOURS),
    }
    return jwt.encode(payload, settings.SECRET_KEY, algorithm=settings.JWT_ALGORITHM)


def verify_token(token: str) -> dict:
    try:
        return jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.JWT_ALGORITHM])
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Session expired. Please sign in again.")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token.")


# ── Signup ────────────────────────────────────────────────────────
async def signup(
    email: str,
    password: str,
    full_name: str,
    role: str,
    level: str = None,
    class_: str = None,
    subject: str = None,
) -> dict:
    supabase = get_supabase()

    # Check email not already registered
    existing = supabase.table("users").select("id").eq("email", email.lower()).execute()
    if existing.data:
        raise HTTPException(status_code=400, detail="An account with this email already exists.")

    if len(password) < 6:
        raise HTTPException(status_code=400, detail="Password must be at least 6 characters.")

    # Create initials
    parts = full_name.strip().split()
    initials = "".join(p[0].upper() for p in parts[:2])

    # Calculate trial expiry (7 days)
    trial_expires = (datetime.now(timezone.utc) + timedelta(days=7)).isoformat()

    user_data = {
        "email": email.lower().strip(),
        "password_hash": hash_password(password),
        "full_name": full_name.strip(),
        "role": role,
        "level": level,
        "class": class_,
        "subject": subject,
        "plan": "trial",
        "trial_start": datetime.now(timezone.utc).isoformat(),
        "plan_expires": trial_expires,
        "ai_questions_limit": settings.LIMIT_TRIAL,
        "initials": initials,
    }

    result = supabase.table("users").insert(user_data).execute()
    user = result.data[0]

    token = create_token(user["id"], user["role"])

    return {
        "token": token,
        "user": _safe_user(user),
        "message": "Account created! Your 7-day free trial is active.",
    }


# ── Login ─────────────────────────────────────────────────────────
async def login(email: str, password: str) -> dict:
    supabase = get_supabase()

    result = supabase.table("users").select("*").eq("email", email.lower()).execute()
    if not result.data:
        raise HTTPException(status_code=401, detail="Email or password incorrect.")

    user = result.data[0]

    if not verify_password(password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Email or password incorrect.")

    if not user["is_active"]:
        raise HTTPException(status_code=403, detail="Account suspended. Contact support.")

    # Update last login
    supabase.table("users").update({
        "last_login": datetime.now(timezone.utc).isoformat()
    }).eq("id", user["id"]).execute()

    token = create_token(user["id"], user["role"])

    return {
        "token": token,
        "user": _safe_user(user),
    }


# ── Get current user from token ───────────────────────────────────
async def get_current_user(token: str) -> dict:
    payload = verify_token(token)
    user_id = payload["sub"]

    supabase = get_supabase()
    result = supabase.table("users").select("*").eq("id", user_id).single().execute()

    if not result.data:
        raise HTTPException(status_code=404, detail="User not found.")

    return result.data


# ── Helper: remove password hash before sending to client ─────────
def _safe_user(user: dict) -> dict:
    return {k: v for k, v in user.items() if k != "password_hash"}
