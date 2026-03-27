import asyncio
import json
import base64
import os
from fastapi import FastAPI, WebSocket, Request, WebSocketDisconnect
from fastapi.responses import HTMLResponse, FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel
from typing import Dict, Any
import websockets
from dotenv import load_dotenv
from openai import AsyncOpenAI
from twilio.twiml.voice_response import VoiceResponse, Connect
import database  # Import our new database module
import notifications # Import the notification engine

load_dotenv()

app = FastAPI()
app.mount("/static", StaticFiles(directory="static"), name="static")

# Configuration
OPENAI_API_KEY = os.getenv("OPENAI_API_KEY")
DEEPGRAM_API_KEY = os.getenv("DEEPGRAM_API_KEY")
ELEVENLABS_API_KEY = os.getenv("ELEVENLABS_API_KEY")

openai_client = AsyncOpenAI(api_key=OPENAI_API_KEY)

# In-memory store for conversational state per stream_sid
conversation_state: Dict[str, Any] = {}

tools = [
    {
        "type": "function",
        "function": {
            "name": "save_lead_to_crm",
            "description": "Saves the extracted lead information to the CRM.",
            "parameters": {
                "type": "object",
                "properties": {
                    "caller_name": {"type": "string", "description": "The caller's name"},
                    "company_name": {"type": "string", "description": "The caller's trucking company name"},
                    "fleet_size": {"type": "integer", "description": "The caller's current fleet size"},
                    "is_high_value": {"type": "boolean", "description": "Whether this is a high-value lead (e.g. large fleet, emergency)"}
                },
                "required": ["caller_name", "company_name", "fleet_size"]
            }
        }
    }
]

@app.get("/")
async def index():
    return FileResponse("static/landing.html")

@app.get("/dashboard")
async def dashboard():
    return FileResponse("static/dashboard.html")

@app.get("/api/tenant")
async def api_get_tenant():
    # Fetching tenant ID 1 representing Everything Truckin
    tenant = await database.get_tenant_by_id(1)
    return dict(tenant) if tenant else {}

class TenantUpdate(BaseModel):
    system_prompt: str

@app.post("/api/tenant")
async def api_update_tenant(update: TenantUpdate):
    conn = database.get_db_connection()
    c = conn.cursor()
    c.execute("UPDATE tenants SET system_prompt = ? WHERE id = 1", (update.system_prompt,))
    conn.commit()
    conn.close()
    return {"status": "success"}

@app.get("/api/leads")
async def api_get_leads():
    conn = database.get_db_connection()
    c = conn.cursor()
    c.execute("SELECT * FROM leads WHERE tenant_id = 1 ORDER BY created_at DESC")
    leads = [dict(row) for row in c.fetchall()]
    conn.close()
    return leads

@app.get("/api/calls")
async def api_get_calls():
    conn = database.get_db_connection()
    c = conn.cursor()
    c.execute("SELECT * FROM calls WHERE tenant_id = 1 ORDER BY created_at DESC")
    calls = [dict(row) for row in c.fetchall()]
    conn.close()
    return calls

@app.post("/twilio/inbound")
async def twilio_inbound(request: Request):
    """
    Looks up the tenant by the 'To' number and returns TwiML to open a WebSocket.
    """
    form_data = await request.form()
    to_number = form_data.get("To")
    from_number = form_data.get("From")
    call_sid = form_data.get("CallSid")

    # Dynamic Tenant Lookup
    tenant = await database.get_tenant_by_number(to_number)
    
    # If no tenant found, we could use a default or reject
    if not tenant:
        print(f"Warning: No tenant found for number {to_number}")
        # For now, let's allow testing with a mock if needed, or just proceed
    
    response = VoiceResponse()
    connect = Connect()
    # Pass metadata in the URL or headers if needed, but we'll use stream_sid lookup
    connect.stream(url=f"wss://{request.url.hostname}/ws/audio")
    response.append(connect)
    
    return HTMLResponse(content=str(response), media_type="application/xml")

async def stream_audio_from_elevenlabs(text_iterator, twilio_ws: WebSocket, stream_sid: str, voice_id: str):
    """
    Connects to ElevenLabs WebSocket using the tenant's specific voice_id.
    """
    uri = f"wss://api.elevenlabs.io/v1/text-to-speech/{voice_id}/stream-input?model_id=eleven_turbo_v2_5&output_format=ulaw_8000"
    
    headers = {"xi-api-key": ELEVENLABS_API_KEY} if ELEVENLABS_API_KEY else {}
        
    try:
        async with websockets.connect(uri, extra_headers=headers) as elevenlabs_ws:
            async def send_text():
                await elevenlabs_ws.send(json.dumps({
                    "text": " ",
                    "voice_settings": {"stability": 0.5, "similarity_boost": 0.8}
                }))
                async for chunk in text_iterator:
                    if chunk:
                        await elevenlabs_ws.send(json.dumps({"text": chunk}))
                await elevenlabs_ws.send(json.dumps({"text": ""}))
            
            async def receive_audio():
                async for message in elevenlabs_ws:
                    data = json.loads(message)
                    if data.get("audio"):
                        media_event = {
                            "event": "media",
                            "streamSid": stream_sid,
                            "media": {"payload": data["audio"]}
                        }
                        await twilio_ws.send_json(media_event)
                    if data.get("isFinal"):
                        break
            
            await asyncio.gather(send_text(), receive_audio())
    except Exception as e:
        print(f"ElevenLabs Error: {e}")

