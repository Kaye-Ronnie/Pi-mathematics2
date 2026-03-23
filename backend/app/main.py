"""
Pi-Mathematics CBC Academy — FastAPI Backend
Entry point: app/main.py
Run locally: uvicorn app.main:app --reload --port 8000
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.trustedhost import TrustedHostMiddleware
from contextlib import asynccontextmanager

from app.config import settings
from app.database import init_db

# Routers
from app.auth.router import router as auth_router
from app.users.router import router as users_router
from app.content.router import router as content_router
from app.aluga.router import router as aluga_router
from app.discussions.router import router as discussions_router
from app.payments.router import router as payments_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Startup and shutdown events."""
    await init_db()
    yield


app = FastAPI(
    title="Pi-Mathematics CBC Academy API",
    description="Backend API for Pi-Mathematics — Uganda's CBC mathematics platform.",
    version="1.0.0",
    lifespan=lifespan,
    docs_url="/docs" if settings.DEBUG else None,    # Hide docs in production
    redoc_url="/redoc" if settings.DEBUG else None,
)

# ── CORS — allow web app and Android app ──────────────────────────
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["*"],
)

# ── Trusted hosts ─────────────────────────────────────────────────
if not settings.DEBUG:
    app.add_middleware(
        TrustedHostMiddleware,
        allowed_hosts=["api.pi-mathematics.ac.ug", "*.pi-mathematics.ac.ug"],
    )

# ── Routers ───────────────────────────────────────────────────────
app.include_router(auth_router,        prefix="/auth",        tags=["Authentication"])
app.include_router(users_router,       prefix="/users",       tags=["Users"])
app.include_router(content_router,     prefix="/content",     tags=["Content"])
app.include_router(aluga_router,       prefix="/aluga",       tags=["Aluga 2.0 AI"])
app.include_router(discussions_router, prefix="/discussions",  tags=["Discussions"])
app.include_router(payments_router,    prefix="/payments",    tags=["Payments"])


@app.get("/", tags=["Health"])
async def root():
    return {
        "status": "online",
        "service": "Pi-Mathematics CBC Academy API",
        "version": "1.0.0",
        "country": "Uganda",
    }


@app.get("/health", tags=["Health"])
async def health():
    return {"status": "healthy"}
