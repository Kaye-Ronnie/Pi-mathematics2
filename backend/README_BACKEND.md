# Pi-Mathematics CBC Academy — Backend

Python (FastAPI) + Supabase backend for the Pi-Mathematics CBC Academy platform.

## Architecture

```
Browser / Android App
        │
        ▼
  FastAPI (Python)          ← This repository
  api.pi-mathematics.ac.ug
        │
        ├── Supabase (PostgreSQL + pgvector)   ← Database + file storage
        ├── Anthropic API (Claude)             ← Aluga 2.0 AI tutor
        ├── OpenAI API (text-embedding)        ← RAG vector embeddings
        ├── MTN Mobile Money API               ← Student payments
        └── Airtel Money API                   ← Student payments
```

## Local Setup

### 1. Clone and install

```bash
git clone https://github.com/YOUR-USERNAME/pi-mathematics-backend.git
cd pi-mathematics-backend

python -m venv venv
source venv/bin/activate          # Windows: venv\Scripts\activate
pip install -r requirements.txt
```

### 2. Configure environment

```bash
cp .env.example .env
# Edit .env with your actual API keys
```

### 3. Set up Supabase

1. Create a free project at [supabase.com](https://supabase.com)
2. Open SQL Editor → run `supabase/schema.sql`
3. Run `supabase/rls.sql`
4. Go to Storage → create 3 buckets:
   - `pi-content` (for PDFs, notes) — private
   - `pi-images` (for discussion photos) — private
   - `pi-aluga-images` (for Aluga photo uploads) — private
5. Enable pgvector: SQL Editor → `CREATE EXTENSION IF NOT EXISTS vector;`

### 4. Run locally

```bash
uvicorn app.main:app --reload --port 8000
```

API docs available at: `http://localhost:8000/docs`

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| POST | `/auth/signup` | Create account |
| POST | `/auth/login` | Sign in, get JWT |
| GET | `/users/me` | Get current user |
| PUT | `/users/me` | Update profile |
| GET | `/content/` | List content by class/topic |
| POST | `/content/upload` | Upload video URL or PDF |
| POST | `/aluga/chat` | Send message to Aluga 2.0 |
| POST | `/aluga/chat-with-image` | Send photo to Aluga 2.0 |
| POST | `/aluga/train` | Add Q&A to knowledge base |
| POST | `/aluga/approve/{id}` | Approve training sample |
| GET | `/discussions/{class_id}` | Get posts for a class |
| POST | `/discussions/post` | Create a new post |
| POST | `/discussions/reply` | Reply to a post |
| POST | `/payments/mtn/initiate` | Start MTN MoMo payment |
| POST | `/payments/mtn/callback` | MTN webhook |
| POST | `/payments/airtel/initiate` | Start Airtel payment |
| POST | `/payments/airtel/callback` | Airtel webhook |

## Deployment

### Recommended: Railway.app (easiest for Uganda)

```bash
# Install Railway CLI
npm install -g @railway/cli

# Login and deploy
railway login
railway init
railway up
```

Set all `.env` variables in Railway dashboard → Variables.

### Alternative: Render.com

1. Connect your GitHub repository
2. Set start command: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
3. Add environment variables in Render dashboard

### Custom server (VPS)

```bash
# Install on Ubuntu server
apt update && apt install python3-pip python3-venv nginx

# Clone and setup
git clone ... && cd pi-mathematics-backend
python3 -m venv venv && source venv/bin/activate
pip install -r requirements.txt

# Run with gunicorn
gunicorn app.main:app -w 4 -k uvicorn.workers.UvicornWorker --bind 0.0.0.0:8000

# Set up nginx reverse proxy
# Point api.pi-mathematics.ac.ug → localhost:8000
```

## Payment Setup

### MTN Mobile Money
1. Register at [momodeveloper.mtn.com](https://momodeveloper.mtn.com)
2. Subscribe to the "Collections" product
3. Get your Subscription Key from the dashboard
4. Generate API User and API Key using their Postman collection
5. Test in sandbox with numbers: `46733123450`

### Airtel Money
1. Register at [developers.airtel.africa](https://developers.airtel.africa)
2. Create an application → get Client ID and Secret
3. Test in sandbox

## Costs (monthly estimates)

| Service | Free tier | Paid |
|---------|-----------|------|
| Supabase | 500MB DB, 1GB storage | $25/month |
| Railway / Render | 500 hours/month | $7–20/month |
| Anthropic (Aluga) | Pay per use | ~UGX 0.3 per question |
| OpenAI (embeddings) | Pay per use | ~$0.002 per 1000 pages |
| **Total at 200 students** | | **~$35/month = ~130,000 UGX** |

Revenue at 200 students on monthly plan: 200 × 40,000 = **8,000,000 UGX/month**

## Repository

This backend repository should be **separate** from the website repository:

```
GitHub repositories:
├── pi-mathematics-website      ← index.html only (GitHub Pages)
└── pi-mathematics-backend      ← This FastAPI backend (Railway/Render)
```

The React/Capacitor Android app is a third repository:
```
└── pi-mathematics-app          ← React + Capacitor (builds to Android APK)
```
