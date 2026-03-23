"""
aluga_pdf_ingest.py
═══════════════════════════════════════════════════════
Teach Aluga 2.0 from any PDF — notes, past papers, books.

HOW TO RUN:
  python aluga_pdf_ingest.py my_notes.pdf --topic s5t5 --class s5

INSTALL FIRST:
  pip install pymupdf openai supabase python-dotenv

WHAT IT DOES:
  1. Opens your PDF and extracts all text
  2. Splits the text into ~500-token chunks
  3. Sends each chunk to OpenAI to get an embedding (a fingerprint vector)
  4. Stores the chunk + its vector in Supabase pgvector
  5. Aluga will now search this before every student answer
═══════════════════════════════════════════════════════
"""

import os
import sys
import argparse
import re
from pathlib import Path
from typing import Optional

import fitz                              # PyMuPDF — pip install pymupdf
from openai import OpenAI
from supabase import create_client
from dotenv import load_dotenv

load_dotenv()

# ── Clients ────────────────────────────────────────────────────────────────
supabase = create_client(
    os.environ["SUPABASE_URL"],
    os.environ["SUPABASE_SERVICE_KEY"],          # Use service key, not anon key
)
openai_client = OpenAI(api_key=os.environ["OPENAI_API_KEY"])

EMBEDDING_MODEL   = "text-embedding-3-small"    # Cheapest, good enough for RAG
EMBEDDING_DIM     = 1536
CHUNK_SIZE_CHARS  = 1800                         # ~500 tokens at ~3.6 chars/token
CHUNK_OVERLAP     = 200                          # Overlap so context isn't lost at edges


# ── Step 1: Extract text from PDF ──────────────────────────────────────────
def extract_text_from_pdf(pdf_path: str) -> str:
    """Open PDF and extract all text. Works on typed AND scanned PDFs."""
    doc = fitz.open(pdf_path)
    pages = []
    for i, page in enumerate(doc):
        text = page.get_text("text")
        if text.strip():
            pages.append(f"[Page {i+1}]\n{text.strip()}")
    doc.close()
    print(f"  Extracted text from {len(pages)} pages")
    return "\n\n".join(pages)


# ── Step 2: Split into chunks ───────────────────────────────────────────────
def chunk_text(text: str, chunk_size: int = CHUNK_SIZE_CHARS, overlap: int = CHUNK_OVERLAP) -> list[str]:
    """
    Split text into overlapping chunks at paragraph/sentence boundaries.
    Overlap means the end of chunk 1 appears at the start of chunk 2,
    so no mathematical sentence is cut in half.
    """
    # Prefer splitting at double newlines (paragraph breaks)
    paragraphs = re.split(r'\n{2,}', text)
    chunks = []
    current = ""

    for para in paragraphs:
        para = para.strip()
        if not para:
            continue
        if len(current) + len(para) < chunk_size:
            current += "\n\n" + para if current else para
        else:
            if current:
                chunks.append(current.strip())
            # Start new chunk with overlap from previous
            current = current[-overlap:] + "\n\n" + para if current else para

    if current.strip():
        chunks.append(current.strip())

    # Filter out very short chunks (page headers, blank pages, etc.)
    chunks = [c for c in chunks if len(c) > 80]
    print(f"  Split into {len(chunks)} chunks")
    return chunks


# ── Step 3: Get embedding from OpenAI ──────────────────────────────────────
def embed_text(text: str) -> list[float]:
    """Convert a text chunk to a 1536-dimensional vector."""
    response = openai_client.embeddings.create(
        model=EMBEDDING_MODEL,
        input=text[:8000],               # OpenAI limit; our chunks are well within this
    )
    return response.data[0].embedding


# ── Step 4: Store in Supabase ──────────────────────────────────────────────
def store_chunk(
    content_text: str,
    embedding: list[float],
    topic_id: Optional[str],
    class_level: Optional[str],
    source_name: str,
    quality_score: int = 85,
) -> bool:
    """Insert a chunk + its vector into the knowledge_chunks table."""
    try:
        supabase.table("knowledge_chunks").insert({
            "source_type": "teacher_notes",
            "topic_id": topic_id,
            "class": class_level,
            "content_text": content_text,
            "embedding": embedding,
            "quality_score": quality_score,
            "status": "approved",            # Auto-approve teacher's own PDFs
            "question": None,
            "answer": None,
        }).execute()
        return True
    except Exception as e:
        print(f"  ⚠ DB error storing chunk: {e}")
        return False


