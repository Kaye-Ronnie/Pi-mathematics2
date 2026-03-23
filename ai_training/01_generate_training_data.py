"""
01_generate_training_data.py
════════════════════════════════════════════════════════════════
STEP 1 of 4 — Generate training data for your custom AI model.

This script uses Claude to generate thousands of Uganda CBC maths
Q&A pairs in YOUR teaching style. It also exports real Q&A pairs
from your Supabase discussion database.

Run this ONCE to build your dataset, then move to step 2 (training).

Install:  pip install anthropic supabase python-dotenv
Run:      python 01_generate_training_data.py
Output:   pi_math_training_data.jsonl  (ready for fine-tuning)
════════════════════════════════════════════════════════════════
"""

import json
import time
import os
from pathlib import Path
from dotenv import load_dotenv
import anthropic
from supabase import create_client

load_dotenv()

claude  = anthropic.Anthropic(api_key=os.environ["ANTHROPIC_API_KEY"])
supa    = create_client(os.environ["SUPABASE_URL"], os.environ["SUPABASE_SERVICE_KEY"])

OUTPUT_FILE = "pi_math_training_data.jsonl"

# ── Your teaching identity ─────────────────────────────────────────────────
# Change this to match your own style exactly.
TEACHER_STYLE = """
You are a Uganda CBC mathematics teacher with the following style:
- Always start by stating the topic number from the NCDC syllabus
- Always show every step — never skip to the answer
- Always verify answers by substitution where possible
- Box the final answer clearly
- Use simple English that S4–S6 Ugandan students understand
- Encourage the learner at the end of each solution
- Use UGX, km, and Ugandan contexts in word problems where natural
"""

# ── All NCDC topics to generate data for ──────────────────────────────────
TOPICS = [
    # S5 Term 1
    {"id": "s5t1", "name": "Numerical Concepts", "subtopics": ["Indices", "Logarithms", "Surds"], "level": "S5"},
    {"id": "s5t2", "name": "Equations and Inequalities", "subtopics": ["Quadratic equations", "Quadratic inequalities", "Polynomials"], "level": "S5"},
    {"id": "s5t3", "name": "Coordinate Geometry 1", "subtopics": ["Straight lines", "Distance", "Midpoint"], "level": "S5"},
    {"id": "s5t4", "name": "Partial Fractions", "subtopics": ["Linear factor", "Quadratic factor", "Repeated factor"], "level": "S5"},
    {"id": "s5t5", "name": "Trigonometry", "subtopics": ["Compound angles", "Solution of triangles", "Trig identities"], "level": "S5"},
    {"id": "s5t6", "name": "Descriptive Statistics", "subtopics": ["Standard deviation", "Variance", "Percentiles"], "level": "S5"},
    # S5 Term 2
    {"id": "s5t9", "name": "Differentiation 1", "subtopics": ["Chain rule", "Product rule", "Implicit differentiation", "Turning points"], "level": "S5"},
    {"id": "s5t10", "name": "Integration 1", "subtopics": ["Definite integral", "Area under curve", "Volume of revolution"], "level": "S5"},
    {"id": "s5t11", "name": "Permutations and Combinations", "subtopics": ["nPr", "nCr", "Probability"], "level": "S5"},
    # S5 Term 3
    {"id": "s5t12", "name": "Series", "subtopics": ["Arithmetic progression", "Geometric progression", "Binomial expansion"], "level": "S5"},
    {"id": "s5t14", "name": "Probability Distributions", "subtopics": ["Binomial distribution", "Normal distribution"], "level": "S5"},
    # S6 Term 1
    {"id": "s6t1", "name": "Vectors", "subtopics": ["3D vectors", "Lines in 3D", "Planes"], "level": "S6"},
    {"id": "s6t2", "name": "Differentiation 2", "subtopics": ["Maclaurin series", "Inverse trig differentiation", "Further curve sketching"], "level": "S6"},
    {"id": "s6t3", "name": "Integration 2", "subtopics": ["Integration by parts", "Trig substitution", "Partial fractions"], "level": "S6"},
    # S6 Term 3
    {"id": "s6t9", "name": "Complex Numbers", "subtopics": ["Argand diagram", "De Moivre theorem", "Locus of complex numbers"], "level": "S6"},
    {"id": "s6t10", "name": "Differential Equations", "subtopics": ["First order DEs", "Separable variables", "Applications"], "level": "S6"},
    # O-Level
    {"id": "s4t1", "name": "Quadratic Equations", "subtopics": ["Factorisation", "Completing the square", "Quadratic formula"], "level": "S4"},
    {"id": "s3t3", "name": "Trigonometry", "subtopics": ["SOH-CAH-TOA", "Sine rule", "Cosine rule"], "level": "S3"},
    {"id": "s3t4", "name": "Coordinate Geometry", "subtopics": ["Gradient", "Equation of line", "Parallel and perpendicular"], "level": "S3"},
]

