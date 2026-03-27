import os
import asyncio
from typing import Any, Dict
from twilio.rest import Client
import aiosmtplib
from email.message import EmailMessage
from dotenv import load_dotenv

load_dotenv()

# Twilio Configuration
TWILIO_ACCOUNT_SID = os.getenv("TWILIO_ACCOUNT_SID")
TWILIO_AUTH_TOKEN = os.getenv("TWILIO_AUTH_TOKEN")
# This is the "From" number for SMS alerts
TWILIO_NOTIFY_NUMBER = os.getenv("TWILIO_NOTIFY_NUMBER")

# SMTP Configuration
SMTP_HOST = os.getenv("SMTP_HOST", "smtp.gmail.com")
SMTP_PORT = int(os.getenv("SMTP_PORT", 587))
SMTP_USER = os.getenv("SMTP_USER")
SMTP_PASS = os.getenv("SMTP_PASS")

async def send_sms(to_number: str, message_body: str):
    """
    Sends an SMS alert via Twilio.
    """
    if not all([TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_NOTIFY_NUMBER]):
        print("Error: Twilio credentials or notify number missing in .env")
        return False
    
    try:
        client = Client(TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN)
        # Twilio's python-sdk is synchronous, wrapping it for async flow
        loop = asyncio.get_event_loop()
        await loop.run_in_executor(
            None, 
            lambda: client.messages.create(
                body=message_body,
                from_=TWILIO_NOTIFY_NUMBER,
                to=to_number
            )
        )
        print(f"SMS Sent to {to_number}")
        return True
    except Exception as e:
        print(f"SMS Error: {e}")
        return False

async def send_email(to_email: str, subject: str, content: str):
    """
    Sends an Email alert via SMTP.
    """
    if not all([SMTP_USER, SMTP_PASS]):
        print("Error: SMTP credentials missing in .env")
        return False

    message = EmailMessage()
    message["From"] = SMTP_USER
    message["To"] = to_email
    message["Subject"] = subject
    message.set_content(content)

    try:
        await aiosmtplib.send(
            message,
            hostname=SMTP_HOST,
            port=SMTP_PORT,
            username=SMTP_USER,
            password=SMTP_PASS,
            use_tls=True if SMTP_PORT == 465 else False,
            start_tls=True if SMTP_PORT == 587 else False,
        )
        print(f"Email Sent to {to_email}")
        return True
    except Exception as e:
        print(f"Email Error: {e}")
        return False

async def notify_high_value_lead(tenant_config: Dict[str, Any], lead_data: Dict[str, Any]):
    """
    Dispatches both SMS and Email alerts for a high-value lead.
    """
    business_name = tenant_config.get("business_name", "Unknown Business")
    name = lead_data.get("caller_name", "Unknown Caller")
    summary = json_to_summary(lead_data)
    
    subject = f"🔥 HIGH VALUE LEAD: {name} ({business_name})"
    body = (
        f"A new high-value lead was detected for {business_name}.\n\n"
        f"Caller: {name}\n"
        f"Details: {summary}\n\n"
        f"Please check your dashboard for the full transcript."
    )

    tasks = []
    if tenant_config.get("notification_email"):
        tasks.append(send_email(tenant_config["notification_email"], subject, body))
    
    if tenant_config.get("notification_phone"):
        tasks.append(send_sms(tenant_config["notification_phone"], body))

    if tasks:
        await asyncio.gather(*tasks)

def json_to_summary(data: Dict[str, Any]) -> str:
    """Helper to flatten JSON lead data into a readable string."""
    return ", ".join([f"{k}: {v}" for k, v in data.items() if k != "is_high_value"])
