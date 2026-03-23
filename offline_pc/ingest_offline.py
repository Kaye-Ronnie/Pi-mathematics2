"""
ingest_offline.py — Teach Aluga 2.0 from PDF (no internet needed)
═══════════════════════════════════════════════════════════════════
Run: python ingest_offline.py my_notes.pdf --topic s5t5 --class s5

Install PyMuPDF first (while online):
  pip install pymupdf
Or offline:
  pip install --no-index --find-links=C:\pi-math-packages pymupdf
"""

import sqlite3, re, sys, argparse
from pathlib import Path
try:
    import fitz     # PyMuPDF
except ImportError:
    print("ERROR: PyMuPDF not installed. Run: pip install pymupdf")
    sys.exit(1)

DB_PATH = r"C:\pi-mathematics\data\pi_math.db"


def extract_text(pdf_path: str) -> str:
    doc = fitz.open(pdf_path)
    pages = []
    for i, page in enumerate(doc):
        t = page.get_text()
        if t.strip():
            pages.append(f"[Page {i+1}]\n{t.strip()}")
    doc.close()
    return "\n\n".join(pages)


def split_into_chunks(text: str, size: int = 1200) -> list[str]:
    paragraphs = re.split(r'\n{2,}', text)
    chunks, current = [], ""
    for para in paragraphs:
        para = para.strip()
        if not para:
            continue
        if len(current) + len(para) < size:
            current += "\n\n" + para if current else para
        else:
            if current:
                chunks.append(current.strip())
            current = para
    if current.strip():
        chunks.append(current.strip())
    return [c for c in chunks if len(c) > 60]


def is_math_content(text: str) -> bool:
    """Rough filter — keep chunks with mathematical content."""
    math_words = ["=","solve","find","calculate","prove","show","differentiate",
                  "integrate","equation","formula","theorem","proof","value",
                  "maximum","minimum","gradient","angle","triangle","matrix"]
    text_lower = text.lower()
    return sum(1 for w in math_words if w in text_lower) >= 2


def ingest(pdf_path: str, topic_id: str, class_level: str, quality: int = 80):
    path = Path(pdf_path)
    if not path.exists():
        print(f"ERROR: File not found: {pdf_path}")
        return

    print(f"\n Ingesting: {path.name}")
    print(f" Topic: {topic_id} | Class: {class_level}")

    text = extract_text(str(path))
    if len(text) < 100:
        print(" WARNING: Very little text extracted from PDF.")
        return

    chunks = split_into_chunks(text)
    print(f" Found {len(chunks)} text chunks")

    con = sqlite3.connect(DB_PATH)
    stored = 0
    for chunk in chunks:
        if is_math_content(chunk):
            # Store as a knowledge entry
            # Question = first sentence/line, answer = full chunk
            lines = [l.strip() for l in chunk.split("\n") if l.strip()]
            question = lines[0][:200] if lines else chunk[:200]
            con.execute(
                "INSERT INTO knowledge(topic_id,class,question,answer,source,quality) VALUES(?,?,?,?,?,?)",
                (topic_id, class_level, question, chunk, "teacher_pdf", quality)
            )
            stored += 1

    con.commit()
    con.close()

    print(f"""
  Ingested {stored} knowledge chunks from {path.name}

  Aluga will now use this PDF when answering
  questions about {topic_id}.

  To test: open http://localhost:8000 → Aluga 2.0
  Ask: "Explain {topic_id}"
""")


TOPIC_HELP = """
Topic IDs:
  s5t1  Numerical Concepts (Indices, Log, Surds)
  s5t2  Equations & Inequalities
  s5t3  Coordinate Geometry 1
  s5t4  Partial Fractions
  s5t5  Trigonometry
  s5t9  Differentiation 1
  s5t10 Integration 1
  s6t1  Vectors
  s6t2  Differentiation 2
  s6t3  Integration 2
  s6t9  Complex Numbers
  s6t10 Differential Equations
  s4t1  Quadratic Equations (O-Level)
  s3t3  Trigonometry (O-Level)
"""

if __name__ == "__main__":
    p = argparse.ArgumentParser(description="Add PDF to Aluga knowledge base",
                                 epilog=TOPIC_HELP, formatter_class=argparse.RawTextHelpFormatter)
    p.add_argument("pdf", help="Path to PDF file")
    p.add_argument("--topic", default="general", help="NCDC topic ID e.g. s5t5")
    p.add_argument("--class", dest="class_level", default=None, help="Class e.g. s5")
    p.add_argument("--quality", type=int, default=80, help="Quality score 0-100")
    args = p.parse_args()
    ingest(args.pdf, args.topic, args.class_level, args.quality)
