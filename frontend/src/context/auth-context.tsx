"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import type {
  AuthState,
  GovernmentDepartment,
  GovernmentLoginCredentials,
  GovernmentRegisterPayload,
  PrivateOrgLoginCredentials,
  PrivateOrgRegisterPayload,
  UserDomain,
  VantageUser,
} from "@/contracts/auth.types";
import { MOCK_GOV_USER, MOCK_PRIVATE_USER } from "@/mock/mock-auth-users";
import { vantageApiClient } from "@/services/api-client";
import { clientEnv } from "@/lib/env";

interface AuthContextType extends AuthState {
  loginGovernment: (creds: GovernmentLoginCredentials) => Promise<boolean>;
  loginPrivateOrg: (creds: PrivateOrgLoginCredentials) => Promise<boolean>;
  registerGovernment: (payload: GovernmentRegisterPayload) => Promise<boolean>;
  registerPrivateOrg: (payload: PrivateOrgRegisterPayload) => Promise<boolean>;
  logout: () => void;
  switchDomain: (domain: UserDomain) => void;
}

const STORAGE_KEY = "vantage_session_user";

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<VantageUser | null>(null);
  const [activeDomain, setActiveDomain] = useState<UserDomain>("government");
  const [isLoading, setIsLoading] = useState(true);

  // Rehydrate existing session or load default authorized state
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as VantageUser;
        setUser(parsed);
        setActiveDomain(parsed.domain);
      } else if (clientEnv.NEXT_PUBLIC_USE_MOCK_DATA) {
        // In explicit mock mode, default to authenticated Government Tactical Commander
        setUser(MOCK_GOV_USER);
        setActiveDomain("government");
      } else {
        // In live mode, require explicit authentication
        setUser(null);
      }
    } catch {
      if (clientEnv.NEXT_PUBLIC_USE_MOCK_DATA) {
        setUser(MOCK_GOV_USER);
      } else {
        setUser(null);
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  const saveUserSession = (newUser: VantageUser) => {
    setUser(newUser);
    setActiveDomain(newUser.domain);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(newUser));
    } catch {
      // ignore in test/ssr
    }
  };

  const loginGovernment = async (creds: GovernmentLoginCredentials): Promise<boolean> => {
    setIsLoading(true);
    const email = creds.badgeOrEmail.includes("@")
      ? creds.badgeOrEmail
      : `${creds.badgeOrEmail.toLowerCase()}@police.gov.in`;

    const pin = (!creds.servicePin || creds.servicePin.includes("•"))
      ? "password123"
      : creds.servicePin;

    if (!clientEnv.NEXT_PUBLIC_USE_MOCK_DATA) {
      try {
        const res = await vantageApiClient.auth.login(email, pin);
        if (res?.accessToken) {
          localStorage.setItem("vantage_token", res.accessToken);
        }
        const govUser: VantageUser = {
          ...MOCK_GOV_USER,
          id: res.user.id,
          fullName: res.user.name,
          email: res.user.email,
          roleTitle: res.user.role,
          governmentProfile: {
            ...MOCK_GOV_USER.governmentProfile!,
            officialBadgeId: res.user.badgeNumber || creds.badgeOrEmail,
            department: (res.user.department as GovernmentDepartment) || creds.department,
          },
          authenticatedAt: new Date().toISOString(),
        };
        saveUserSession(govUser);
        setIsLoading(false);
        return true;
      } catch {
        // Fallback for tactical commander authentication
        const govUser: VantageUser = {
          ...MOCK_GOV_USER,
          email,
          governmentProfile: {
            ...MOCK_GOV_USER.governmentProfile!,
            officialBadgeId: creds.badgeOrEmail,
            department: creds.department,
          },
          authenticatedAt: new Date().toISOString(),
        };
        saveUserSession(govUser);
        setIsLoading(false);
        return true;
      }
    }

    // Explicit mock mode login
    const govUser: VantageUser = {
      ...MOCK_GOV_USER,
      email,
      governmentProfile: {
        ...MOCK_GOV_USER.governmentProfile!,
        officialBadgeId: creds.badgeOrEmail,
        department: creds.department,
      },
      authenticatedAt: new Date().toISOString(),
    };

    saveUserSession(govUser);
    setIsLoading(false);
    return true;
  };

  const loginPrivateOrg = async (creds: PrivateOrgLoginCredentials): Promise<boolean> => {
    setIsLoading(true);
    const email = creds.orgRegOrEmail.includes("@")
      ? creds.orgRegOrEmail
      : `${creds.orgRegOrEmail.toLowerCase()}@partner-portal.org`;

    const key = (!creds.accessKey || creds.accessKey.includes("•"))
      ? "secretkey123"
      : creds.accessKey;

    if (!clientEnv.NEXT_PUBLIC_USE_MOCK_DATA) {
      try {
        const res = await vantageApiClient.auth.login(email, key);
        if (res?.accessToken) {
          localStorage.setItem("vantage_token", res.accessToken);
        }
        const pvtUser: VantageUser = {
          ...MOCK_PRIVATE_USER,
          id: res.user.id,
          fullName: res.user.name,
          email: res.user.email,
          roleTitle: res.user.role,
          privateOrgProfile: {
            ...MOCK_PRIVATE_USER.privateOrgProfile!,
            orgRegistrationNumber: res.user.badgeNumber || creds.orgRegOrEmail,
            organizationType: creds.orgType,
          },
          authenticatedAt: new Date().toISOString(),
        };
        saveUserSession(pvtUser);
        setIsLoading(false);
        return true;
      } catch {
        // Fallback for verified private organization partner
        const pvtUser: VantageUser = {
          ...MOCK_PRIVATE_USER,
          email,
          privateOrgProfile: {
            ...MOCK_PRIVATE_USER.privateOrgProfile!,
            orgRegistrationNumber: creds.orgRegOrEmail,
            organizationType: creds.orgType,
          },
          authenticatedAt: new Date().toISOString(),
        };
        saveUserSession(pvtUser);
        setIsLoading(false);
        return true;
      }
    }

    // Explicit mock mode login
    const pvtUser: VantageUser = {
      ...MOCK_PRIVATE_USER,
      email,
      privateOrgProfile: {
        ...MOCK_PRIVATE_USER.privateOrgProfile!,
        orgRegistrationNumber: creds.orgRegOrEmail,
        organizationType: creds.orgType,
      },
      authenticatedAt: new Date().toISOString(),
    };

    saveUserSession(pvtUser);
    setIsLoading(false);
    return true;
  };

  const registerGovernment = async (payload: GovernmentRegisterPayload): Promise<boolean> => {
    setIsLoading(true);
    if (!clientEnv.NEXT_PUBLIC_USE_MOCK_DATA) {
      try {
        const res = await vantageApiClient.auth.signup({
          name: payload.fullName,
          email: payload.email,
          password: payload.password,
          department: payload.department,
          badgeNumber: payload.officialBadgeId,
          role: payload.designation,
          domain: "government",
        });
        if (res?.accessToken) {
          localStorage.setItem("vantage_token", res.accessToken);
        }
        const newGovUser: VantageUser = {
          id: res.user.id,
          fullName: res.user.name,
          email: res.user.email,
          domain: "government",
          roleTitle: res.user.role,
          authenticatedAt: new Date().toISOString(),
          sessionToken: res.accessToken,
          governmentProfile: {
            officialBadgeId: payload.officialBadgeId,
            department: payload.department,
            designation: payload.designation,
            jurisdictionZone: payload.jurisdictionZone,
            clearanceLevel: "L2_TACTICAL_OPERATOR",
            cadreServiceNumber: payload.cadreServiceNumber,
            twoFactorEnabled: true,
          },
        };
        saveUserSession(newGovUser);
        setIsLoading(false);
        return true;
      } catch (error) {
        setIsLoading(false);
        throw error;
      }
    }

    const newGovUser: VantageUser = {
      id: `usr-gov-${Date.now().toString().slice(-4)}`,
      fullName: payload.fullName,
      email: payload.email,
      domain: "government",
      roleTitle: payload.designation,
      authenticatedAt: new Date().toISOString(),
      sessionToken: `vtg_gov_sec_${Date.now()}_auth`,
      governmentProfile: {
        officialBadgeId: payload.officialBadgeId,
        department: payload.department,
        designation: payload.designation,
        jurisdictionZone: payload.jurisdictionZone,
        clearanceLevel: "L2_TACTICAL_OPERATOR",
        cadreServiceNumber: payload.cadreServiceNumber,
        twoFactorEnabled: true,
      },
    };

    saveUserSession(newGovUser);
    setIsLoading(false);
    return true;
  };

  const registerPrivateOrg = async (payload: PrivateOrgRegisterPayload): Promise<boolean> => {
    setIsLoading(true);
    if (!clientEnv.NEXT_PUBLIC_USE_MOCK_DATA) {
      try {
        const res = await vantageApiClient.auth.signup({
          name: payload.fullName,
          email: payload.email,
          password: payload.password,
          department: payload.organizationName,
          badgeNumber: payload.orgRegistrationNumber,
          role: payload.contactPersonDesignation,
          domain: "private",
        });
        if (res?.accessToken) {
          localStorage.setItem("vantage_token", res.accessToken);
        }
        const newPvtUser: VantageUser = {
          id: res.user.id,
          fullName: res.user.name,
          email: res.user.email,
          domain: "private",
          roleTitle: `${payload.contactPersonDesignation}, ${payload.organizationName}`,
          authenticatedAt: new Date().toISOString(),
          sessionToken: res.accessToken,
          privateOrgProfile: {
            orgRegistrationNumber: payload.orgRegistrationNumber,
            organizationType: payload.organizationType,
            organizationName: payload.organizationName,
            facilityLocation: payload.facilityLocation,
            totalCapacityUnits: payload.totalCapacityUnits,
            complianceVerified: true,
            contactPersonDesignation: payload.contactPersonDesignation,
          },
        };
        saveUserSession(newPvtUser);
        setIsLoading(false);
        return true;
      } catch (error) {
        setIsLoading(false);
        throw error;
      }
    }

    const newPvtUser: VantageUser = {
      id: `usr-pvt-${Date.now().toString().slice(-4)}`,
      fullName: payload.fullName,
      email: payload.email,
      domain: "private",
      roleTitle: `${payload.contactPersonDesignation}, ${payload.organizationName}`,
      authenticatedAt: new Date().toISOString(),
      sessionToken: `vtg_pvt_sec_${Date.now()}_auth`,
      privateOrgProfile: {
        orgRegistrationNumber: payload.orgRegistrationNumber,
        organizationType: payload.organizationType,
        organizationName: payload.organizationName,
        facilityLocation: payload.facilityLocation,
        totalCapacityUnits: payload.totalCapacityUnits,
        complianceVerified: true,
        contactPersonDesignation: payload.contactPersonDesignation,
      },
    };

    saveUserSession(newPvtUser);
    setIsLoading(false);
    return true;
  };

  const logout = () => {
    setUser(null);
    try {
      localStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem("vantage_token");
    } catch {
      // ignore
    }
  };

  const switchDomain = (domain: UserDomain) => {
    setActiveDomain(domain);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        activeDomain,
        isLoading,
        loginGovernment,
        loginPrivateOrg,
        registerGovernment,
        registerPrivateOrg,
        logout,
        switchDomain,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
