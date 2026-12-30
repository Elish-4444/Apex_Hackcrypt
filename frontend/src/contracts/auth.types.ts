/**
 * Vantage Identity & Access Control Types
 * Aligned with PRD user personas:
 * - Government Authorities (Police Command, Municipal Commissioners, Traffic Bureau, Disaster Mgmt, Health Directorate)
 * - Private Organizations (Hospital Networks, Hotel & Lodge Associations, Transport/Fleet Operators, Event/Religious Trusts)
 */

export type UserDomain = "government" | "private";

export type GovernmentDepartment =
  | "police_command"
  | "traffic_police"
  | "municipal_corporation"
  | "disaster_management"
  | "health_directorate"
  | "transit_authority";

export type PrivateOrganizationType =
  | "hospital_network"
  | "hotel_association"
  | "transport_fleet"
  | "temple_religious_trust"
  | "emergency_service_provider";

export type SecurityClearanceLevel = "L1_VIEWER" | "L2_TACTICAL_OPERATOR" | "L3_EXECUTIVE_DIRECTOR";

export interface GovernmentProfile {
  officialBadgeId: string;
  department: GovernmentDepartment;
  designation: string;
  jurisdictionZone: string;
  clearanceLevel: SecurityClearanceLevel;
  cadreServiceNumber: string;
  twoFactorEnabled: boolean;
}

export interface PrivateOrgProfile {
  orgRegistrationNumber: string; // GSTIN / Trust Reg / CIN
  organizationType: PrivateOrganizationType;
  organizationName: string;
  facilityLocation: string;
  totalCapacityUnits: number; // e.g. beds, rooms, fleet vehicles
  complianceVerified: boolean;
  contactPersonDesignation: string;
}

export interface VantageUser {
  id: string;
  fullName: string;
  email: string;
  domain: UserDomain;
  roleTitle: string;
  avatarUrl?: string;
  governmentProfile?: GovernmentProfile;
  privateOrgProfile?: PrivateOrgProfile;
  authenticatedAt: string;
  sessionToken: string;
}

export interface AuthState {
  user: VantageUser | null;
  isAuthenticated: boolean;
  activeDomain: UserDomain;
  isLoading: boolean;
}

export interface GovernmentLoginCredentials {
  badgeOrEmail: string;
  servicePin: string;
  department: GovernmentDepartment;
  twoFactorOtp?: string;
}

export interface PrivateOrgLoginCredentials {
  orgRegOrEmail: string;
  accessKey: string;
  orgType: PrivateOrganizationType;
}

export interface GovernmentRegisterPayload {
  fullName: string;
  email: string;
  officialBadgeId: string;
  department: GovernmentDepartment;
  designation: string;
  jurisdictionZone: string;
  cadreServiceNumber: string;
  password: string;
}

export interface PrivateOrgRegisterPayload {
  fullName: string;
  email: string;
  organizationName: string;
  orgRegistrationNumber: string;
  organizationType: PrivateOrganizationType;
  facilityLocation: string;
  totalCapacityUnits: number;
  contactPersonDesignation: string;
  password: string;
}
