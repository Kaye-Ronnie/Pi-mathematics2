"""
04_serve_with_ollama.py
════════════════════════════════════════════════════════════════
STEP 4 of 4 — Serve your trained model with Ollama.

Run this on your server (Railway, VPS, or even your own computer).
Students talk to this instead of the Claude API = zero per-question cost.

SETUP ON SERVER:
  1. Install Ollama:  curl -fsSL https://ollama.ai/install.sh | sh
  2. Copy your GGUF file to server
  3. Run this script: python 04_serve_with_ollama.py

INTEGRATION:
  In your FastAPI backend, set USE_CUSTOM_MODEL=true in .env
  The aluga router will automatically switch from Claude to your model.
════════════════════════════════════════════════════════════════
"""

import os
import json
import subprocess
import httpx
from pathlib import Path
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from dotenv import load_dotenv

load_dotenv()

# ── Configuration ──────────────────────────────────────────────────────────
OLLAMA_HOST     = os.environ.get("OLLAMA_HOST", "http://localhost:11434")
GGUF_PATH       = os.environ.get("GGUF_PATH", "./pi_math_lora_adapter_gguf/model-q4_k_m.gguf")
MODEL_NAME      = "pi-math-aluga"
USE_CUSTOM_MODEL = os.environ.get("USE_CUSTOM_MODEL", "false").lower() == "true"

# The Modelfile defines how Ollama loads your GGUF with the right system prompt
MODELFILE = f"""FROM {GGUF_PATH}

SYSTEM """
MODELFILE += '''"You are Aluga 2.0, a Uganda CBC mathematics tutor for Pi-Mathematics CBC Academy.

You teach O-Level (S1-S4) and A-Level (S5-S6) following the NCDC syllabus.

Always:
- Show every step of working — UACE/UCE marks are awarded for method
- State which NCDC topic number you are applying
- Verify answers by substitution where possible
- Use simple language for Ugandan secondary students
- Be encouraging and build confidence
- Box or clearly state the final answer
- Focus exclusively on mathematics"

PARAMETER temperature 0.3
PARAMETER top_p 0.9
PARAMETER num_ctx 4096
PARAMETER stop "<|end|>"
PARAMETER stop "<|user|>"
'''


def setup_ollama_model():
    """Register your GGUF file with Ollama using a Modelfile."""
    gguf = Path(GGUF_PATH)
    if not gguf.exists():
        raise FileNotFoundError(
            f"GGUF file not found at {GGUF_PATH}\n"
            "Download it from Colab or Supabase first."
        )

    # Write Modelfile
    modelfile_path = Path("./Modelfile")
    modelfile_path.write_text(MODELFILE)

    # Register with Ollama
    print(f"Registering {MODEL_NAME} with Ollama...")
    result = subprocess.run(
        ["ollama", "create", MODEL_NAME, "-f", str(modelfile_path)],
        capture_output=True, text=True
    )

    if result.returncode == 0:
        print(f"✅ Model '{MODEL_NAME}' registered with Ollama")
    else:
        print(f"Error: {result.stderr}")
        raise RuntimeError(f"Failed to create Ollama model: {result.stderr}")


async def chat_with_custom_model(
    question: str,
    topic_context: str = None,
    history: list = None,
) -> dict:
    """Send a question to your custom Ollama model."""
    history = history or []

    # Build messages
    messages = []
    for h in history[-6:]:    # Last 3 exchanges for context
        messages.append({"role": h["role"], "content": h["content"]})

    prompt = question
    if topic_context:
        prompt = f"[Topic: {topic_context}]\n{question}"

    messages.append({"role": "user", "content": prompt})

    async with httpx.AsyncClient(timeout=60.0) as client:
        response = await client.post(
            f"{OLLAMA_HOST}/api/chat",
            json={
                "model": MODEL_NAME,
                "messages": messages,
                "stream": False,
                "options": {
                    "temperature": 0.3,
                    "num_predict": 1024,
                }
            }
        )
        response.raise_for_status()
        data = response.json()

    answer = data["message"]["content"]
    tokens = data.get("eval_count", 0) + data.get("prompt_eval_count", 0)

    return {
        "answer": answer,
        "tokens_used": tokens,
        "model": MODEL_NAME,
        "cost_ugx": 0,          # Your own model — no per-question charge
    }


async def is_ollama_running() -> bool:
    """Check if Ollama is available."""
    try:
        async with httpx.AsyncClient(timeout=3.0) as client:
            resp = await client.get(f"{OLLAMA_HOST}/api/tags")
            return resp.status_code == 200
    except Exception:
        return False


async def is_model_loaded() -> bool:
    """Check if pi-math-aluga model is available in Ollama."""
    try:
        async with httpx.AsyncClient(timeout=3.0) as client:
            resp = await client.get(f"{OLLAMA_HOST}/api/tags")
            models = resp.json().get("models", [])
            return any(m["name"].startswith(MODEL_NAME) for m in models)
    except Exception:
        return False


