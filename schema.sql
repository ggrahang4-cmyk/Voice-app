-- Database Schema for Voice AI SaaS

-- Tenants table to store each business'S configuration
CREATE TABLE IF NOT EXISTS tenants (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    business_name TEXT NOT NULL,
    owner_email TEXT NOT NULL UNIQUE,
    twilio_number TEXT UNIQUE, -- The "Shadow Number" assigned to them
    twilio_sid TEXT,           -- SID for management
    system_prompt TEXT,        -- The custom instructions for the AI
    voice_id TEXT DEFAULT '21m00Tcm4TlvDq8ikWAM', -- ElevenLabs Voice ID
    notification_email TEXT,   -- Where high-value alerts go
    notification_phone TEXT,   -- Where SMS alerts go
    crm_webhook_url TEXT,      -- Optional URL for CRM push
    free_minutes_limit INTEGER DEFAULT 10,
    used_minutes FLOAT DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Calls table to log every inbound interaction
CREATE TABLE IF NOT EXISTS calls (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    tenant_id INTEGER NOT NULL,
    call_sid TEXT UNIQUE NOT NULL, -- Twilio's unique identifier
    from_number TEXT,
    duration_seconds INTEGER DEFAULT 0,
    status TEXT DEFAULT 'in-progress', -- in-progress, completed, failed
    transcript TEXT,                  -- full conversation text
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (tenant_id) REFERENCES tenants(id)
);

-- Leads table to store extracted JSON data
CREATE TABLE IF NOT EXISTS leads (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    tenant_id INTEGER NOT NULL,
    call_id INTEGER NOT NULL,
    lead_data JSON NOT NULL, -- Flexible JSON storage for name, fleet size, etc.
    is_high_value BOOLEAN DEFAULT 0,
    notification_sent BOOLEAN DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (tenant_id) REFERENCES tenants(id),
    FOREIGN KEY (call_id) REFERENCES calls(id)
);

-- Initial Mock Tenant for testing
INSERT INTO tenants (business_name, owner_email, system_prompt, notification_email)
VALUES ('Everything Truckin', 'admin@everythingtruckin.com', 'You are a dispatch agent for Everything Truckin. Gather name and fleet size.', 'admin@everythingtruckin.com');
