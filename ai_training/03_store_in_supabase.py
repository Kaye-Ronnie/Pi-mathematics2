"""
03_store_in_supabase.py
════════════════════════════════════════════════════════════════
STEP 3 of 4 — Store your trained LoRA adapter in Supabase.

Run this on your computer after downloading the adapter from Colab.

Install:  pip install supabase python-dotenv
Run:      python 03_store_in_supabase.py ./pi_math_lora_adapter.zip
════════════════════════════════════════════════════════════════
"""

import os
import sys
import json
import hashlib
from pathlib import Path
from datetime import datetime
from dotenv import load_dotenv
from supabase import create_client

load_dotenv()

supa = create_client(os.environ["SUPABASE_URL"], os.environ["SUPABASE_SERVICE_KEY"])

MODEL_BUCKET = "pi-models"      # Create this bucket in Supabase Storage → New bucket


def create_model_tables():
    """
    Run this SQL in Supabase SQL Editor first:

    CREATE TABLE IF NOT EXISTS ai_models (
        id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        version      TEXT NOT NULL,           -- e.g. 'v1.0', 'v1.1'
        base_model   TEXT NOT NULL,           -- 'phi-3.5-mini-instruct'
        adapter_path TEXT NOT NULL,           -- Supabase Storage path
        gguf_path    TEXT,                    -- GGUF file path for Ollama
        training_samples INTEGER,             -- How many Q&A pairs used
        final_loss   FLOAT,                   -- Training loss at end
        topics_covered TEXT[],               -- Which NCDC topics it covers
        description  TEXT,
        is_active    BOOLEAN DEFAULT FALSE,   -- Only one version active at a time
        created_at   TIMESTAMPTZ DEFAULT NOW(),
        activated_at TIMESTAMPTZ
    );

    CREATE TABLE IF NOT EXISTS ai_training_runs (
        id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        model_id     UUID REFERENCES ai_models(id),
        run_date     TIMESTAMPTZ DEFAULT NOW(),
        new_samples  INTEGER,                 -- New Q&A pairs added this run
        total_samples INTEGER,               -- Total training samples so far
        improvement_notes TEXT
    );
    """
    print("  SQL table note printed above — run in Supabase SQL Editor if not done yet")


def file_hash(path: Path) -> str:
    """Get MD5 of a file for integrity checking."""
    h = hashlib.md5()
    with open(path, "rb") as f:
        while chunk := f.read(8192):
            h.update(chunk)
    return h.hexdigest()


def upload_model(zip_path: str, version: str = None, training_samples: int = 0, final_loss: float = 0.0):
    """Upload LoRA adapter zip to Supabase Storage and record in database."""

    zip_file = Path(zip_path)
    if not zip_file.exists():
        print(f"Error: File not found: {zip_path}")
        sys.exit(1)

    # Auto-version if not specified
    if not version:
        version = f"v{datetime.now().strftime('%Y.%m.%d')}"

    storage_path = f"adapters/{version}/adapter.zip"

    print(f"\nUploading Pi-Mathematics AI model {version}")
    print(f"  File: {zip_file.name} ({zip_file.stat().st_size / 1024 / 1024:.1f} MB)")
    print(f"  Destination: {MODEL_BUCKET}/{storage_path}")

    # Upload to Supabase Storage
    with open(zip_file, "rb") as f:
        data = f.read()

    result = supa.storage.from_(MODEL_BUCKET).upload(
        path=storage_path,
        file=data,
        file_options={"content-type": "application/zip"},
    )

    print(f"  Upload result: {result}")

    # Get public URL (or signed URL if bucket is private)
    try:
        url = supa.storage.from_(MODEL_BUCKET).get_public_url(storage_path)
    except Exception:
        url = supa.storage.from_(MODEL_BUCKET).create_signed_url(storage_path, expires_in=86400 * 365)["signedURL"]

    # Record in database
    model_record = {
        "version": version,
        "base_model": "phi-3.5-mini-instruct",
        "adapter_path": storage_path,
        "training_samples": training_samples,
        "final_loss": final_loss,
        "topics_covered": [
            "s5t1", "s5t2", "s5t3", "s5t4", "s5t5", "s5t6",
            "s5t9", "s5t10", "s5t11", "s5t12", "s5t14",
            "s6t1", "s6t2", "s6t3", "s6t9", "s6t10",
            "s4t1", "s3t3", "s3t4"
        ],
        "description": f"Pi-Mathematics CBC Academy — Uganda NCDC maths model trained on {training_samples} Q&A pairs",
        "is_active": False,
    }

    db_result = supa.table("ai_models").insert(model_record).execute()
    model_id = db_result.data[0]["id"]

    print(f"""
✅ Model stored successfully!

  Version:          {version}
  Storage path:     {storage_path}
  Database ID:      {model_id}
  File hash:        {file_hash(zip_file)}

To activate this model version:
  python 03_store_in_supabase.py --activate {model_id}

To download and use:
  python 04_serve_with_ollama.py --model-id {model_id}
""")

    return model_id


def activate_model(model_id: str):
    """Set one model version as active (deactivates all others)."""
    # Deactivate all versions
    supa.table("ai_models").update({"is_active": False}).neq("id", "00000000-0000-0000-0000-000000000000").execute()

    # Activate chosen version
    result = supa.table("ai_models").update({
        "is_active": True,
        "activated_at": datetime.now().isoformat(),
    }).eq("id", model_id).execute()

    print(f"✅ Model {model_id} is now active")
    return result


def list_models():
    """Show all stored model versions."""
    result = supa.table("ai_models").select("*").order("created_at", desc=True).execute()
    print(f"\nStored Pi-Mathematics AI models ({len(result.data)} versions):\n")
    for m in result.data:
        status = "ACTIVE" if m["is_active"] else "stored"
        print(f"  {m['version']:12} | {status:8} | {m['training_samples']:5} samples | loss: {m.get('final_loss', 0):.4f} | {m['created_at'][:10]}")


if __name__ == "__main__":
    import argparse
    parser = argparse.ArgumentParser()
    parser.add_argument("zip_path", nargs="?", help="Path to adapter zip file")
    parser.add_argument("--version", help="Version tag e.g. v1.0", default=None)
    parser.add_argument("--samples", help="Number of training samples", type=int, default=0)
    parser.add_argument("--loss", help="Final training loss", type=float, default=0.0)
    parser.add_argument("--activate", help="Activate a model by ID", default=None)
    parser.add_argument("--list", action="store_true", help="List all stored models")

    args = parser.parse_args()

    if args.list:
        list_models()
    elif args.activate:
        activate_model(args.activate)
    elif args.zip_path:
        create_model_tables()
        upload_model(args.zip_path, args.version, args.samples, args.loss)
    else:
        parser.print_help()