QUESTIONS_PER_TOPIC = 15    # Aim for 15 Q&A pairs per topic = ~270 total synthetic pairs


def make_training_sample(question: str, answer: str, topic_id: str, level: str) -> dict:
    """Format a Q&A pair in the Alpaca instruction-following format."""
    return {
        "instruction": f"You are a Uganda CBC mathematics tutor ({level}). Answer clearly with full working.",
        "input": question.strip(),
        "output": answer.strip(),
        "topic_id": topic_id,
        "level": level,
        "source": "synthetic",
    }


def generate_for_topic(topic: dict) -> list[dict]:
    """Ask Claude to generate Q&A pairs for one NCDC topic."""
    subtopics_str = ", ".join(topic["subtopics"])
    prompt = f"""You are helping create a training dataset for a Uganda CBC mathematics AI model.

Teacher style to imitate:
{TEACHER_STYLE}

Topic: {topic["name"]} (Topic ID: {topic["id"]}, Level: {topic["level"]})
Subtopics to cover: {subtopics_str}

Generate exactly {QUESTIONS_PER_TOPIC} mathematics questions with complete solutions.
Mix difficulty: 5 basic, 7 intermediate, 3 challenging.
Include word problems with Ugandan contexts (UGX, Kampala, distances in km, etc.).

Respond ONLY with a JSON array, no other text, no markdown backticks.
Format:
[
  {{"question": "...", "answer": "..."}},
  ...
]

The answer must show every step clearly, state which rule/theorem is used, and verify the answer."""

    response = claude.messages.create(
        model="claude-sonnet-4-20250514",
        max_tokens=8000,
        messages=[{"role": "user", "content": prompt}]
    )

    raw = response.content[0].text.strip()
    # Strip markdown code blocks if present
    if raw.startswith("```"):
        raw = raw.split("```")[1]
        if raw.startswith("json"):
            raw = raw[4:]

    pairs = json.loads(raw)
    return [
        make_training_sample(p["question"], p["answer"], topic["id"], topic["level"])
        for p in pairs
    ]


def export_from_supabase() -> list[dict]:
    """Pull real approved Q&A pairs from your platform's database."""
    print("\n  Pulling real Q&A pairs from Supabase knowledge_chunks...")
    try:
        result = supa.table("knowledge_chunks") \
            .select("question, answer, topic_id, class") \
            .eq("status", "approved") \
            .not_.is_("question", "null") \
            .not_.is_("answer", "null") \
            .execute()

        samples = []
        for row in result.data:
            if row.get("question") and row.get("answer"):
                samples.append({
                    "instruction": "You are a Uganda CBC mathematics tutor. Answer with full working.",
                    "input": row["question"].strip(),
                    "output": row["answer"].strip(),
                    "topic_id": row.get("topic_id", "general"),
                    "level": row.get("class", "unknown"),
                    "source": "real_platform",
                })
        print(f"  Found {len(samples)} real Q&A pairs from platform")
        return samples
    except Exception as e:
        print(f"  Could not connect to Supabase: {e}")
        return []


def main():
    all_samples = []

    # 1. Export real data from platform
    real_samples = export_from_supabase()
    all_samples.extend(real_samples)

    # 2. Generate synthetic data topic by topic
    print(f"\nGenerating synthetic training data for {len(TOPICS)} NCDC topics...")
    print(f"Target: ~{len(TOPICS) * QUESTIONS_PER_TOPIC} synthetic Q&A pairs\n")

    for i, topic in enumerate(TOPICS, 1):
        print(f"  [{i}/{len(TOPICS)}] {topic['name']} ({topic['level']})...", end="", flush=True)
        try:
            samples = generate_for_topic(topic)
            all_samples.extend(samples)
            print(f" ✓  {len(samples)} pairs")
        except Exception as e:
            print(f" ✗  Error: {e}")
        time.sleep(1.5)     # Respect API rate limits

    # 3. Write to JSONL file
    out = Path(OUTPUT_FILE)
    with out.open("w", encoding="utf-8") as f:
        for sample in all_samples:
            f.write(json.dumps(sample, ensure_ascii=False) + "\n")

    # 4. Summary
    sources = {}
    for s in all_samples:
        sources[s["source"]] = sources.get(s["source"], 0) + 1

    print(f"""
════════════════════════════════════════
✅  Training dataset ready!

  Total Q&A pairs:  {len(all_samples)}
  Real platform:    {sources.get('real_platform', 0)}
  Synthetic:        {sources.get('synthetic', 0)}
  Saved to:         {OUTPUT_FILE}

  Cost of generation:
  ~{len(TOPICS)} Claude API calls ≈ $0.08 USD total

  NEXT STEP:
  Upload {OUTPUT_FILE} to Google Colab and run 02_finetune_colab.py
════════════════════════════════════════
""")


if __name__ == "__main__":
    main()
