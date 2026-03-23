"""
main.py — Pi-Mathematics CBC Academy (OFFLINE VERSION)
═══════════════════════════════════════════════════════
Runs 100% on your PC. No internet required after setup.

Uses:
  - SQLite (local database, no Supabase needed)
  - Ollama (local AI, no Claude API needed)
  - FastAPI (web server students connect to via your WiFi)

Place in: C:\pi-mathematics\backend\main.py
Run with: python main.py
Access:   http://localhost:8000
Students: http://YOUR-IP:8000  (same WiFi)
═══════════════════════════════════════════════════════
"""

import sqlite3, os, uuid, hashlib, json, httpx
from datetime import datetime, timedelta
from pathlib import Path
from typing import Optional

from fastapi import FastAPI, HTTPException, Depends, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse, HTMLResponse
from pydantic import BaseModel

# ── Paths ──────────────────────────────────────────────────────────────────
BASE      = Path(r"C:\pi-mathematics")
DB_PATH   = BASE / "data" / "pi_math.db"
DATA_DIR  = BASE / "data"
UPLOADS   = BASE / "data" / "uploads"
FRONTEND  = BASE / "frontend"

for d in [DATA_DIR, UPLOADS, FRONTEND]:
    d.mkdir(parents=True, exist_ok=True)

# ── Ollama config ──────────────────────────────────────────────────────────
OLLAMA_HOST  = "http://localhost:11434"
OLLAMA_MODEL = "pi-math-aluga"

# ── App ────────────────────────────────────────────────────────────────────
app = FastAPI(title="Pi-Mathematics CBC Academy (Offline)", version="1.0.0")

