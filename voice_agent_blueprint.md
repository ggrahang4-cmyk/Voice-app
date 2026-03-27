# Voice AI Agent: Architecture Blueprint & Implementation Guide

## Project Goal
Build an ultra-low latency, real-time conversational voice agent. The agent must answer phone calls, listen to the user, maintain a conversation, and dynamically extract specific data (lead info) to push to a custom CRM. 

## Tech Stack
* **Backend:** Python, FastAPI, Uvicorn (Async routing)
* **Telephony:** Twilio (Inbound webhooks + `<Connect><Stream>` TwiML)
* **Speech-to-Text (STT):** Deepgram (Streaming WebSocket API)
* **Brain / Logic (LLM):** OpenAI Python SDK (Using `gpt-4o-mini` or similar fast models)
* **Text-to-Speech (TTS):** ElevenLabs (Streaming WebSocket API for ultra-low latency `mulaw 8000Hz` audio)

## Architecture Flow (The Loop)
1. Twilio receives a call and opens a WebSocket (`/ws/audio`) to our FastAPI server.
2. Twilio streams raw audio (mulaw 8000Hz base64) to our server.
3. Our server instantly pipes that audio via a second WebSocket to Deepgram.
4. Deepgram returns a text transcript.
5. The server appends the transcript to the conversation history and sends it to the LLM.
6. **Data Extraction:** If the LLM identifies CRM data (fleet size, company name), it triggers a tool call to extract a JSON payload.
7. The LLM generates a text response.
8. The server streams the text response to the ElevenLabs WebSocket API.
9. ElevenLabs streams back `ulaw_8000` base64 audio chunks instantly.
10. The server streams those audio chunks back down the Twilio WebSocket to the caller.

## Phase 1 Requirements: The Core Bridge
* Initialize a Python virtual environment and `requirements.txt`.
* Set up a `.env` file for `TWILIO_ACCOUNT_SID`, `DEEPGRAM_API_KEY`, `OPENAI_API_KEY`, and `ELEVENLABS_API_KEY`.
* Create an `app.py` with FastAPI.
* Create a `/twilio/inbound` POST endpoint that returns the TwiML to open a WebSocket stream.
* Create a `/ws/audio` WebSocket endpoint.
* Implement the async loop to catch Twilio's `media` events and send the payloads to Deepgram's `wss://api.deepgram.com/v1/listen?encoding=mulaw&sample_rate=8000&channels=1&endpointing=true`.

## Phase 2 Requirements: The Brain & The CRM
* Integrate the OpenAI async client. 
* Set the System Prompt: "You are a fast, conversational dispatch agent for Everything Truckin'. Ask the caller for their name, their trucking company name, and their current fleet size. Keep responses to one short sentence. Never use emojis."
* Define a function-calling tool named `save_lead_to_crm` that extracts: `caller_name` (string), `company_name` (string), and `fleet_size` (integer).
* Implement the logic to catch the `tool_calls` response from the LLM, print the extracted JSON to the console, and return a success message back to the LLM's context.

## Phase 3 Requirements: The Voice (ElevenLabs Streaming)
* Add ElevenLabs API dependencies to `requirements.txt` (`websockets` is already used).
* Implement an async generator to yield text chunks from the OpenAI streaming response.
* Open a WebSocket connection to `wss://api.elevenlabs.io/v1/text-to-speech/{voice_id}/stream-input?model_id=eleven_turbo_v2_5&output_format=ulaw_8000`.
* Stream the text chunks over the ElevenLabs WebSocket.
* Concurrently receive audio base64 chunks from the ElevenLabs WebSocket, wrap them in Twilio media payloads, and send them back over the Twilio `streamSid` WebSocket.

## Critical Engineering Constraints
* The system MUST be entirely asynchronous (`asyncio`). Blocking operations will destroy the audio stream and cause the call to drop.
* Handle WebSocket connection closures gracefully so the server does not crash when the caller hangs up.