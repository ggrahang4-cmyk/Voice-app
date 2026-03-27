import sqlite3
import os

db_path = "voice_app.db"
schema_path = "schema.sql"

if os.path.exists(db_path):
    print(f"Database {db_path} already exists.")
else:
    conn = sqlite3.connect(db_path)
    with open(schema_path, 'r') as f:
        schema = f.read()
    conn.executescript(schema)
    conn.commit()
    conn.close()
    print(f"Database {db_path} initialized successfully.")
