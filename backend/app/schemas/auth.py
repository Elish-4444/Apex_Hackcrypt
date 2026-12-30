from typing import List, Optional, Literal, Dict, Any
from pydantic import BaseModel, Field

class GovernmentProfile(BaseModel):
    officialBadgeId: str = Field(default="BADGE-001", description="Official state/national officer badge ID")
    department: str = Field(default="police_command", description="Government department/cadre")
    designation: str = Field(default="Field Command Officer", description="Official designation title")
    jurisdictionZone: str = Field(default="Zone 1 — Panchavati", description="Monitored sector jurisdiction")
    clearanceLevel: str = Field(
        default="L2_TACTICAL_OPERATOR",
        description="Security clearance: L1_VIEWER, L2_TACTICAL_OPERATOR, L3_EXECUTIVE_DIRECTOR"
    )
    cadreServiceNumber: str = Field(default="IPS-2014-MH-082", description="Cadre service serial")
    twoFactorEnabled: bool = Field(default=True, description="2FA OTP status")

class PrivateOrgProfile(BaseModel):
    orgRegistrationNumber: str = Field(default="GSTIN-TEMP-001", description="GSTIN / CIN / Trust Registration number")
    organizationType: str = Field(default="hospital_network", description="Type of private facility/organization")
    organizationName: str = Field(default="Verified Partner Facility", description="Full registered legal entity name")
    facilityLocation: str = Field(default="Nashik Urban District", description="Campus / facility address")
    totalCapacityUnits: int = Field(default=100, description="Available capacity units (beds/rooms/vehicles)")
    complianceVerified: bool = Field(default=True, description="Legal compliance verification status")
    contactPersonDesignation: str = Field(default="Operations Director", description="Title of authorized contact")

class UserProfile(BaseModel):
    id: str
    name: str
    fullName: Optional[str] = None
    email: str
    role: str = "Duty Commander"
    roleTitle: Optional[str] = None
    department: Optional[str] = "Command Center Operations"
    badgeNumber: Optional[str] = None
    organizationId: Optional[str] = "gov-police-nashik"
    allowedDomains: List[str] = Field(default_factory=lambda: ["government", "private"])
    activeDomain: str = "government"
    domain: Optional[str] = "government"
    clearanceLevel: Optional[str] = "L3_EXECUTIVE_DIRECTOR"
    governmentProfile: Optional[GovernmentProfile] = None
    privateOrgProfile: Optional[PrivateOrgProfile] = None
    authMethod: str = Field(
        default="database_authenticated",
        description="'database_authenticated' for authentic password login; 'quick_mock_bypass' for offline emergency mock login"
    )
    isMock: bool = Field(
        default=False,
        description="False for authentic credential validation; True for quick mock offline bypass"
    )
    distinctionNote: Optional[str] = Field(
        default=None,
        description="Explicit description clarifying whether this identity is authentic or an offline demo mock"
    )
    avatarUrl: Optional[str] = None
    authenticatedAt: Optional[str] = None

class LoginRequest(BaseModel):
    email: Optional[str] = None
    badgeOrEmail: Optional[str] = None
    orgRegOrEmail: Optional[str] = None
    password: Optional[str] = None
    servicePin: Optional[str] = None
    accessKey: Optional[str] = None
    department: Optional[str] = None
    domain: Optional[str] = None
    twoFactorOtp: Optional[str] = None

class QuickMockLoginRequest(BaseModel):
    persona: Optional[Literal["government", "private"]] = Field(
        default="government",
        description="Select persona to instantly emulate: 'government' or 'private'"
    )
    badgeOrReg: Optional[str] = Field(
        default=None,
        description="Optional badge ID or registration number to mock (e.g. 'MH-NP-49102' or 'GSTIN27AABCA1234F1Z5')"
    )

class SignupRequest(BaseModel):
    name: Optional[str] = None
    fullName: Optional[str] = None
    email: str
    password: str
    domain: Optional[str] = "government"
    # Government-specific fields
    department: Optional[str] = None
    badgeNumber: Optional[str] = None
    officialBadgeId: Optional[str] = None
    designation: Optional[str] = None
    jurisdictionZone: Optional[str] = None
    cadreServiceNumber: Optional[str] = None
    role: Optional[str] = None
    roleTitle: Optional[str] = None
    # Private organization-specific fields
    organizationName: Optional[str] = None
    orgRegistrationNumber: Optional[str] = None
    organizationType: Optional[str] = None
    facilityLocation: Optional[str] = None
    totalCapacityUnits: Optional[int] = None
    contactPersonDesignation: Optional[str] = None

class SwitchDomainRequest(BaseModel):
    domain: str

class RoleUpdateRequest(BaseModel):
    clearanceLevel: str # "L1_VIEWER" | "L2_TACTICAL_OPERATOR" | "L3_EXECUTIVE_DIRECTOR"

class TokenResponse(BaseModel):
    accessToken: str
    tokenType: str = "bearer"
    user: UserProfile
    authMethod: str = "database_authenticated"
    isMock: bool = False
    distinctionNote: str

class LogoutResponse(BaseModel):
    success: bool = True
    message: str
    authMethod: str = "database_authenticated"
