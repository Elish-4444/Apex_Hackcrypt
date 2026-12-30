import type { VantageUser } from "@/contracts/auth.types";

export const MOCK_GOV_USER: VantageUser = {
  id: "usr-gov-001",
  fullName: "Dy. Commissioner Rajesh Mane, IPS",
  email: "r.mane@nashikpolice.gov.in",
  domain: "government",
  roleTitle: "Joint Commissioner & Tactical Lead",
  avatarUrl: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=120&auto=format&fit=crop&q=80",
  authenticatedAt: "2026-09-24T14:30:00.000Z",
  sessionToken: "vtg_gov_sec_token_99214_auth",
  governmentProfile: {
    officialBadgeId: "MH-NP-49102",
    department: "police_command",
    designation: "Deputy Commissioner of Police (Operations)",
    jurisdictionZone: "Zone 1 — Panchavati & Sacred Ghats Belt",
    clearanceLevel: "L3_EXECUTIVE_DIRECTOR",
    cadreServiceNumber: "IPS-2014-MH-082",
    twoFactorEnabled: true,
  },
};

export const MOCK_PRIVATE_USER: VantageUser = {
  id: "usr-pvt-001",
  fullName: "Dr. Ananya Kulkarni",
  email: "director@apollo-nashik.org",
  domain: "private",
  roleTitle: "Hospital Operations Director",
  avatarUrl: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=120&auto=format&fit=crop&q=80",
  authenticatedAt: "2026-09-24T14:32:00.000Z",
  sessionToken: "vtg_pvt_sec_token_58102_auth",
  privateOrgProfile: {
    orgRegistrationNumber: "GSTIN27AABCA1234F1Z5",
    organizationType: "hospital_network",
    organizationName: "Apollo Super Specialty & Emergency Network",
    facilityLocation: "Dwarka Circle / Mumbai Naka Artery",
    totalCapacityUnits: 450,
    complianceVerified: true,
    contactPersonDesignation: "Chief Medical Operations Officer",
  },
};