async def process_llm(text: str, stream_sid: str, twilio_ws: WebSocket):
    state = conversation_state.get(stream_sid)
    if not state: return
    
    tenant_config = state["tenant"]
    state["messages"].append({"role": "user", "content": text})
    
    try:
        completion = await openai_client.chat.completions.create(
            model="gpt-4o-mini",
            messages=state["messages"],
            tools=tools,
            stream=True
        )
        
        full_text = ""
        tool_call_name = ""
        tool_call_args = ""
        tool_call_id = ""
        
        async def text_chunk_generator():
            nonlocal full_text, tool_call_name, tool_call_args, tool_call_id
            async for chunk in completion:
                delta = chunk.choices[0].delta
                if delta.tool_calls:
                    tc = delta.tool_calls[0]
                    if tc.id: tool_call_id = tc.id
                    if tc.function.name: tool_call_name += tc.function.name
                    if tc.function.arguments: tool_call_args += tc.function.arguments
                if delta.content:
                    full_text += delta.content
                    yield delta.content
        
        text_chunks = [chunk async for chunk in text_chunk_generator()]
        
        if full_text:
             print(f"Agent ({tenant_config['business_name']}): {full_text}")
             state["messages"].append({"role": "assistant", "content": full_text})
             async def re_gen():
                 for c in text_chunks: yield c
             asyncio.create_task(stream_audio_from_elevenlabs(re_gen(), twilio_ws, stream_sid, tenant_config["voice_id"]))
        
        if tool_call_args and tool_call_name == "save_lead_to_crm":
            args = json.loads(tool_call_args)
            print(f"!!! EXTRACTED LEAD for {tenant_config['business_name']}: {args}")
            
            # Save to Database
            is_high_value = args.get("is_high_value", False)
            lead_id = await database.save_lead_data(
                tenant_id=tenant_config["id"],
                call_id=state["call_id"],
                lead_data=args,
                is_high_value=is_high_value
            )
            
            # Trigger Notifications for High-Value Leads
            if is_high_value:
                asyncio.create_task(notifications.notify_high_value_lead(tenant_config, args))
                await database.mark_lead_notified(lead_id)
            
            # Follow-up
            state["messages"].append({
                "role": "assistant",
                "content": None,
                "tool_calls": [{"id": tool_call_id, "type": "function", "function": {"name": tool_call_name, "arguments": tool_call_args}}]
            })
            state["messages"].append({"role": "tool", "tool_call_id": tool_call_id, "name": tool_call_name, "content": "Lead saved."})
            
            follow_up = await openai_client.chat.completions.create(model="gpt-4o-mini", messages=state["messages"], stream=True)
            f_text = ""
            f_chunks = []
            async for chunk in follow_up:
                if chunk.choices[0].delta.content:
                    f_text += chunk.choices[0].delta.content
                    f_chunks.append(chunk.choices[0].delta.content)
            
            if f_text:
                state["messages"].append({"role": "assistant", "content": f_text})
                async def f_gen():
                    for c in f_chunks: yield c
                asyncio.create_task(stream_audio_from_elevenlabs(f_gen(), twilio_ws, stream_sid, tenant_config["voice_id"]))
                
    except Exception as e:
        print(f"LLM Error: {e}")

@app.websocket("/ws/audio")
async def ws_audio(websocket: WebSocket):
    await websocket.accept()
    stream_sid = None
    deepgram_ws = None
    
    try:
        headers = {"Authorization": f"Token {DEEPGRAM_API_KEY}"}
        dg_url = "wss://api.deepgram.com/v1/listen?encoding=mulaw&sample_rate=8000&channels=1&endpointing=true"
        deepgram_ws = await websockets.connect(dg_url, extra_headers=headers)
        
        async def receive_from_deepgram():
            async for message in deepgram_ws:
                data = json.loads(message)
                if data.get("type") == "Results":
                    transcript = data["channel"]["alternatives"][0]["transcript"]
                    if transcript.strip() and stream_sid:
                        print(f"Caller: {transcript}")
                        asyncio.create_task(process_llm(transcript, stream_sid, websocket))
        
        asyncio.create_task(receive_from_deepgram())
        
        async for message in websocket.iter_text():
            data = json.loads(message)
            event = data.get("event")
            
            if event == "start":
                stream_sid = data["start"]["streamSid"]
                metadata = data["start"].get("customParameters", {})
                # Twilio doesn't easily pass 'To' number in customParameters unless we add it in TwiML
                # For now, we'll assume the first tenant in DB for testing if lookup fails
                tenant = await database.get_tenant_by_id(1) # Default to mock
                
                call_id = await database.create_call_log(tenant["id"], stream_sid, "Unknown")
                
                conversation_state[stream_sid] = {
                    "tenant": tenant,
                    "call_id": call_id,
                    "messages": [{"role": "system", "content": tenant["system_prompt"]}]
                }
                print(f"Call started for {tenant['business_name']} (SID: {stream_sid})")
                
            elif event == "media":
                payload = data.get("media", {}).get("payload")
                if payload:
                    await deepgram_ws.send(base64.b64decode(payload))
                    
            elif event == "stop":
                state = conversation_state.get(stream_sid)
                if state:
                    full_transcript = "\n".join([f"{m['role']}: {m['content']}" for m in state["messages"] if m['content']])
                    await database.update_call_log(stream_sid, full_transcript)
                break
                
    except Exception as e:
        print(f"WS Error: {e}")
    finally:
        if deepgram_ws: await deepgram_ws.close()
        if stream_sid in conversation_state: del conversation_state[stream_sid]

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
