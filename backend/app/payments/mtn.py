"""
app/payments/mtn.py
MTN Mobile Money Uganda — Collections API
Docs: https://momodeveloper.mtn.com/docs/services/collection
"""

import httpx
import uuid
from datetime import datetime, timedelta
from app.config import settings
from app.database import get_supabase


MTN_BASE = settings.MTN_MOMO_BASE_URL
HEADERS_BASE = {
    "Ocp-Apim-Subscription-Key": settings.MTN_MOMO_SUBSCRIPTION_KEY,
    "X-Target-Environment": settings.MTN_MOMO_ENVIRONMENT,
    "Content-Type": "application/json",
}


async def get_access_token() -> str:
    """Get a short-lived Bearer token from MTN."""
    import base64
    credentials = base64.b64encode(
        f"{settings.MTN_MOMO_API_USER}:{settings.MTN_MOMO_API_KEY}".encode()
    ).decode()

    async with httpx.AsyncClient() as client:
        response = await client.post(
            f"{MTN_BASE}/collection/token/",
            headers={
                **HEADERS_BASE,
                "Authorization": f"Basic {credentials}",
            }
        )
        response.raise_for_status()
        return response.json()["access_token"]


async def request_payment(
    user_id: str,
    phone_number: str,
    amount_ugx: int,
    plan: str,                      # 'weekly' or 'monthly'
    note: str = "Pi-Mathematics subscription",
) -> dict:
    """
    Initiate a payment request to the student's MTN number.
    MTN will send a USSD push to their phone.
    Returns the external_id to track the payment.
    """
    supabase = get_supabase()
    token = await get_access_token()
    external_id = str(uuid.uuid4())

    # Record subscription as pending before calling MTN
    sub_result = supabase.table("subscriptions").insert({
        "user_id": user_id,
        "plan": plan,
        "amount_ugx": amount_ugx,
        "phone_number": phone_number,
        "provider": "mtn",
        "status": "pending",
        "external_ref": external_id,
    }).execute()

    subscription_id = sub_result.data[0]["id"]

    # Call MTN Collections API
    payload = {
        "amount": str(amount_ugx),
        "currency": "UGX",
        "externalId": external_id,
        "payer": {
            "partyIdType": "MSISDN",
            "partyId": phone_number.replace("+", "").replace(" ", ""),
        },
        "payerMessage": f"Pi-Mathematics CBC Academy — {plan.capitalize()} subscription",
        "payeeNote": note,
    }

    async with httpx.AsyncClient() as client:
        response = await client.post(
            f"{MTN_BASE}/collection/v1_0/requesttopay",
            headers={
                **HEADERS_BASE,
                "Authorization": f"Bearer {token}",
                "X-Reference-Id": external_id,
                "X-Callback-Url": settings.MTN_CALLBACK_URL,
            },
            json=payload,
        )

    if response.status_code == 202:
        # Update subscription with MTN reference
        supabase.table("subscriptions").update({
            "transaction_id": external_id,
        }).eq("id", subscription_id).execute()

        return {
            "status": "pending",
            "external_ref": external_id,
            "subscription_id": subscription_id,
            "message": "Payment request sent to your MTN number. Check your phone for the USSD prompt.",
        }
    else:
        # Mark as failed
        supabase.table("subscriptions").update({"status": "failed"}).eq("id", subscription_id).execute()
        return {
            "status": "failed",
            "message": "MTN payment request failed. Please try again.",
            "error": response.text,
        }


async def check_payment_status(external_ref: str) -> dict:
    """Check whether a payment was completed."""
    token = await get_access_token()

    async with httpx.AsyncClient() as client:
        response = await client.get(
            f"{MTN_BASE}/collection/v1_0/requesttopay/{external_ref}",
            headers={
                **HEADERS_BASE,
                "Authorization": f"Bearer {token}",
            }
        )

    data = response.json()
    return {
        "mtn_status": data.get("status"),        # SUCCESSFUL, FAILED, PENDING
        "amount": data.get("amount"),
        "currency": data.get("currency"),
        "external_id": data.get("externalId"),
    }


async def handle_callback(callback_data: dict) -> dict:
    """
    Called by MTN's server when payment status changes.
    Activate the user's subscription on successful payment.
    """
    supabase = get_supabase()
    external_ref = callback_data.get("externalId") or callback_data.get("financialTransactionId")
    status = callback_data.get("status", "").upper()

    if not external_ref:
        return {"error": "No external reference in callback"}

    # Find the subscription
    sub = supabase.table("subscriptions").select("*").eq("external_ref", external_ref).single().execute()
    if not sub.data:
        return {"error": "Subscription not found"}

    subscription = sub.data

    if status == "SUCCESSFUL":
        # Calculate expiry
        now = datetime.utcnow()
        if subscription["plan"] == "weekly":
            expires = now + timedelta(days=7)
        else:
            expires = now + timedelta(days=30)

        # Activate subscription
        supabase.table("subscriptions").update({
            "status": "paid",
            "starts_at": now.isoformat(),
            "expires_at": expires.isoformat(),
        }).eq("id", subscription["id"]).execute()

        # Update user's plan and expiry
        ai_limit = settings.LIMIT_WEEKLY if subscription["plan"] == "weekly" else settings.LIMIT_MONTHLY
        supabase.table("users").update({
            "plan": subscription["plan"],
            "plan_expires": expires.isoformat(),
            "ai_questions_limit": ai_limit,
            "ai_questions_used": 0,           # Reset on new subscription
        }).eq("id", subscription["user_id"]).execute()

        return {"status": "activated", "plan": subscription["plan"], "expires": expires.isoformat()}

    elif status in ("FAILED", "REJECTED", "TIMEOUT"):
        supabase.table("subscriptions").update({"status": "failed"}).eq("id", subscription["id"]).execute()
        return {"status": "failed"}

    return {"status": "pending"}
