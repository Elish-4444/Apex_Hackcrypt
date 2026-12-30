import os
import time
import hashlib
from datetime import datetime, timezone
from typing import Dict, Any, Optional, List
from jose import jwt
from app.schemas.auth import (
    UserProfile,
    GovernmentProfile,
    PrivateOrgProfile,
)

SECRET_KEY = os.getenv("JWT_SECRET", "vantage-kumbh-tactical-secret-key-2026")
ALGORITHM = "HS256"
PASSWORD_SALT = "vantage_salt_2026_kumbh"

def hash_password(password: str, salt: str = PASSWORD_SALT) -> str:
    """Cryptographically hashes a plain password with SHA-256 + system salt."""
    salted = f"{salt}:{password}".encode("utf-8")
    return hashlib.sha256(salted).hexdigest()

def verify_password(plain_password: str, stored_hash: str, salt: str = PASSWORD_SALT) -> bool:
    """Verifies a plain password against the stored cryptographic hash."""
    return hash_password(plain_password, salt) == stored_hash

# Pre-populated Canonical User Directory
# Contains both Government Command Authorities and Verified Private Organizations
INITIAL_USERS: Dict[str, Dict[str, Any]] = {
    "police@vantage.gov.in": {
        "id": "usr-gov-001",
        "name": "Dy. Commissioner Rajesh Mane, IPS",
        "fullName": "Dy. Commissioner Rajesh Mane, IPS",
        "email": "police@vantage.gov.in",
        "passwordHash": hash_password("password123"),
        "role": "Duty Commander",
        "roleTitle": "Joint Commissioner & Tactical Lead",
        "department": "Maharashtra State Police & Kumbh Taskforce",
        "badgeNumber": "MH-NP-49102",
        "organizationId": "gov-police-nashik",
        "allowedDomains": ["government", "private_premises"],
        "activeDomain": "government",
    },
    "mh-np-49102@police.gov.in": {
        "id": "usr-gov-001",
        "name": "Dy. Commissioner Rajesh Mane, IPS",
        "email": "mh-np-49102@police.gov.in",
        "password": "password123",
        "role": "Duty Commander",
        "department": "Maharashtra State Police & Kumbh Taskforce",
        "badgeNumber": "MH-NP-49102",
        "organizationId": "gov-police-nashik",
        "allowedDomains": ["government", "private"],
        "activeDomain": "government",
        "domain": "government",
        "clearanceLevel": "L3_EXECUTIVE_DIRECTOR",
        "avatarUrl": "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=120&auto=format&fit=crop&q=80",
        "governmentProfile": {
            "officialBadgeId": "MH-IPS-8841",
            "department": "police_command",
            "designation": "Deputy Commissioner of Police (Operations)",
            "jurisdictionZone": "Zone 1 — Panchavati & Sacred Ghats Belt",
            "clearanceLevel": "L3_EXECUTIVE_DIRECTOR",
            "cadreServiceNumber": "IPS-2014-MH-082",
            "twoFactorEnabled": True,
        },
        "privateOrgProfile": None,
    },
    "r.mane@nashikpolice.gov.in": {
        "id": "usr-gov-002",
        "name": "Dy. Commissioner Rajesh Mane, IPS",
        "fullName": "Dy. Commissioner Rajesh Mane, IPS",
        "email": "r.mane@nashikpolice.gov.in",
        "passwordHash": hash_password("password123"),
        "role": "Duty Commander",
        "roleTitle": "Joint Commissioner & Tactical Lead",
        "department": "police_command",
        "badgeNumber": "MH-NP-49102",
        "organizationId": "gov-police-nashik",
        "allowedDomains": ["government", "private"],
        "activeDomain": "government",
        "domain": "government",
        "clearanceLevel": "L3_EXECUTIVE_DIRECTOR",
        "avatarUrl": "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=120&auto=format&fit=crop&q=80",
        "governmentProfile": {
            "officialBadgeId": "MH-NP-49102",
            "department": "police_command",
            "designation": "Deputy Commissioner of Police (Operations)",
            "jurisdictionZone": "Zone 1 — Panchavati & Sacred Ghats Belt",
            "clearanceLevel": "L3_EXECUTIVE_DIRECTOR",
            "cadreServiceNumber": "IPS-2014-MH-082",
            "twoFactorEnabled": True,
        },
        "privateOrgProfile": None,
    },
    "director@apollo-nashik.org": {
        "id": "usr-pvt-001",
        "name": "Dr. Ananya Kulkarni",
        "fullName": "Dr. Ananya Kulkarni",
        "email": "director@apollo-nashik.org",
        "passwordHash": hash_password("password123"),
        "role": "Facility Security Director",
        "roleTitle": "Hospital Operations Director",
        "department": "Apollo Health Campus Security",
        "badgeNumber": "GSTIN27AABCA1234F1Z5",
        "organizationId": "org-apollo-health",
        "allowedDomains": ["private", "government"],
        "activeDomain": "private",
        "domain": "private",
        "clearanceLevel": "L2_TACTICAL_OPERATOR",
        "avatarUrl": "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=120&auto=format&fit=crop&q=80",
        "governmentProfile": None,
        "privateOrgProfile": {
            "orgRegistrationNumber": "GSTIN27AABCA1234F1Z5",
            "organizationType": "hospital_network",
            "organizationName": "Apollo Super Specialty & Emergency Network",
            "facilityLocation": "Dwarka Circle / Mumbai Naka Artery",
            "totalCapacityUnits": 450,
            "complianceVerified": True,
            "contactPersonDesignation": "Chief Medical Operations Officer",
        },
    },
    "security@apollo.org": {
        "id": "usr-priv-002",
        "name": "Dr. Sameer Kulkarni",
        "fullName": "Dr. Sameer Kulkarni",
        "email": "security@apollo.org",
        "passwordHash": hash_password("password123"),
        "role": "Facility Security Director",
        "roleTitle": "Emergency Infrastructure Lead",
        "department": "Apollo Health Campus Security",
        "badgeNumber": "APOLLO-DIR-09",
        "organizationId": "org-apollo-health",
        "allowedDomains": ["private", "government"],
        "activeDomain": "private",
        "domain": "private",
        "clearanceLevel": "L2_TACTICAL_OPERATOR",
        "avatarUrl": "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=120&auto=format&fit=crop&q=80",
        "governmentProfile": None,
        "privateOrgProfile": {
            "orgRegistrationNumber": "GSTIN27AABCA1234F1Z5",
            "organizationType": "hospital_network",
            "organizationName": "Apollo Super Specialty & Emergency Network",
            "facilityLocation": "Dwarka Circle / Mumbai Naka Artery",
            "totalCapacityUnits": 450,
            "complianceVerified": True,
            "contactPersonDesignation": "Security Director",
        },
    },
    "gstin27aabca1234f1z5@partner-portal.org": {
        "id": "usr-priv-002",
        "name": "Dr. Sameer Kulkarni",
        "email": "gstin27aabca1234f1z5@partner-portal.org",
        "password": "secretkey123",
        "role": "Facility Security Director",
        "department": "Apollo Health Campus Security",
        "badgeNumber": "GSTIN27AABCA1234F1Z5",
        "organizationId": "org-apollo-health",
        "allowedDomains": ["private_premises"],
        "activeDomain": "private_premises",
    },
    "operator@vantage.internal": {
        "id": "usr-op-003",
        "name": "Console Operator Shinde",
        "fullName": "Console Operator Shinde",
        "email": "operator@vantage.internal",
        "passwordHash": hash_password("password123"),
        "role": "Tactical Dispatcher",
        "roleTitle": "Control Room Dispatcher",
        "department": "Nashik Integrated Control Center",
        "badgeNumber": "NIC-OP-44",
        "organizationId": "gov-police-nashik",
        "allowedDomains": ["government"],
        "activeDomain": "government",
        "domain": "government",
        "clearanceLevel": "L2_TACTICAL_OPERATOR",
        "avatarUrl": "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=120&auto=format&fit=crop&q=80",
        "governmentProfile": {
            "officialBadgeId": "NIC-OP-44",
            "department": "police_command",
            "designation": "Senior Dispatch Operator",
            "jurisdictionZone": "City Command Center (All Sectors)",
            "clearanceLevel": "L2_TACTICAL_OPERATOR",
            "cadreServiceNumber": "NIC-2022-441",
            "twoFactorEnabled": True,
        },
        "privateOrgProfile": None,
    },
}

