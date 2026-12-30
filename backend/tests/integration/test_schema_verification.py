import re
from pathlib import Path

def test_sql_db_and_sql1_db_exist_and_match():
    db_dir = Path(__file__).resolve().parent.parent.parent / "db"
    sql_path = db_dir / "sql.db"
    sql1_path = db_dir / "sql1.db"

    assert sql_path.exists(), "sql.db must exist"
    assert sql1_path.exists(), "sql1.db must exist"

    with open(sql_path, "r", encoding="utf-8") as f:
        sql_content = f.read()
    with open(sql1_path, "r", encoding="utf-8") as f:
        sql1_content = f.read()

    # Compare non-comment lines
    sql_lines = [l.strip() for l in sql_content.splitlines() if l.strip() and not l.strip().startswith("--")]
    sql1_lines = [l.strip() for l in sql1_content.splitlines() if l.strip() and not l.strip().startswith("--")]
    assert sql_lines == sql1_lines, "sql.db and sql1.db queries must be identical in structure"

def test_schema_declares_all_critical_tables():
    db_dir = Path(__file__).resolve().parent.parent.parent / "db"
    with open(db_dir / "sql.db", "r", encoding="utf-8") as f:
        content = f.read()

    required_tables = [
        "organizations",
        "organization_memberships",
        "destinations",
        "events",
        "system_settings",
        "schema_ledger",
        "zones",
        "facilities",
        "premises",
        "buildings",
        "floors",
        "monitored_zones",
        "data_sources",
        "ingestion_runs",
        "source_records",
        "source_watermarks",
        "crowd_observations",
        "transport_observations",
        "weather_observations",
        "zone_states",
        "alerts",
        "alert_state_changes",
        "incidents",
        "incident_alerts",
        "directives",
        "resources",
        "resource_assignments",
        "planning_sessions",
        "planning_turns",
        "strategy_options",
        "audit_chain_heads",
        "audit_events",
    ]

    for table in required_tables:
        pattern = rf"CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?{table}\b"
        assert re.search(pattern, content, re.IGNORECASE), f"Missing CREATE TABLE for {table}"

def test_schema_declares_postgis_and_audit_triggers():
    db_dir = Path(__file__).resolve().parent.parent.parent / "db"
    with open(db_dir / "sql.db", "r", encoding="utf-8") as f:
        content = f.read()

    assert "postgis" in content.lower(), "PostGIS extension must be declared"
    assert "prevent_audit_tampering" in content, "Audit tamper prevention function must be defined"
    assert "trg_audit_immutable" in content, "Audit immutability trigger must be defined"
