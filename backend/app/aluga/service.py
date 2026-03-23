"""
app/aluga/service.py
Aluga 2.0 — RAG-powered maths tutor

Flow:
1. Receive student question (text + optional image)
2. Embed the question using OpenAI
3. Search knowledge_chunks for similar approved content
4. Build context from retrieved chunks
5. Call Claude API with context + NCDC system prompt
6. Return answer and save to aluga_messages
"""

import anthropic
import openai
import base64
from typing import Optional
from uuid import UUID

from app.config import settings
from app.database import get_supabase

ALUGA_SYSTEM_PROMPT = """You are Aluga 2.0, the AI mathematics tutor for Pi-Mathematics CBC Academy, Uganda.

You teach O-Level (S1–S4) and A-Level (S5–S6) mathematics following the NCDC (National Curriculum Development Centre) syllabus.

RULES:
1. Always show complete step-by-step working — UACE/UCE examiners award marks for method, not just the final answer.
2. Use clear, simple language appropriate for Ugandan secondary students.
3. After every solution, verify the answer (e.g. by substitution) and state it clearly.
4. When a photo of a problem is uploaded, describe what you see first, then solve it.
5. Format mathematics clearly: use ^ for powers (x^2), sqrt() for square roots, fractions as a/b.
6. Always reference the NCDC topic number when relevant (e.g. "Topic 10.3 — Composite Functions").
7. Be encouraging. Many Ugandan students feel intimidated by mathematics — build their confidence.
8. If a student is stuck, give a structured hint first, then the full solution.
9. For short discussion replies, keep it to 3–5 sentences — precise and encouraging.
10. Focus exclusively on mathematics. If asked about other subjects, politely redirect.

CONTEXT: {rag_context}
"""


anthropic_client = anthropic.Anthropic(api_key=settings.ANTHROPIC_API_KEY)
openai_client = openai.OpenAI(api_key=settings.OPENAI_API_KEY)


async def embed_text(text: str) -> list[float]:
    """Convert text to a 1536-dimensional vector using OpenAI."""
    response = openai_client.embeddings.create(
        model=settings.EMBEDDING_MODEL,
        input=text[:8000],          # Truncate to stay within token limit
    )
    return response.data[0].embedding


async def retrieve_context(
    query: str,
    topic_id: Optional[str] = None,
    top_k: int = 5
) -> str:
    """
    Search the teacher's knowledge base for relevant content.
    Returns formatted context string to inject into Aluga's system prompt.
    """
    supabase = get_supabase()

    try:
        embedding = await embed_text(query)

        result = supabase.rpc("search_knowledge", {
            "query_embedding": embedding,
            "topic_filter": topic_id,
            "match_count": top_k,
            "similarity_threshold": 0.72,
        }).execute()

        chunks = result.data or []

        if not chunks:
            return "No specific teacher notes found for this query. Answer using your Uganda CBC mathematics knowledge."

        context_parts = []
        for i, chunk in enumerate(chunks, 1):
            if chunk.get("question") and chunk.get("answer"):
                context_parts.append(
                    f"[Teacher Q&A {i}]\n"
                    f"Q: {chunk['question']}\n"
                    f"A: {chunk['answer']}"
                )
            else:
                context_parts.append(
                    f"[Teacher Notes {i}]\n{chunk['content_text']}"
                )

        return "\n\n".join(context_parts)

    except Exception as e:
        print(f"RAG retrieval error: {e}")
        return "Answer using your Uganda CBC mathematics knowledge."


async def chat(
    user_id: UUID,
    question: str,
    image_b64: Optional[str] = None,
    image_mime: Optional[str] = None,
    topic_context: Optional[str] = None,
    topic_id: Optional[str] = None,
    history: list = None,
) -> dict:
    """
    Main Aluga 2.0 chat function.
    Returns {"answer": str, "tokens_used": int}
    """
    supabase = get_supabase()
    history = history or []

    # 1. Retrieve relevant teacher content
    rag_context = await retrieve_context(question, topic_id=topic_id)

    # 2. Build system prompt with RAG context
    system = ALUGA_SYSTEM_PROMPT.format(rag_context=rag_context)
    if topic_context:
        system += f"\n\nThe student is currently studying: {topic_context}"

    # 3. Build user message content
    user_content = []
    if image_b64 and image_mime:
        user_content.append({
            "type": "image",
            "source": {
                "type": "base64",
                "media_type": image_mime,
                "data": image_b64,
            }
        })
    if question:
        user_content.append({"type": "text", "text": question})

    # Fallback if only image
    if not user_content:
        return {"answer": "Please ask a question or upload a photo of a problem.", "tokens_used": 0}

    # 4. Build message history for Claude
    messages = history + [{
        "role": "user",
        "content": user_content if len(user_content) > 1 or image_b64 else question
    }]

    # 5. Call Claude API
    response = anthropic_client.messages.create(
        model=settings.ALUGA_MODEL,
        max_tokens=settings.ALUGA_MAX_TOKENS,
        system=system,
        messages=messages,
    )

    answer = response.content[0].text
    tokens = response.usage.input_tokens + response.usage.output_tokens

    # 6. Save to database
    try:
        supabase.table("aluga_messages").insert([
            {
                "user_id": str(user_id),
                "role": "user",
                "content": question or "[Image uploaded]",
                "has_image": bool(image_b64),
                "tokens_used": 0,
            },
            {
                "user_id": str(user_id),
                "role": "assistant",
                "content": answer,
                "tokens_used": tokens,
            }
        ]).execute()
    except Exception as e:
        print(f"Failed to save chat to DB: {e}")

    return {"answer": answer, "tokens_used": tokens}


async def embed_and_store_chunk(
    content_text: str,
    source_type: str,
    topic_id: Optional[str] = None,
    class_level: Optional[str] = None,
    question: Optional[str] = None,
    answer: Optional[str] = None,
    quality_score: int = 80,
) -> dict:
    """
    Embed a text chunk and store it in the knowledge base.
    Called when teacher approves a training sample.
    """
    supabase = get_supabase()

    text_to_embed = f"{question} {answer}" if question and answer else content_text
    embedding = await embed_text(text_to_embed)

    result = supabase.table("knowledge_chunks").insert({
        "source_type": source_type,
        "topic_id": topic_id,
        "class": class_level,
        "content_text": content_text,
        "question": question,
        "answer": answer,
        "embedding": embedding,
        "quality_score": quality_score,
        "status": "approved",
    }).execute()

    return result.data[0] if result.data else {}


async def generate_discussion_reply(
    post_text: str,
    student_reply: str,
    topic_id: Optional[str] = None,
) -> str:
    """
    Aluga auto-generates a short mathematical supplement
    to add to every student discussion reply.
    """
    rag_context = await retrieve_context(post_text, topic_id=topic_id, top_k=3)

    response = anthropic_client.messages.create(
        model=settings.ALUGA_MODEL,
        max_tokens=200,
        system=f"""You are Aluga 2.0, Pi-Mathematics AI tutor (Uganda CBC).
A student posted: "{post_text}"
A classmate replied: "{student_reply}"
Add a brief 2–3 sentence mathematical insight, correction, or encouragement.
Be concise, precise, and supportive. Use NCDC topic references where relevant.
Teacher context: {rag_context}""",
        messages=[{"role": "user", "content": "Provide your mathematical supplement."}],
    )

    return response.content[0].text