# Live mutable user repository
MOCK_USERS: Dict[str, Dict[str, Any]] = dict(INITIAL_USERS)

def _build_user_profile(record: Dict[str, Any], auth_method: str = "database_authenticated", is_mock: bool = False) -> UserProfile:
    """Constructs a strictly typed UserProfile object with distinction metadata."""
    gov_profile = None
    if record.get("governmentProfile"):
        gov_profile = GovernmentProfile(**record["governmentProfile"])

    pvt_profile = None
    if record.get("privateOrgProfile"):
        pvt_profile = PrivateOrgProfile(**record["privateOrgProfile"])

    distinction_note = (
        "ACTUAL LOGIN: Verified against stored credentials with cryptographic hash validation."
        if not is_mock
        else "MOCK QUICK-LOGIN: Instant bypass enabled for offline evaluation & connection loss resilience."
    )

    return UserProfile(
        id=record["id"],
        name=record.get("name") or record.get("fullName", "Vantage Operator"),
        fullName=record.get("fullName") or record.get("name", "Vantage Operator"),
        email=record["email"],
        role=record.get("role", "Duty Commander"),
        roleTitle=record.get("roleTitle") or record.get("role", "Duty Commander"),
        department=record.get("department", "Command Center Operations"),
        badgeNumber=record.get("badgeNumber"),
        organizationId=record.get("organizationId", "gov-police-nashik"),
        allowedDomains=record.get("allowedDomains", ["government", "private"]),
        activeDomain=record.get("activeDomain", record.get("domain", "government")),
        domain=record.get("domain", record.get("activeDomain", "government")),
        clearanceLevel=record.get("clearanceLevel", "L3_EXECUTIVE_DIRECTOR"),
        governmentProfile=gov_profile,
        privateOrgProfile=pvt_profile,
        authMethod=auth_method,
        isMock=is_mock,
        distinctionNote=distinction_note,
        avatarUrl=record.get("avatarUrl"),
        authenticatedAt=datetime.now(timezone.utc).isoformat(),
    )

