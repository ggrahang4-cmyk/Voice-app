import sqlite3
import json
import os

DB_PATH = "voice_app.db"

def get_db_connection():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

async def get_tenant_by_number(phone_number: str):
    """
    Looks up a tenant by the twilio phone number they are using.
    """
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM tenants WHERE twilio_number = ?", (phone_number,))
    tenant = cursor.fetchone()
    conn.close()
    return tenant

async def create_call_log(tenant_id: int, call_sid: str, from_number: str):
    """
    Creates a new call record when a call starts.
    """
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute(
        "INSERT INTO calls (tenant_id, call_sid, from_number) VALUES (?, ?, ?)",
        (tenant_id, call_sid, from_number)
    )
    conn.commit()
    call_id = cursor.lastrowid
    conn.close()
    return call_id

async def update_call_log(call_sid: str, transcript: str, duration_seconds: int = 0, status: str = "completed"):
    """
    Updates the transcript and final status of a call.
    """
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute(
        "UPDATE calls SET transcript = ?, duration_seconds = ?, status = ? WHERE call_sid = ?",
        (transcript, duration_seconds, status, call_sid)
    )
    conn.commit()
    conn.close()

async def save_lead_data(tenant_id: int, call_id: int, lead_data: dict, is_high_value: bool = False):
    """
    Saves extracted lead information.
    """
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute(
        "INSERT INTO leads (tenant_id, call_id, lead_data, is_high_value) VALUES (?, ?, ?, ?)",
        (tenant_id, call_id, json.dumps(lead_data), 1 if is_high_value else 0)
    )
    conn.commit()
    lead_id = cursor.lastrowid
    conn.close()
    return lead_id
async def mark_lead_notified(lead_id: int):
    """
    Marks a lead as having its notification successfully sent.
    """
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("UPDATE leads SET notification_sent = 1 WHERE id = ?", (lead_id,))
    conn.commit()
    conn.close()
async def get_tenant_by_id(tenant_id: int):
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM tenants WHERE id = ?", (tenant_id,))
    tenant = cursor.fetchone()
    conn.close()
    return tenant
