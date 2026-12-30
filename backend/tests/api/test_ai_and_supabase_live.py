import pytest
from fastapi.testclient import TestClient
from app.main import app
from app.core.supabase_client import get_supabase_client

client = TestClient(app)

@pytest.mark.live
@pytest.mark.openai
def test_operations_infer_cause_live():
    print("\n[TEST: test_operations_infer_cause_live]")
    res = client.post("/api/v1/operations/zones/zone-ramkund/infer-cause")
    print(f"  [OUTPUT] HTTP {res.status_code}")
    assert res.status_code == 200
    data = res.json()
    assert data["zoneId"] == "zone-ramkund"
    assert "synthesisSummary" in data
    assert len(data["synthesisSummary"]) > 50
    assert "confidenceScore" in data
    assert len(data["supportingSignals"]) > 0
    print(f"  [OUTPUT] Inferred Cause: '{data['inferredCause']}' (Confidence: {data['confidenceScore']})")
    print(f"  [OUTPUT] AI Summary: {data['synthesisSummary'][:180]}...")

@pytest.mark.live
@pytest.mark.openai
def test_reports_generate_dossier_live():
    print("\n[TEST: test_reports_generate_dossier_live]")
    res = client.post("/api/v1/reports/generate/INC-2026-0001")
    print(f"  [OUTPUT] HTTP {res.status_code}")
    assert res.status_code == 200
    data = res.json()
    assert data["incidentId"] == "INC-2026-0001"
    assert "dossierHash" in data
    assert len(data["dossierHash"]) == 64
    assert "auditChainVerification" in data
    assert data["status"] == "certified"
    assert "Section 43A IT Act" in data["legalCompliance"]
    print(f"  [OUTPUT] Certified Report: '{data['title']}'")
    print(f"  [OUTPUT] Cryptographic Hash: {data['dossierHash']}")

@pytest.mark.live
@pytest.mark.openai
def test_planning_deliberate_rest_live():
    print("\n[TEST: test_planning_deliberate_rest_live]")
    # Create session
    ses_res = client.post("/planning/sessions", json={
        "incidentId": "INC-2026-0001",
        "zoneId": "zone-ramkund",
        "problemStatement": "Surge density at riverbank bottlenecks"
    })
    assert ses_res.status_code == 200
    s_id = ses_res.json()["sessionId"]

    # Deliberate
    delib_res = client.post(f"/planning/sessions/{s_id}/deliberate", json={
        "message": "Enforce radial dispersal ring and hold incoming bus loops."
    })
    assert delib_res.status_code == 200
    delib = delib_res.json()
    assert "text" in delib
    assert len(delib["text"]) > 20
    assert delib["author"] == "Vantage Tactical AI"
    print(f"  [OUTPUT] AI Deliberation Response: {delib['text'][:200]}...")

@pytest.mark.live
@pytest.mark.supabase
def test_supabase_live_tables_integrity():
    print("\n[TEST: test_supabase_live_tables_integrity]")
    sb = get_supabase_client()
    assert sb is not None, "Supabase client must be connected"

    # Verify tables have live rows
    try:
        z = sb.table("zones").select("public_id, name").execute()
    except Exception as e:
        if "not allowed by policy" in str(e) or "403" in str(e):
            pytest.skip(f"Supabase network isolated in current test environment: {e}")
        raise
    assert len(z.data) >= 4
    print(f"  [OUTPUT] Verified {len(z.data)} active zones in Supabase PostGIS")

    r = sb.table("resources").select("public_id, agency, status").execute()
    assert len(r.data) >= 10
    print(f"  [OUTPUT] Verified {len(r.data)} active field resources in Supabase")

    w = sb.table("weather_observations").select("*").execute()
    assert len(w.data) >= 1
    print(f"  [OUTPUT] Verified live weather observations in Supabase (Heat Index: {w.data[-1]['heat_index_c']}°C)")