# ═══════════════════════════════════════════════════════════════════════════
# UPDATED aluga/router.py — drop-in replacement that uses your model
# when USE_CUSTOM_MODEL=true, falls back to Claude when false
# ═══════════════════════════════════════════════════════════════════════════

router = APIRouter()


class ChatRequest(BaseModel):
    question: str
    topic_context: str = None
    history: list = []
    image_b64: str = None
    image_mime: str = None


class ChatResponse(BaseModel):
    answer: str
    tokens_used: int
    model: str
    cost_ugx: float


@router.post("/chat", response_model=ChatResponse)
async def aluga_chat(req: ChatRequest):
    """
    Main Aluga 2.0 chat endpoint.
    Automatically uses your custom model if available, Claude as fallback.
    """
    if USE_CUSTOM_MODEL and await is_ollama_running() and await is_model_loaded():
        # Use your own fine-tuned model — free per question
        if req.image_b64:
            # Custom model doesn't support images — fall back to Claude for those
            result = await _claude_fallback(req)
        else:
            result = await chat_with_custom_model(
                question=req.question,
                topic_context=req.topic_context,
                history=req.history,
            )
    else:
        # Fall back to Claude API
        result = await _claude_fallback(req)

    return ChatResponse(**result)


async def _claude_fallback(req: ChatRequest) -> dict:
    """Fall back to Claude API when custom model unavailable or for images."""
    import anthropic as a
    client = a.Anthropic(api_key=os.environ["ANTHROPIC_API_KEY"])

    from app.aluga.service import ALUGA_SYSTEM_PROMPT
    messages = req.history or []
    user_content = []
    if req.image_b64:
        user_content.append({"type": "image", "source": {"type": "base64", "media_type": req.image_mime, "data": req.image_b64}})
    if req.question:
        user_content.append({"type": "text", "text": req.question})

    messages_for_claude = [*messages, {"role": "user", "content": user_content if len(user_content) > 1 else req.question}]

    response = client.messages.create(
        model="claude-sonnet-4-20250514",
        max_tokens=1000,
        system=ALUGA_SYSTEM_PROMPT,
        messages=messages_for_claude,
    )
    tokens = response.usage.input_tokens + response.usage.output_tokens
    cost_ugx = (tokens / 1000) * 0.015 * 3700       # Rough cost estimate

    return {
        "answer": response.content[0].text,
        "tokens_used": tokens,
        "model": "claude-sonnet-4-20250514",
        "cost_ugx": round(cost_ugx, 2),
    }


@router.get("/model-status")
async def model_status():
    """Check which model is currently serving students."""
    ollama_ok    = await is_ollama_running()
    model_loaded = await is_model_loaded() if ollama_ok else False
    using_custom = USE_CUSTOM_MODEL and ollama_ok and model_loaded

    return {
        "using_custom_model": using_custom,
        "custom_model_name": MODEL_NAME if using_custom else None,
        "ollama_running": ollama_ok,
        "model_loaded": model_loaded,
        "fallback": "claude-sonnet-4-20250514",
        "cost_per_question_ugx": 0 if using_custom else "~10",
    }


# ── CLI: setup Ollama model from command line ─────────────────────────────
if __name__ == "__main__":
    import argparse
    p = argparse.ArgumentParser()
    p.add_argument("--setup", action="store_true", help="Register GGUF with Ollama")
    p.add_argument("--test",  action="store_true", help="Test the model with a maths question")
    p.add_argument("--gguf",  help="Path to GGUF file", default=GGUF_PATH)
    args = p.parse_args()

    if args.setup:
        if args.gguf:
            global GGUF_PATH
            GGUF_PATH = args.gguf
        setup_ollama_model()

    elif args.test:
        import asyncio
        async def test():
            ok = await is_ollama_running()
            if not ok:
                print("❌ Ollama is not running. Start it with: ollama serve")
                return
            loaded = await is_model_loaded()
            if not loaded:
                print(f"❌ Model '{MODEL_NAME}' not loaded. Run with --setup first.")
                return

            questions = [
                "Differentiate y = sin²(3x) and find the value at x = π/6.",
                "Solve 2x² - 5x - 3 = 0 by factorisation.",
                "A man invests UGX 2,400,000 at 8% per annum compound interest. Find the amount after 3 years.",
            ]
            for q in questions:
                print(f"\nQ: {q}")
                result = await chat_with_custom_model(q)
                print(f"A: {result['answer'][:300]}...")
                print(f"   (tokens: {result['tokens_used']}, cost: UGX {result['cost_ugx']})")

        asyncio.run(test())
    else:
        p.print_help()