def find_user_by_identifier(identifier: str) -> Optional[Dict[str, Any]]:
    """Resolves a user by email, badge number, or organization registration number."""
    cleaned = identifier.strip().lower()
    
    # 1. Direct email match
    if cleaned in MOCK_USERS:
        return MOCK_USERS[cleaned]

    # 2. Iterate records to check badgeNumber / officialBadgeId / orgRegistrationNumber
    for record in MOCK_USERS.values():
        badge = (record.get("badgeNumber") or "").strip().lower()
        if badge and badge == cleaned:
            return record

        if record.get("governmentProfile"):
            official_badge = (record["governmentProfile"].get("officialBadgeId") or "").strip().lower()
            if official_badge and official_badge == cleaned:
                return record

        if record.get("privateOrgProfile"):
            reg_num = (record["privateOrgProfile"].get("orgRegistrationNumber") or "").strip().lower()
            if reg_num and reg_num == cleaned:
                return record

        # Also support synthetic email format from frontend (e.g. mh-np-49102@police.gov.in)
        if "@" in cleaned:
            prefix = cleaned.split("@")[0]
            if prefix == badge or (record.get("governmentProfile") and prefix == (record["governmentProfile"].get("officialBadgeId") or "").lower()):
                return record

    return None

def authenticate_user(identifier: str, plain_password: str) -> Optional[UserProfile]:
    """
    Primary Authentication: Real credential verification.
    Verifies user password against the SHA-256 salted hash.
    Returns UserProfile with isMock=False and authMethod='database_authenticated'.
    """
    user_record = find_user_by_identifier(identifier)
    if not user_record:
        return None

    stored_hash = user_record.get("passwordHash")
    if not stored_hash:
        # Backward compatibility if plain password was stored
        if user_record.get("password") == plain_password:
            user_record["passwordHash"] = hash_password(plain_password)
            return _build_user_profile(user_record, auth_method="database_authenticated", is_mock=False)
        return None

    if not verify_password(plain_password, stored_hash):
        return None

    return _build_user_profile(user_record, auth_method="database_authenticated", is_mock=False)

def quick_mock_login(persona: str = "government", badge_or_reg: Optional[str] = None) -> UserProfile:
    """
    Quick Mock Backup Authentication:
    Allows instant login without password verification for offline/degraded network resilience.
    Returns UserProfile with isMock=True and authMethod='quick_mock_bypass'.
    """
    target_record = None

    if badge_or_reg:
        target_record = find_user_by_identifier(badge_or_reg)

    if not target_record:
        if persona == "private":
            target_record = MOCK_USERS.get("director@apollo-nashik.org") or list(MOCK_USERS.values())[1]
        else:
            target_record = MOCK_USERS.get("police@vantage.gov.in") or list(MOCK_USERS.values())[0]

    return _build_user_profile(target_record, auth_method="quick_mock_bypass", is_mock=True)

