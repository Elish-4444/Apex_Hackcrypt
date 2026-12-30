import pytest
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def test_actual_login_success():
    """Verify authentic login succeeds with valid credentials and marks authMethod as database_authenticated."""
    res = client.post("/api/v1/auth/login", json={
        "email": "police@vantage.gov.in",
        "password": "password123"
    })
    assert res.status_code == 200
    data = res.json()
    assert "accessToken" in data
    assert data["authMethod"] == "database_authenticated"
    assert data["isMock"] is False
    assert "ACTUAL LOGIN" in data["distinctionNote"]
    assert data["user"]["email"] == "police@vantage.gov.in"
    assert data["user"]["clearanceLevel"] == "L3_EXECUTIVE_DIRECTOR"

def test_actual_login_with_badge_id():
    """Verify authentic login using official police badge number instead of email."""
    res = client.post("/api/v1/auth/login", json={
        "badgeOrEmail": "MH-NP-49102",
        "servicePin": "password123"
    })
    assert res.status_code == 200
    data = res.json()
    assert data["authMethod"] == "database_authenticated"
    assert data["isMock"] is False
    assert data["user"]["badgeNumber"] == "MH-NP-49102"
    assert data["user"]["governmentProfile"]["officialBadgeId"] == "MH-NP-49102"

def test_actual_login_with_private_org_reg():
    """Verify authentic login for private hospital network using GSTIN registration number."""
    res = client.post("/api/v1/auth/login", json={
        "orgRegOrEmail": "GSTIN27AABCA1234F1Z5",
        "accessKey": "password123"
    })
    assert res.status_code == 200
    data = res.json()
    assert data["authMethod"] == "database_authenticated"
    assert data["isMock"] is False
    assert data["user"]["privateOrgProfile"]["orgRegistrationNumber"] == "GSTIN27AABCA1234F1Z5"
    assert data["user"]["privateOrgProfile"]["organizationName"] == "Apollo Super Specialty & Emergency Network"

def test_actual_login_wrong_password_rejected():
    """Verify authentic login strictly rejects incorrect passwords with HTTP 401."""
    res = client.post("/api/v1/auth/login", json={
        "email": "police@vantage.gov.in",
        "password": "wrong-password-999"
    })
    assert res.status_code == 401
    assert "Invalid tactical credentials" in res.json()["detail"]

def test_actual_login_unknown_user_rejected():
    """Verify authentic login rejects non-existent email/badge with HTTP 401."""
    res = client.post("/api/v1/auth/login", json={
        "email": "unknown.officer@domain.gov.in",
        "password": "password123"
    })
    assert res.status_code == 401

def test_quick_mock_login_government():
    """
    Verify quick mock login instantly authenticates without password,
    tagging session with isMock=True and authMethod='quick_mock_bypass'.
    """
    res = client.post("/api/v1/auth/quick-mock-login", json={"persona": "government"})
    assert res.status_code == 200
    data = res.json()
    assert "accessToken" in data
    assert data["authMethod"] == "quick_mock_bypass"
    assert data["isMock"] is True
    assert "MOCK QUICK-LOGIN" in data["distinctionNote"]
    assert data["user"]["domain"] == "government"
    assert data["user"]["governmentProfile"] is not None

def test_quick_mock_login_private():
    """Verify quick mock login for private organization persona."""
    res = client.post("/api/v1/auth/quick-login", json={"persona": "private"})
    assert res.status_code == 200
    data = res.json()
    assert data["authMethod"] == "quick_mock_bypass"
    assert data["isMock"] is True
    assert data["user"]["domain"] == "private"
    assert data["user"]["privateOrgProfile"] is not None

def test_signup_new_user_and_authenticate():
    """Verify full registration of a new tactical commander, followed by authentic login."""
    test_email = "inspector.kadam@nashikpolice.gov.in"
    test_pw = "Kadam#Tactical@2026"

    signup_res = client.post("/api/v1/auth/signup", json={
        "fullName": "Inspector Manoj Kadam",
        "email": test_email,
        "password": test_pw,
        "domain": "government",
        "officialBadgeId": "MH-NP-88901",
        "department": "police_command",
        "designation": "Station Commander (Tapovan)",
        "jurisdictionZone": "Zone 4 — Tapovan Perimeter",
        "clearanceLevel": "L2_TACTICAL_OPERATOR"
    })
    assert signup_res.status_code == 200
    signup_data = signup_res.json()
    assert signup_data["user"]["email"] == test_email
    assert signup_data["authMethod"] == "database_authenticated"
    assert signup_data["isMock"] is False

    # Login with the newly registered user and password
    login_res = client.post("/api/v1/auth/login", json={
        "email": test_email,
        "password": test_pw
    })
    assert login_res.status_code == 200
    login_data = login_res.json()
    assert login_data["user"]["email"] == test_email
    assert login_data["user"]["governmentProfile"]["officialBadgeId"] == "MH-NP-88901"

def test_get_me_endpoint_with_bearer_token():
    """Verify GET /auth/me decodes Bearer token and returns matching operator profile."""
    # Obtain token via authentic login
    login_res = client.post("/api/v1/auth/login", json={
        "email": "police@vantage.gov.in",
        "password": "password123"
    })
    token = login_res.json()["accessToken"]

    me_res = client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert me_res.status_code == 200
    me_data = me_res.json()
    assert me_data["email"] == "police@vantage.gov.in"
    assert me_data["authMethod"] == "database_authenticated"
    assert me_data["isMock"] is False

def test_switch_domain():
    """Verify switching active domain between government and private."""
    login_res = client.post("/api/v1/auth/login", json={
        "email": "police@vantage.gov.in",
        "password": "password123"
    })
    token = login_res.json()["accessToken"]

    switch_res = client.post(
        "/api/v1/auth/switch-domain",
        json={"domain": "private"},
        headers={"Authorization": f"Bearer {token}"}
    )
    assert switch_res.status_code == 200
    assert switch_res.json()["activeDomain"] == "private"
    assert switch_res.json()["domain"] == "private"

def test_update_role_clearance():
    """Verify updating operator clearance level."""
    login_res = client.post("/api/v1/auth/login", json={
        "email": "police@vantage.gov.in",
        "password": "password123"
    })
    token = login_res.json()["accessToken"]

    role_res = client.post(
        "/api/v1/auth/role",
        json={"clearanceLevel": "L3_EXECUTIVE_DIRECTOR"},
        headers={"Authorization": f"Bearer {token}"}
    )
    assert role_res.status_code == 200
    assert role_res.json()["clearanceLevel"] == "L3_EXECUTIVE_DIRECTOR"

def test_logout_endpoints():
    """Verify logout endpoints return success confirmations."""
    # Authentic logout
    login_res = client.post("/api/v1/auth/login", json={
        "email": "police@vantage.gov.in",
        "password": "password123"
    })
    token = login_res.json()["accessToken"]

    logout_res = client.post("/api/v1/auth/logout", headers={"Authorization": f"Bearer {token}"})
    assert logout_res.status_code == 200
    assert logout_res.json()["success"] is True
    assert logout_res.json()["authMethod"] == "database_authenticated"

    # Quick mock logout
    quick_logout_res = client.post("/api/v1/auth/quick-mock-logout")
    assert quick_logout_res.status_code == 200
    assert quick_logout_res.json()["success"] is True
    assert quick_logout_res.json()["authMethod"] == "quick_mock_bypass"
