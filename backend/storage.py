"""Versioned single-learner backups. The browser's IndexedDB is the live store."""
import json
from datetime import datetime, timezone
from pathlib import Path

from sqlalchemy import create_engine, text
from sqlalchemy.pool import StaticPool


class Storage:
    def __init__(self, url: str):
        opts = {}
        if url.startswith("sqlite"):
            opts["connect_args"] = {"check_same_thread": False}
            if ":memory:" in url:
                opts["poolclass"] = StaticPool
        self.engine = create_engine(url, pool_pre_ping=True, **opts)

    def migrate(self):
        with self.engine.begin() as conn:
            conn.execute(text("CREATE TABLE IF NOT EXISTS migrations (name VARCHAR(120) PRIMARY KEY)"))
            files = Path(__file__).with_name("migrations").glob("*.sql")
            for path in sorted(files):
                key = {"name": path.name}
                if not conn.execute(text("SELECT name FROM migrations WHERE name = :name"), key).first():
                    conn.execute(text(path.read_text()))
                    conn.execute(text("INSERT INTO migrations VALUES (:name)"), key)

    def put(self, state):
        payload = json.dumps(state, ensure_ascii=False, allow_nan=False, separators=(",", ":"))
        if len(payload.encode()) > 16_000_000:
            raise ValueError("Backup exceeds 16 MB")
        stamp = datetime.now(timezone.utc).isoformat()
        with self.engine.begin() as conn:
            conn.execute(text("""
                INSERT INTO backups(id,updated_at,state) VALUES(1,:stamp,:payload)
                ON CONFLICT (id) DO UPDATE SET state=excluded.state,updated_at=excluded.updated_at
            """), {"payload": payload, "stamp": stamp})
        return stamp

    def read(self):
        with self.engine.connect() as conn:
            row = conn.execute(text("SELECT updated_at,state FROM backups WHERE id=1")).first()
        if row:
            return {"updated_at": row[0], "state": json.loads(row[1])}