app.add_middleware(CORSMiddleware,
    allow_origins=["*"],        # Local network access
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ══════════════════════════════════════════════════════════════════════════
#  DATABASE
# ══════════════════════════════════════════════════════════════════════════
def get_db():
    con = sqlite3.connect(str(DB_PATH))
    con.row_factory = sqlite3.Row
    try:
        yield con
    finally:
        con.close()


def init_db():
    """Create all tables if they don't exist yet."""
    con = sqlite3.connect(str(DB_PATH))
    con.executescript("""
    CREATE TABLE IF NOT EXISTS users(
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        email TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        role TEXT NOT NULL DEFAULT 'student',
        level TEXT,
        class TEXT,
        subject TEXT,
        plan TEXT DEFAULT 'trial',
        trial_start TEXT DEFAULT CURRENT_TIMESTAMP,
        ai_used INTEGER DEFAULT 0,
        ai_limit INTEGER DEFAULT 50,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS content(
        id TEXT PRIMARY KEY,
        teacher_id TEXT,
        title TEXT NOT NULL,
        description TEXT,
        type TEXT NOT NULL,
        level TEXT,
        class TEXT,
        topic_id TEXT,
        video_url TEXT,
        file_path TEXT,
        is_published INTEGER DEFAULT 1,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS chat_history(
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id TEXT NOT NULL,
        role TEXT NOT NULL,
        content TEXT NOT NULL,
        topic_id TEXT,
        has_image INTEGER DEFAULT 0,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS knowledge(
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        topic_id TEXT,
        class TEXT,
        question TEXT NOT NULL,
        answer TEXT NOT NULL,
        source TEXT DEFAULT 'teacher',
        quality INTEGER DEFAULT 80,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS discussions(
        id TEXT PRIMARY KEY,
        class_id TEXT NOT NULL,
        author_id TEXT,
        author_name TEXT,
        text TEXT,
        image_path TEXT,
        likes INTEGER DEFAULT 0,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS discussion_replies(
        id TEXT PRIMARY KEY,
        post_id TEXT NOT NULL,
        author_name TEXT,
        text TEXT NOT NULL,
        is_ai INTEGER DEFAULT 0,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS assignments(
        id TEXT PRIMARY KEY,
        teacher_id TEXT,
        title TEXT NOT NULL,
        class TEXT,
        questions TEXT NOT NULL,
        due_date TEXT,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
    """)
    con.commit()
    con.close()
    print("✅ Database ready:", DB_PATH)


# ══════════════════════════════════════════════════════════════════════════
#  AUTH
# ══════════════════════════════════════════════════════════════════════════
def hash_pw(pw: str) -> str:
    return hashlib.sha256(pw.encode()).hexdigest()

class SignupRequest(BaseModel):
    name: str; email: str; password: str; role: str = "student"
    level: Optional[str] = None; class_: Optional[str] = None
    subject: Optional[str] = None

class LoginRequest(BaseModel):
    email: str; password: str

@app.post("/auth/signup")
async def signup(req: SignupRequest, db: sqlite3.Connection = Depends(get_db)):
    existing = db.execute("SELECT id FROM users WHERE email=?", (req.email.lower(),)).fetchone()
    if existing:
        raise HTTPException(400, "Email already registered")
    uid = str(uuid.uuid4())
    db.execute("""INSERT INTO users(id,name,email,password_hash,role,level,class,subject)
                  VALUES(?,?,?,?,?,?,?,?)""",
        (uid, req.name, req.email.lower(), hash_pw(req.password),
         req.role, req.level, req.class_, req.subject))
    db.commit()
    user = db.execute("SELECT * FROM users WHERE id=?", (uid,)).fetchone()
    return {"token": uid, "user": dict(user)}     # Simple token = user ID for offline

@app.post("/auth/login")
async def login(req: LoginRequest, db: sqlite3.Connection = Depends(get_db)):
    user = db.execute("SELECT * FROM users WHERE email=? AND password_hash=?",
                      (req.email.lower(), hash_pw(req.password))).fetchone()
    if not user:
        raise HTTPException(401, "Email or password incorrect")
    return {"token": user["id"], "user": dict(user)}

@app.get("/auth/demo/{role}")
async def demo_login(role: str, db: sqlite3.Connection = Depends(get_db)):
    """Quick demo login for testing."""
    email = "teacher@pi.local" if role == "teacher" else "student@pi.local"
    user = db.execute("SELECT * FROM users WHERE email=?", (email,)).fetchone()
    if not user:
        uid = str(uuid.uuid4())
        if role == "teacher":
            db.execute("INSERT INTO users(id,name,email,password_hash,role,plan) VALUES(?,?,?,?,?,?)",
                (uid,"Mr. Ronnie K.",email,hash_pw("demo123"),"teacher","pro"))
        else:
            db.execute("INSERT INTO users(id,name,email,password_hash,role,level,class,subject) VALUES(?,?,?,?,?,?,?,?)",
                (uid,"Aisha Nakato",email,hash_pw("demo123"),"student","alevel","s5","principal"))
        db.commit()
        user = db.execute("SELECT * FROM users WHERE id=?", (uid,)).fetchone()
    return {"token": user["id"], "user": dict(user)}


# ══════════════════════════════════════════════════════════════════════════
#  ALUGA 2.0 — OFFLINE AI CHAT
# ══════════════════════════════════════════════════════════════════════════
SYSTEM_PROMPT = """You are Aluga 2.0, Uganda CBC mathematics tutor for Pi-Mathematics CBC Academy.
Teach O-Level (S1-S4) and A-Level (S5-S6) per the NCDC syllabus.
Always show full step-by-step working. State the topic number. Verify answers.
Use simple English for Ugandan students. Be encouraging. Focus on mathematics only."""


def search_knowledge(question: str, topic_id: str, db: sqlite3.Connection, limit: int = 4) -> str:
    """Search local knowledge base for relevant Q&A pairs."""
    rows = db.execute(
        "SELECT question, answer FROM knowledge WHERE topic_id=? ORDER BY quality DESC LIMIT ?",
        (topic_id, limit)
    ).fetchall() if topic_id else []

    if not rows:
        rows = db.execute(
            "SELECT question, answer FROM knowledge ORDER BY quality DESC LIMIT ?",
            (limit,)
        ).fetchall()

    if not rows:
        return ""

    context_parts = []
    for r in rows:
        context_parts.append(f"Q: {r['question']}\nA: {r['answer']}")
    return "\n\n".join(context_parts)


class ChatRequest(BaseModel):
    question: str
    user_id: str
    topic_context: Optional[str] = None
    topic_id: Optional[str] = None
    history: list = []

@app.post("/aluga/chat")
async def aluga_chat(req: ChatRequest, db: sqlite3.Connection = Depends(get_db)):
    """Chat with Aluga 2.0 — runs entirely on your local Ollama model."""

    # Check AI question limit for this user
    user = db.execute("SELECT ai_used, ai_limit, plan FROM users WHERE id=?", (req.user_id,)).fetchone()
    if user and user["plan"] != "pro" and user["plan"] != "teacher":
        if user["ai_used"] >= user["ai_limit"]:
            raise HTTPException(429, "AI question limit reached. Upgrade your plan.")

    # Get relevant knowledge from local database
    context = search_knowledge(req.question, req.topic_id, db)
    system = SYSTEM_PROMPT
    if context:
        system += f"\n\nRelevant teacher notes:\n{context}"
    if req.topic_context:
        system += f"\n\nStudent is studying: {req.topic_context}"

    # Build messages for Ollama
    messages = [{"role": "system", "content": system}]
    for h in req.history[-6:]:
        messages.append({"role": h.get("role","user"), "content": h.get("content","")})
    messages.append({"role": "user", "content": req.question})

    # Call local Ollama
    try:
        async with httpx.AsyncClient(timeout=60.0) as client:
            resp = await client.post(f"{OLLAMA_HOST}/api/chat", json={
                "model": OLLAMA_MODEL,
                "messages": messages,
                "stream": False,
                "options": {"temperature": 0.3, "num_predict": 800}
            })
            resp.raise_for_status()
            data = resp.json()
        answer = data["message"]["content"]
    except httpx.RequestError:
        raise HTTPException(503, "Ollama AI is not running. Start it with: ollama serve")
    except Exception as e:
        raise HTTPException(500, f"AI error: {str(e)}")

    # Save to chat history
    db.execute("INSERT INTO chat_history(user_id,role,content,topic_id) VALUES(?,?,?,?)",
               (req.user_id, "user", req.question, req.topic_id))
    db.execute("INSERT INTO chat_history(user_id,role,content,topic_id) VALUES(?,?,?,?)",
               (req.user_id, "assistant", answer, req.topic_id))
    # Increment usage counter
    db.execute("UPDATE users SET ai_used=ai_used+1 WHERE id=?", (req.user_id,))
    db.commit()

    return {"answer": answer, "model": OLLAMA_MODEL, "cost_ugx": 0}


@app.get("/aluga/model-status")
async def model_status():
    try:
        async with httpx.AsyncClient(timeout=3.0) as client:
            resp = await client.get(f"{OLLAMA_HOST}/api/tags")
            models = resp.json().get("models", [])
            loaded = any(m["name"].startswith("pi-math-aluga") for m in models)
        return {"using_custom_model": loaded, "model": OLLAMA_MODEL if loaded else None,
                "ollama_running": True, "cost_per_question_ugx": 0}
    except Exception:
        return {"using_custom_model": False, "ollama_running": False,
                "error": "Ollama not running. Run: ollama serve"}


# ══════════════════════════════════════════════════════════════════════════
#  CONTENT
# ══════════════════════════════════════════════════════════════════════════
@app.get("/content/")
async def list_content(class_: Optional[str] = None, topic_id: Optional[str] = None,
                        db: sqlite3.Connection = Depends(get_db)):
    q = "SELECT * FROM content WHERE is_published=1"
    params = []
    if class_:
        q += " AND class=?"; params.append(class_)
    if topic_id:
        q += " AND topic_id=?"; params.append(topic_id)
    q += " ORDER BY created_at DESC"
    rows = db.execute(q, params).fetchall()
    return [dict(r) for r in rows]

@app.post("/content/upload")
async def upload_content(
    title: str, type: str, level: str, class_: str, topic_id: str,
    teacher_id: str, video_url: Optional[str] = None,
    file: Optional[UploadFile] = File(None),
    db: sqlite3.Connection = Depends(get_db)
):
    cid = str(uuid.uuid4())
    file_path = None

    if file:
        ext = Path(file.filename).suffix
        dest = UPLOADS / f"{cid}{ext}"
        with open(dest, "wb") as f:
            f.write(await file.read())
        file_path = str(dest)

    db.execute("""INSERT INTO content(id,teacher_id,title,type,level,class,topic_id,video_url,file_path)
                  VALUES(?,?,?,?,?,?,?,?,?)""",
        (cid, teacher_id, title, type, level, class_, topic_id, video_url, file_path))
    db.commit()
    return {"id": cid, "message": "Content uploaded successfully"}


# ══════════════════════════════════════════════════════════════════════════
#  DISCUSSIONS
# ══════════════════════════════════════════════════════════════════════════
class PostRequest(BaseModel):
    class_id: str; author_id: str; author_name: str; text: str

@app.get("/discussions/{class_id}")
async def get_posts(class_id: str, db: sqlite3.Connection = Depends(get_db)):
    posts = db.execute(
        "SELECT * FROM discussions WHERE class_id=? ORDER BY created_at DESC LIMIT 50",
        (class_id,)).fetchall()
    result = []
    for p in posts:
        pd = dict(p)
        pd["replies"] = [dict(r) for r in db.execute(
            "SELECT * FROM discussion_replies WHERE post_id=? ORDER BY created_at",
            (p["id"],)).fetchall()]
        result.append(pd)
    return result

@app.post("/discussions/post")
async def create_post(req: PostRequest, db: sqlite3.Connection = Depends(get_db)):
    pid = str(uuid.uuid4())
    db.execute("INSERT INTO discussions(id,class_id,author_id,author_name,text) VALUES(?,?,?,?,?)",
               (pid, req.class_id, req.author_id, req.author_name, req.text))
    db.commit()
    return {"id": pid}

class ReplyRequest(BaseModel):
    post_id: str; author_name: str; text: str; is_ai: bool = False

@app.post("/discussions/reply")
async def create_reply(req: ReplyRequest, db: sqlite3.Connection = Depends(get_db)):
    rid = str(uuid.uuid4())
    db.execute("INSERT INTO discussion_replies(id,post_id,author_name,text,is_ai) VALUES(?,?,?,?,?)",
               (rid, req.post_id, req.author_name, req.text, 1 if req.is_ai else 0))
    db.commit()
    return {"id": rid}


# ══════════════════════════════════════════════════════════════════════════
#  KNOWLEDGE BASE (offline PDF ingestion result)
# ══════════════════════════════════════════════════════════════════════════
@app.get("/knowledge/")
async def list_knowledge(topic_id: Optional[str] = None, db: sqlite3.Connection = Depends(get_db)):
    if topic_id:
        rows = db.execute("SELECT * FROM knowledge WHERE topic_id=? ORDER BY quality DESC", (topic_id,)).fetchall()
    else:
        rows = db.execute("SELECT * FROM knowledge ORDER BY quality DESC LIMIT 100").fetchall()
    return [dict(r) for r in rows]

class KnowledgeItem(BaseModel):
    topic_id: str; class_: Optional[str] = None; question: str; answer: str
    source: str = "teacher"; quality: int = 85

@app.post("/knowledge/add")
async def add_knowledge(item: KnowledgeItem, db: sqlite3.Connection = Depends(get_db)):
    db.execute("INSERT INTO knowledge(topic_id,class,question,answer,source,quality) VALUES(?,?,?,?,?,?)",
               (item.topic_id, item.class_, item.question, item.answer, item.source, item.quality))
    db.commit()
    return {"message": "Added to Aluga knowledge base"}


# ══════════════════════════════════════════════════════════════════════════
#  SERVE FRONTEND (the Pi-Mathematics HTML/CSS/JS website)
# ══════════════════════════════════════════════════════════════════════════
# Copy your website files to C:\pi-mathematics\frontend\
# The server will serve index.html at the root

if FRONTEND.exists() and (FRONTEND / "index.html").exists():
    app.mount("/static", StaticFiles(directory=str(FRONTEND)), name="static")

    @app.get("/", response_class=HTMLResponse)
    async def serve_frontend():
        return FileResponse(str(FRONTEND / "index.html"))

@app.get("/health")
async def health():
    return {"status": "online", "mode": "offline-pc",
            "database": str(DB_PATH), "ai": OLLAMA_MODEL}


# ══════════════════════════════════════════════════════════════════════════
#  OFFLINE PDF INGEST (no OpenAI embeddings — uses keyword matching)
# ══════════════════════════════════════════════════════════════════════════
def ingest_pdf_offline(pdf_path: str, topic_id: str, class_: str = None):
    """
    Offline version of PDF ingestion.
    No OpenAI embeddings needed — extracts Q&A pairs using Claude-generated
    patterns and stores them in SQLite for keyword search.
    """
    import fitz      # pip install pymupdf
    import re

    doc = fitz.open(pdf_path)
    text = ""
    for page in doc:
        text += page.get_text()
    doc.close()

    # Split into paragraphs and store as knowledge chunks
    paragraphs = [p.strip() for p in re.split(r'\n{2,}', text) if len(p.strip()) > 80]

    con = sqlite3.connect(str(DB_PATH))
    count = 0
    for para in paragraphs:
        if any(kw in para.lower() for kw in ["=","equation","solve","find","calculate","proof","show"]):
            con.execute("INSERT INTO knowledge(topic_id,class,question,answer,source,quality) VALUES(?,?,?,?,?,?)",
                       (topic_id, class_, f"[From notes] {para[:120]}...", para, "teacher_pdf", 75))
            count += 1
    con.commit()
    con.close()
    print(f"✅ Ingested {count} knowledge chunks from {pdf_path}")
    return count


# ══════════════════════════════════════════════════════════════════════════
#  STARTUP
# ══════════════════════════════════════════════════════════════════════════
@app.on_event("startup")
async def startup():
    init_db()
    print("\n" + "═"*50)
    print("  π Pi-Mathematics CBC Academy")
    print("  Mode: OFFLINE (SQLite + Ollama)")
    print("  Students access via: http://YOUR-IP:8000")
    print("═"*50 + "\n")


if __name__ == "__main__":
    import uvicorn
    # Find local IP for display
    import socket
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(("8.8.8.8", 80))
        local_ip = s.getsockname()[0]
        s.close()
    except Exception:
        local_ip = "localhost"

    print(f"\n  Your PC IP: {local_ip}")
    print(f"  Students open: http://{local_ip}:8000\n")

    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=False, log_level="info")