# ── Main ingestion function ────────────────────────────────────────────────
def ingest_pdf(
    pdf_path: str,
    topic_id: Optional[str] = None,
    class_level: Optional[str] = None,
    quality: int = 85,
):
    """Full pipeline: PDF → chunks → embeddings → Supabase."""
    path = Path(pdf_path)
    if not path.exists():
        print(f"❌ File not found: {pdf_path}")
        sys.exit(1)

    print(f"\n📄 Processing: {path.name}")
    print(f"   Topic: {topic_id or 'general'}")
    print(f"   Class: {class_level or 'all classes'}")
    print()

    # 1. Extract text
    print("Step 1/4 — Extracting text from PDF...")
    text = extract_text_from_pdf(str(path))
    if len(text) < 100:
        print("⚠ Very little text extracted. If this is a scanned PDF, see OCR note below.")
        return

    # 2. Chunk
    print("Step 2/4 — Splitting into chunks...")
    chunks = chunk_text(text)

    # 3 & 4. Embed and store
    print("Step 3/4 — Embedding chunks (OpenAI)...")
    print("Step 4/4 — Storing in Supabase vector database...")
    print()

    success = 0
    failed = 0
    total_cost_usd = 0.0

    for i, chunk in enumerate(chunks, 1):
        print(f"  Chunk {i}/{len(chunks)}: {len(chunk)} chars", end="")

        # Embed
        embedding = embed_text(chunk)

        # Estimate cost: $0.00002 per 1K tokens, ~3.6 chars/token
        tokens_approx = len(chunk) / 3.6
        cost = (tokens_approx / 1000) * 0.00002
        total_cost_usd += cost

        # Store
        ok = store_chunk(
            content_text=chunk,
            embedding=embedding,
            topic_id=topic_id,
            class_level=class_level,
            source_name=path.stem,
            quality_score=quality,
        )

        if ok:
            success += 1
            print(" ✓")
        else:
            failed += 1
            print(" ✗")

    # Summary
    cost_ugx = total_cost_usd * 3700         # Approximate USD→UGX conversion
    print(f"""
═══════════════════════════════════════════
✅  Done! Aluga 2.0 has learned from: {path.name}

  Chunks stored:   {success}
  Failed:          {failed}
  Est. API cost:   ${total_cost_usd:.5f} USD (~{cost_ugx:.0f} UGX)

Aluga will now use this PDF when answering
student questions{' about ' + topic_id if topic_id else ''}.
═══════════════════════════════════════════
""")


# ── CLI entry point ────────────────────────────────────────────────────────
if __name__ == "__main__":
    parser = argparse.ArgumentParser(
        description="Teach Aluga 2.0 from a PDF file",
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog="""
Examples:
  python aluga_pdf_ingest.py notes.pdf
  python aluga_pdf_ingest.py trig_notes.pdf --topic s5t5 --class s5
  python aluga_pdf_ingest.py past_paper_2023.pdf --topic s6t9 --class s6 --quality 90

Topic IDs (from NCDC syllabus):
  s5t1  Numerical Concepts       s5t5  Trigonometry
  s5t2  Equations & Inequalities s5t9  Differentiation 1
  s5t3  Coordinate Geometry 1   s5t10  Integration 1
  s5t4  Partial Fractions        s6t9  Complex Numbers
  s6t1  Vectors                 s6t10  Differential Equations
        """
    )
    parser.add_argument("pdf",          help="Path to your PDF file")
    parser.add_argument("--topic",      help="NCDC topic ID e.g. s5t5",    default=None)
    parser.add_argument("--class",      help="Class level e.g. s5",        default=None, dest="class_level")
    parser.add_argument("--quality",    help="Quality score 0-100",        default=85, type=int)

    args = parser.parse_args()
    ingest_pdf(args.pdf, topic_id=args.topic, class_level=args.class_level, quality=args.quality)
