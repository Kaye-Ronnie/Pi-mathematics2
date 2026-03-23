"""
app/config.py — All environment variables in one place
Copy .env.example to .env and fill in your actual values
"""

from pydantic_settings import BaseSettings
from typing import List


class Settings(BaseSettings):

    # ── App ───────────────────────────────────────────────────────
    APP_NAME: str = "Pi-Mathematics CBC Academy"
    DEBUG: bool = False
    SECRET_KEY: str                          # Generate with: openssl rand -hex 32
    JWT_ALGORITHM: str = "HS256"
    JWT_EXPIRE_HOURS: int = 24 * 7          # 1 week

    ALLOWED_ORIGINS: List[str] = [
        "https://pi-mathematics.ac.ug",
        "https://www.pi-mathematics.ac.ug",
        "capacitor://localhost",             # Android app
        "http://localhost:5173",             # Local Vite dev
    ]

    # ── Supabase ──────────────────────────────────────────────────
    SUPABASE_URL: str                        # From Supabase dashboard → Settings → API
    SUPABASE_SERVICE_KEY: str               # Service role key (NOT anon key — keep secret)
    SUPABASE_ANON_KEY: str                  # Anon key (safe to use in frontend)
    DATABASE_URL: str                        # PostgreSQL connection string (from Supabase)

    # ── Anthropic (Aluga 2.0) ─────────────────────────────────────
    ANTHROPIC_API_KEY: str                   # From console.anthropic.com
    ALUGA_MODEL: str = "claude-sonnet-4-20250514"
    ALUGA_MAX_TOKENS: int = 1000

    # ── OpenAI (for RAG embeddings) ───────────────────────────────
    # Using OpenAI's text-embedding-3-small (cheaper than ada-002)
    OPENAI_API_KEY: str
    EMBEDDING_MODEL: str = "text-embedding-3-small"
    EMBEDDING_DIMENSIONS: int = 1536

    # ── MTN Mobile Money ──────────────────────────────────────────
    MTN_MOMO_BASE_URL: str = "https://sandbox.momoapi.mtn.com"  # Change to prod URL
    MTN_MOMO_SUBSCRIPTION_KEY: str          # From MTN developer portal
    MTN_MOMO_API_USER: str                  # UUID you generate
    MTN_MOMO_API_KEY: str
    MTN_MOMO_ENVIRONMENT: str = "sandbox"   # Change to 'production' when ready
    MTN_CALLBACK_URL: str = "https://api.pi-mathematics.ac.ug/payments/mtn/callback"

    # ── Airtel Money ──────────────────────────────────────────────
    AIRTEL_BASE_URL: str = "https://openapi.airtel.africa"
    AIRTEL_CLIENT_ID: str
    AIRTEL_CLIENT_SECRET: str
    AIRTEL_CALLBACK_URL: str = "https://api.pi-mathematics.ac.ug/payments/airtel/callback"
    AIRTEL_COUNTRY: str = "UG"
    AIRTEL_CURRENCY: str = "UGX"

    # ── Supabase Storage buckets ──────────────────────────────────
    BUCKET_CONTENT: str = "pi-content"      # For PDF notes, past papers
    BUCKET_IMAGES: str = "pi-images"        # For discussion photos, profile pics
    BUCKET_ALUGA: str = "pi-aluga-images"   # For photos uploaded to Aluga

    # ── Weekly / Monthly prices (UGX) ────────────────────────────
    PRICE_WEEKLY_UGX: int = 8000
    PRICE_MONTHLY_UGX: int = 40000

    # ── AI question limits per plan ───────────────────────────────
    LIMIT_GUEST: int = 5
    LIMIT_TRIAL: int = 50
    LIMIT_WEEKLY: int = 200
    LIMIT_MONTHLY: int = 999999             # Effectively unlimited

    class Config:
        env_file = ".env"
        case_sensitive = True


settings = Settings()