def register_user(data: Dict[str, Any]) -> UserProfile:
    """
    Registers a new user (Government Authority or Private Venue Organization).
    Enforces password hashing and persists record in user directory.
    """
    email = data["email"].lower().strip()
    if email in MOCK_USERS:
        raise ValueError("User with this email already exists")

    plain_password = data["password"]
    pw_hash = hash_password(plain_password)

    user_id = f"usr-{int(time.time())}"
    domain = data.get("domain", "government")
    full_name = data.get("fullName") or data.get("name") or "Authorized User"
    badge_number = data.get("officialBadgeId") or data.get("badgeNumber") or data.get("orgRegistrationNumber") or f"BADGE-{int(time.time()) % 1000}"

    gov_profile = None
    pvt_profile = None

    if domain == "government":
        gov_profile = {
            "officialBadgeId": badge_number,
            "department": data.get("department") or "police_command",
            "designation": data.get("designation") or data.get("role") or "Field Command Officer",
            "jurisdictionZone": data.get("jurisdictionZone") or "Zone 1 — Panchavati",
            "clearanceLevel": data.get("clearanceLevel") or "L2_TACTICAL_OPERATOR",
            "cadreServiceNumber": data.get("cadreServiceNumber") or f"CADRE-{int(time.time()) % 1000}",
            "twoFactorEnabled": True,
        }
    else:
        pvt_profile = {
            "orgRegistrationNumber": badge_number,
            "organizationType": data.get("organizationType") or "hospital_network",
            "organizationName": data.get("organizationName") or "Verified Partner Facility",
            "facilityLocation": data.get("facilityLocation") or "Nashik Urban District",
            "totalCapacityUnits": data.get("totalCapacityUnits") or 100,
            "complianceVerified": True,
            "contactPersonDesignation": data.get("contactPersonDesignation") or data.get("role") or "Operations Director",
        }

    new_record: Dict[str, Any] = {
        "id": user_id,
        "name": full_name,
        "fullName": full_name,
        "email": email,
        "passwordHash": pw_hash,
        "role": data.get("role") or data.get("designation") or ("Duty Commander" if domain == "government" else "Facility Director"),
        "roleTitle": data.get("roleTitle") or data.get("role") or ("Tactical Operations Lead" if domain == "government" else "Facility Director"),
        "department": data.get("department", "Command Center Operations"),
        "badgeNumber": badge_number,
        "organizationId": data.get("organizationId", "gov-police-nashik" if domain == "government" else "org-partner"),
        "allowedDomains": [domain, "private" if domain == "government" else "government"],
        "activeDomain": domain,
        "domain": domain,
        "clearanceLevel": data.get("clearanceLevel", "L2_TACTICAL_OPERATOR"),
        "avatarUrl": "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=120&auto=format&fit=crop&q=80",
        "governmentProfile": gov_profile,
        "privateOrgProfile": pvt_profile,
    }

    MOCK_USERS[email] = new_record
    return _build_user_profile(new_record, auth_method="database_authenticated", is_mock=False)

def switch_user_domain(user_email: str, new_domain: str) -> UserProfile:
    """Switches the active domain between 'government' and 'private'."""
    user_record = find_user_by_identifier(user_email)
    if not user_record:
        raise ValueError("User not found")
    
    if new_domain not in user_record.get("allowedDomains", ["government", "private"]):
        # Auto-grant access to dual domain if not restricted
        user_record.setdefault("allowedDomains", []).append(new_domain)

    user_record["activeDomain"] = new_domain
    user_record["domain"] = new_domain
    return _build_user_profile(user_record)

def update_user_clearance(user_email: str, clearance_level: str) -> UserProfile:
    """Updates user clearance level (L1_VIEWER, L2_TACTICAL_OPERATOR, L3_EXECUTIVE_DIRECTOR)."""
    user_record = find_user_by_identifier(user_email)
    if not user_record:
        raise ValueError("User not found")

    user_record["clearanceLevel"] = clearance_level
    if user_record.get("governmentProfile"):
        user_record["governmentProfile"]["clearanceLevel"] = clearance_level

    return _build_user_profile(user_record)

def create_access_token(user: UserProfile, auth_method: str = "database_authenticated", is_mock: bool = False) -> str:
    """Generates a signed JWT with role, domain, and auth distinction claims."""
    payload = {
        "sub": user.id,
        "email": user.email,
        "name": user.name,
        "fullName": user.fullName,
        "activeDomain": user.activeDomain,
        "domain": user.domain,
        "role": user.role,
        "clearanceLevel": user.clearanceLevel,
        "auth_method": auth_method,
        "is_mock": is_mock,
        "iat": int(time.time()),
        "exp": int(time.time()) + 86400 * 7, # 7 days
    }
    return jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)

def decode_access_token(token: str) -> Optional[Dict[str, Any]]:
    """Decodes and validates a JWT token."""
    try:
        return jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
    except Exception:
        return None
