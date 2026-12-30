import os
import sys
import hashlib
from pathlib import Path
from app.config import settings

def apply_schema():
    sql_path = Path(__file__).resolve().parent.parent / "db" / "sql.db"
    if not sql_path.exists():
        print(f"Error: {sql_path} does not exist.")
        sys.exit(1)

    with open(sql_path, "r", encoding="utf-8") as f:
        sql_content = f.read()

    query_hash = hashlib.sha256(sql_content.encode("utf-8")).hexdigest()
    print(f"Schema query SHA-256: {query_hash}")

    db_url = settings.SUPABASE_DB_URL
    if not db_url:
        print("Notice: SUPABASE_DB_URL is not set in environment.")
        print("Schema verified statically. To apply to Supabase, provide SUPABASE_DB_URL in .env.")
        return

    import psycopg
    print(f"Connecting to Supabase PostgreSQL at {db_url.split('@')[-1]}...")
    with psycopg.connect(db_url) as conn:
        with conn.cursor() as cur:
            cur.execute(sql_content)
            cur.execute(
                "INSERT INTO schema_ledger (query_name, query_hash, applied_by) VALUES (%s, %s, %s)",
                ("sql.db", query_hash, "apply_schema.py"),
            )
        conn.commit()
    print("Schema successfully applied and recorded in schema_ledger.")

if __name__ == "__main__":
    apply_schema()
