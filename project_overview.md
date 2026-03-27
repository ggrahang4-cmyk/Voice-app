# AVA: Project Overview

This document serves as a comprehensive "Project Explainer" for generating technical animations and video content. AVA (Aura Voice AI) is the real-time voice intelligence engine for the trucking industry.

---

## 🚀 Project Mission
Building **AVA**, an ultra-low latency, real-time conversational voice agent. AVA acts as a "Digital Dispatcher," greeting callers, extracting carrier/fleet information (leads), and syncing data to a custom CRM in real-time.

---

## 🏗️ Technical Architecture (The Audio Loop)

The system operates as a **High-Frequency Asynchronous Loop** across five core services:

1.  **Telephony (Twilio):**
    *   Receives incoming calls.
    *   Opens a **Bi-directional WebSocket** (`/ws/audio`) to our FastAPI server.
    *   Streams raw audio in **mulaw 8000Hz** format (Base64).

2.  **STT Engine (Deepgram):**
    *   The FastAPI server pipes the raw audio stream to Deepgram via WebSockets.
    *   Deepgram performs **Streaming Transcription**, returning text chunks instantly.

3.  **The Brain (OpenAI GPT-4o-mini):**
    *   Processes the transcript.
    *   Generates conversational responses.
    *   **Function Calling:** Triggers `save_lead_to_crm` when name, company, or fleet size is detected.

4.  **TTS Engine (ElevenLabs):**
    *   The generated text response is streamed into ElevenLabs.
    *   ElevenLabs streams back **pcm_8000** audio chunks (ultra-low latency).

5.  **Audio Return (Twilio):**
    *   The server wraps the audio chunks in a Twilio "media" payload.
    *   The caller hears the response in real-time.

---

## 📂 Core Components & Vocabulary

### Key Files
*   [`app.py`](file:///c:/Users/Gaurav/Desktop/Voice%20app/app.py): The main FastAPI engine. Handles the WebSocket "orchestration" (The Loop).
*   [`database.py`](file:///c:/Users/Gaurav/Desktop/Voice%20app/database.py): Manages the SQLite CRM (`leads`, `calls`, `tenants` tables).
*   [`notifications.py`](file:///c:/Users/Gaurav/Desktop/Voice%20app/notifications.py): Triggers Slack/Email alerts for "High-Value" leads.
*   [`voice_agent_blueprint.md`](file:///c:/Users/Gaurav/Desktop/Voice%20app/voice_agent_blueprint.md): The original design spec.

### Essential Vocabulary for Animation
*   **Mulaw 8000Hz:** The raw, telephonic audio format (low quality, low latency).
*   **Base64 Payloads:** How audio data travels over WebSockets.
*   **Tool-Calling:** When the AI decides to "do something" (like saving to a database) rather than just "saying something."
*   **Streaming:** Processing data bit-by-bit instead of waiting for the end (crucial for realism).

---

## 🎬 Animation Concepts to Visualize

### 1. The "Circle of Sound"
Animate the data flow as a circular loop where audio turns into text (Deepgram), text turns into thought (OpenAI), and thought turns back into voice (ElevenLabs).

### 2. Real-Time Lead Extraction
Show a "Ghostly Console" where, as the user is speaking, the app "snatches" words like "John Doe" or "15 trucks" and visually populates a database table in the background.

### 3. Multi-Tenant Concept
Visualize the system handling different "Business Profiles" (Tenants), each with its own phone number, voice identity, and system prompt.

---

## 🛠️ Current Development State
*   **Backend:** Fully functional FastAPI server with WebSocket support.
*   **CRM:** Integrated SQLite database for persistent lead storage.
*   **Notification Engine:** Live alerts for high-value trucking leads.
