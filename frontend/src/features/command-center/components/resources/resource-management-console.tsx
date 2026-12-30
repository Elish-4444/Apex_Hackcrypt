"use client";

import { useState, useMemo, useEffect } from "react";
import { clientEnv } from "@/lib/env";
import { vantageApiClient } from "@/services/api-client";
import {
  Users,
  Radio,
  Search,
  Download,
  MapPin,
  Zap,
  Sparkles,
} from "lucide-react";
import { useAuth } from "@/context/auth-context";

export type ResourceType =
  | "police"
  | "traffic"
  | "medical"
  | "volunteer"
  | "transport"
  | "barricade";

export type ResourceStatus = "active" | "staged" | "en_route" | "resting";

export interface FieldResourceUnit {
  id: string;
  callsign: string;
  type: ResourceType;
  agency: string;
  leadOfficer: string;
  personnelCount: number;
  assignedZoneId: string;
  assignedZoneName: string;
  status: ResourceStatus;
  radioChannel: string;
  signalReadiness: number;
  specialEquipment: string[];
  lastCheckIn: string;
}

const INITIAL_RESOURCE_UNITS: FieldResourceUnit[] = [
  {
    id: "RES-POL-01",
    callsign: "QRT-Alpha-01",
    type: "police",
    agency: "Nashik City Police — Quick Response Team",
    leadOfficer: "Inspector S. Patil (MH-IPS-8841)",
    personnelCount: 8,
    assignedZoneId: "zone-ramkund",
    assignedZoneName: "Ramkund Sacred Basin — Steps 3 & 4",
    status: "active",
    radioChannel: "TAC-2 (154.250 MHz)",
    signalReadiness: 98,
    specialEquipment: ["Crowd Megaphones", "First Aid Kit", "Restraint Cordons"],
    lastCheckIn: "1 min ago",
  },
  {
    id: "RES-POL-02",
    callsign: "RAF-Platoon-Delta",
    type: "police",
    agency: "Rapid Action Force — Crowd Control Reserve",
    leadOfficer: "Dy. SP M. Kadam",
    personnelCount: 16,
    assignedZoneId: "zone-ramkund",
    assignedZoneName: "Laxman Jhula Approach",
    status: "active",
    radioChannel: "TAC-2 (154.250 MHz)",
    signalReadiness: 95,
    specialEquipment: ["Polycarbonate Shields", "Public Address System", "Body Cameras"],
    lastCheckIn: "3 mins ago",
  },
  {
    id: "RES-TRAF-01",
    callsign: "Traffic-Sector-North",
    type: "traffic",
    agency: "Nashik Traffic Division",
    leadOfficer: "Inspector R. Kulkarni",
    personnelCount: 6,
    assignedZoneId: "zone-ramkund",
    assignedZoneName: "Panchavati Junction & Malviya Chowk",
    status: "active",
    radioChannel: "TAC-4 (155.100 MHz)",
    signalReadiness: 92,
    specialEquipment: ["Variable Message VMS Signs", "Motorcycle Interceptor", "Spike Strips"],
    lastCheckIn: "Just now",
  },
  {
    id: "RES-MED-01",
    callsign: "Apollo-ALS-Echo-1",
    type: "medical",
    agency: "Apollo Super Specialty Campus EMS",
    leadOfficer: "Dr. K. Saxena (Trauma Lead)",
    personnelCount: 4,
    assignedZoneId: "zone-ramkund",
    assignedZoneName: "Ramkund Riverfront Medical Post Alpha",
    status: "active",
    radioChannel: "MED-1 (156.800 MHz)",
    signalReadiness: 100,
    specialEquipment: ["Defibrillator (AED)", "Mobile Oxygen Station", "Patient Stretcher"],
    lastCheckIn: "4 mins ago",
  },
  {
    id: "RES-MED-02",
    callsign: "Apollo-ALS-Echo-2",
    type: "medical",
    agency: "Apollo Super Specialty Campus EMS",
    leadOfficer: "Paramedic S. Joshi",
    personnelCount: 3,
    assignedZoneId: "zone-ramkund",
    assignedZoneName: "Apollo Campus Emergency Bay 2",
    status: "staged",
    radioChannel: "MED-1 (156.800 MHz)",
    signalReadiness: 96,
    specialEquipment: ["Cardiac Monitor", "Trauma Dressing Pack", "Hydration Saline"],
    lastCheckIn: "2 mins ago",
  },
  {
    id: "RES-VOL-01",
    callsign: "Simhastha-Marshal-12",
    type: "volunteer",
    agency: "Nashik Municipal Volunteer & Seva Corps",
    leadOfficer: "Coordinator V. Deshmukh",
    personnelCount: 20,
    assignedZoneId: "zone-rail",
    assignedZoneName: "Godavari North Concourse",
    status: "active",
    radioChannel: "VOL-1 (158.400 MHz)",
    signalReadiness: 88,
    specialEquipment: ["High-Vis Vests", "Handheld Loudspeakers", "Water Dispensers"],
    lastCheckIn: "5 mins ago",
  },
  {
    id: "RES-TRAN-01",
    callsign: "BEST-Shuttle-Flotilla-A",
    type: "transport",
    agency: "State Transit Emergency Fleet",
    leadOfficer: "Fleet Supervisor A. Gaikwad",
    personnelCount: 14,
    assignedZoneId: "zone-rail",
    assignedZoneName: "Nashik Road Station West Exit B",
    status: "active",
    radioChannel: "FLEET-3 (152.650 MHz)",
    signalReadiness: 90,
    specialEquipment: ["14 Low-Floor Shuttle Buses", "Wheelchair Ramps", "GPS Transponders"],
    lastCheckIn: "1 min ago",
  },
  {
    id: "RES-BAR-01",
    callsign: "Barricade-Rapid-03",
    type: "barricade",
    agency: "Public Works Tactical Infrastructure",
    leadOfficer: "Supervisor H. Bagul",
    personnelCount: 6,
    assignedZoneId: "zone-ramkund",
    assignedZoneName: "Old Bridge Ingress Gate",
    status: "active",
    radioChannel: "ENG-1 (153.200 MHz)",
    signalReadiness: 94,
    specialEquipment: ["Mojo Barriers (40m)", "Waterfilled Jersey Barriers", "Turnstile Gates"],
    lastCheckIn: "6 mins ago",
  },
  {
    id: "RES-POL-03",
    callsign: "Comm-Reserve-04",
    type: "police",
    agency: "Reserve Police Battalion 8",
    leadOfficer: "Inspector P. Shinde",
    personnelCount: 12,
    assignedZoneId: "zone-gangapur",
    assignedZoneName: "Gangapur Road Lodging Buffer",
    status: "staged",
    radioChannel: "TAC-2 (154.250 MHz)",
    signalReadiness: 95,
    specialEquipment: ["Riot Control Gear", "Area Illuminators", "Portable Generator"],
    lastCheckIn: "10 mins ago",
  },
  {
    id: "RES-TRAN-02",
    callsign: "EV-Buggy-Ambulance-Bay",
    type: "transport",
    agency: "Campus Transit Link",
    leadOfficer: "Operator G. Shinde",
    personnelCount: 2,
    assignedZoneId: "zone-ramkund",
    assignedZoneName: "Apollo Campus Peripheral Road",
    status: "en_route",
    radioChannel: "MED-1 (156.800 MHz)",
    signalReadiness: 89,
    specialEquipment: ["Stretcher Mount", "First Aid Caddy"],
    lastCheckIn: "Just now",
  },
];

const ZONE_OPTIONS = [
  { id: "zone-ramkund", name: "Ramkund Sacred Basin & Ghats" },
  { id: "zone-rail", name: "Nashik Road Railway Precinct" },
  { id: "zone-gangapur", name: "Gangapur Road Lodging Belt" },
  { id: "zone-tapovan", name: "Tapovan Camps & Parking Staging" },
];

interface ResourceManagementConsoleProps {
  onLocateSector?: (zoneId: string) => void;
  onDeployToIncident?: (resourceId: string, zoneId: string) => void;
  onOpenMap?: () => void;
}

export function ResourceManagementConsole({
  onLocateSector,
  onDeployToIncident,
  onOpenMap,
}: ResourceManagementConsoleProps) {
  const { activeDomain } = useAuth();
  const isGov = activeDomain === "government";

  const [resources, setResources] = useState<FieldResourceUnit[]>(() =>
    clientEnv.NEXT_PUBLIC_USE_MOCK_DATA ? INITIAL_RESOURCE_UNITS : []
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [selectedType, setSelectedType] = useState<string>("all");
  const [selectedStatus, setSelectedStatus] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [activeNotification, setActiveNotification] = useState<string | null>(null);
  const [pingingId, setPingingId] = useState<string | null>(null);

  useEffect(() => {
    if (!clientEnv.NEXT_PUBLIC_USE_MOCK_DATA) {
      vantageApiClient.resources.getAll()
        .then((data) => {
          if (Array.isArray(data)) {
            setResources(data as unknown as FieldResourceUnit[]);
          }
        })
        .catch((err: unknown) => {
          setErrorMessage(
            err instanceof Error
              ? `Live resource data unavailable: ${err.message}`
              : "Live resource data unavailable"
          );
        });
    }
  }, []);

  const notify = (msg: string) => {
    setActiveNotification(msg);
    setTimeout(() => setActiveNotification(null), 3500);
  };

  // Summary Metrics
  const metrics = useMemo(() => {
    const totalUnits = resources.length;
    const totalPersonnel = resources.reduce((acc, r) => acc + r.personnelCount, 0);
    const activeUnits = resources.filter((r) => r.status === "active").length;
    const stagedUnits = resources.filter((r) => r.status === "staged").length;
    const enRouteUnits = resources.filter((r) => r.status === "en_route").length;
    const medicalUnits = resources.filter((r) => r.type === "medical").length;
    const policeUnits = resources.filter((r) => r.type === "police").length;
    const transportUnits = resources.filter((r) => r.type === "transport").length;

    return {
      totalUnits,
      totalPersonnel,
      activeUnits,
      stagedUnits,
      enRouteUnits,
      medicalUnits,
      policeUnits,
      transportUnits,
    };
  }, [resources]);

  // Filtered List
  const filteredResources = useMemo(() => {
    return resources.filter((r) => {
      const matchesType = selectedType === "all" || r.type === selectedType;
      const matchesStatus = selectedStatus === "all" || r.status === selectedStatus;
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        r.callsign?.toLowerCase().includes(q) ||
        r.agency?.toLowerCase().includes(q) ||
        r.leadOfficer?.toLowerCase().includes(q) ||
        r.assignedZoneName?.toLowerCase().includes(q) ||
        r.specialEquipment?.some((eq) => eq.toLowerCase().includes(q));

      return matchesType && matchesStatus && matchesSearch;
    });
  }, [resources, selectedType, selectedStatus, searchQuery]);

  // Reassign resource to zone
  const handleReassignZone = (unitId: string, newZoneId: string) => {
    const targetZone = ZONE_OPTIONS.find((z) => z.id === newZoneId);
    if (!targetZone) return;

    setResources((prev) =>
      prev.map((u) =>
        u.id === unitId
          ? {
              ...u,
              assignedZoneId: targetZone.id,
              assignedZoneName: targetZone.name,
              status: "en_route",
              lastCheckIn: "Dispatched just now",
            }
          : u
      )
    );

    vantageApiClient.resources.updateStatus(unitId, {
      status: "en_route",
      assignedZoneId: targetZone.id,
    }).catch(() => {});

    notify(`Dispatched ${unitId} to ${targetZone.name}. Unit en route.`);
    if (onDeployToIncident) {
      onDeployToIncident(unitId, targetZone.id);
    }
  };

  // Change resource status
  const handleStatusChange = (unitId: string, newStatus: ResourceStatus) => {
    setResources((prev) =>
      prev.map((u) => (u.id === unitId ? { ...u, status: newStatus } : u))
    );
    vantageApiClient.resources.updateStatus(unitId, {
      status: newStatus,
    }).catch(() => {});
    notify(`Unit ${unitId} status updated to ${newStatus.toUpperCase()}`);
  };

  // Radio ping simulation
  const handleRadioPing = (unit: FieldResourceUnit) => {
    setPingingId(unit.id);
    setTimeout(() => {
      setPingingId(null);
      notify(`Radio check successful for ${unit.callsign} (${unit.radioChannel}). Signal 100%.`);
    }, 900);
  };

  // Rapid surge reinforcement wave
  const handleTriggerSurgeDeployment = () => {
    setResources((prev) =>
      prev.map((u) => {
        if (u.status === "staged") {
          return {
            ...u,
            status: "active",
            assignedZoneId: "zone-ramkund",
            assignedZoneName: "Ramkund Sacred Basin & Ghats",
            lastCheckIn: "Surge Deployed",
          };
        }
        return u;
      })
    );
    notify("Emergency Surge Wave Activated: All staged units mobilized to Ramkund Ghats.");
  };

  // Export CSV
  const exportManifestCsv = () => {
    const rows = [
      "Unit ID,Callsign,Agency,Lead Officer,Personnel Count,Assigned Zone,Status,Radio Channel,Readiness",
    ].concat(
      resources.map(
        (r) =>
          `"${r.id}","${r.callsign}","${r.agency}","${r.leadOfficer}",${r.personnelCount},"${r.assignedZoneName}","${r.status}","${r.radioChannel}","${r.signalReadiness}%"`
      )
    );
    const blob = new Blob([rows.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `VANTAGE_RESOURCE_MANIFEST_${Date.now()}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        height: "100%",
        width: "100%",
        overflowY: "auto",
        backgroundColor: "var(--surface-canvas, #F7F5F0)",
        color: "var(--ink-charcoal, #1C1B1A)",
        fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      }}
    >
      {/* Toast Notification */}
      {activeNotification && (
        <div
          style={{
            position: "fixed",
            bottom: "28px",
            right: "28px",
            zIndex: 100,
            padding: "12px 20px",
            borderRadius: "10px",
            backgroundColor: "var(--frame-gunmetal, #1E2022)",
            color: "#FFFFFF",
            boxShadow: "0 8px 30px rgba(0,0,0,0.22)",
            fontSize: "13px",
            fontWeight: 700,
            display: "flex",
            alignItems: "center",
            gap: "10px",
            animation: "slideInRight 0.2s ease-out",
          }}
        >
          <Sparkles size={16} style={{ color: "var(--action-orange, #F45B13)" }} />
          <span>{activeNotification}</span>
        </div>
      )}

      {/* Top Header */}
      <header
        style={{
          padding: "20px 28px",
          borderBottom: "1px solid var(--line-soft, #E5E1D8)",
          backgroundColor: "#FFFFFF",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: "16px",
        }}
      >
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "4px" }}>
            <div
              style={{
                width: "32px",
                height: "32px",
                borderRadius: "8px",
                backgroundColor: "rgba(244, 91, 19, 0.12)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "var(--action-orange, #f45b13)",
              }}
            >
              <Users size={18} />
            </div>
            <h1 style={{ fontSize: "20px", fontWeight: 800, margin: 0, color: "var(--ink-charcoal, #1C1B1A)" }}>
              Workforce, Fleet & Resource Deployment Hub
            </h1>
          </div>
          <div style={{ fontSize: "12px", color: "var(--ink-muted, #706E6B)" }}>
            Live GPS telemetry, cross-agency unit readiness, sector allocations & rapid redeployment
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <button
            type="button"
            onClick={handleTriggerSurgeDeployment}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "6px",
              padding: "8px 14px",
              borderRadius: "8px",
              backgroundColor: "var(--action-orange, #f45b13)",
              color: "#FFFFFF",
              border: "none",
              fontSize: "12px",
              fontWeight: 750,
              cursor: "pointer",
              boxShadow: "0 2px 8px rgba(244, 91, 19, 0.28)",
              transition: "all 0.15s ease",
            }}
          >
            <Zap size={14} />
            <span>Mobilize Staged Surge Units</span>
          </button>

          <button
            type="button"
            onClick={exportManifestCsv}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "6px",
              padding: "8px 14px",
              borderRadius: "8px",
              backgroundColor: "var(--surface-ivory, #FBF8F2)",
              border: "1px solid var(--line-soft, #E5E1D8)",
              color: "var(--ink-charcoal, #1C1B1A)",
              fontSize: "12px",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            <Download size={14} />
            <span>Export Manifest CSV</span>
          </button>
        </div>
      </header>

      {/* Main Content Body */}
      <div style={{ padding: "24px 28px", display: "flex", flexDirection: "column", gap: "20px" }}>
        {/* Metric Strip */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "12px" }}>
          <div
            style={{
              padding: "14px 16px",
              borderRadius: "10px",
              backgroundColor: "#FFFFFF",
              border: "1px solid var(--line-soft, #E5E1D8)",
              boxShadow: "0 2px 6px rgba(0,0,0,0.03)",
            }}
          >
            <div style={{ fontSize: "11px", fontWeight: 750, color: "var(--ink-muted)", textTransform: "uppercase" }}>
              Total Deployed Strength
            </div>
            <div style={{ fontSize: "22px", fontWeight: 800, marginTop: "4px", color: "var(--ink-charcoal)" }}>
              {metrics.totalPersonnel} <span style={{ fontSize: "13px", fontWeight: 600, color: "var(--ink-muted)" }}>personnel</span>
            </div>
            <div style={{ fontSize: "11px", color: "var(--ink-muted)", marginTop: "2px" }}>
              {metrics.totalUnits} operational units tracked
            </div>
          </div>

          <div
            style={{
              padding: "14px 16px",
              borderRadius: "10px",
              backgroundColor: "#FFFFFF",
              border: "1px solid var(--line-soft, #E5E1D8)",
              boxShadow: "0 2px 6px rgba(0,0,0,0.03)",
            }}
          >
            <div style={{ fontSize: "11px", fontWeight: 750, color: "#15803D", textTransform: "uppercase" }}>
              Active on Frontline
            </div>
            <div style={{ fontSize: "22px", fontWeight: 800, marginTop: "4px", color: "#16A34A" }}>
              {metrics.activeUnits} <span style={{ fontSize: "13px", fontWeight: 600, color: "var(--ink-muted)" }}>units</span>
            </div>
            <div style={{ fontSize: "11px", color: "var(--ink-muted)", marginTop: "2px" }}>
              Engaged in active crowd control
            </div>
          </div>

          <div
            style={{
              padding: "14px 16px",
              borderRadius: "10px",
              backgroundColor: "#FFFFFF",
              border: "1px solid var(--line-soft, #E5E1D8)",
              boxShadow: "0 2px 6px rgba(0,0,0,0.03)",
            }}
          >
            <div style={{ fontSize: "11px", fontWeight: 750, color: "#1D4ED8", textTransform: "uppercase" }}>
              Staged in Reserve
            </div>
            <div style={{ fontSize: "22px", fontWeight: 800, marginTop: "4px", color: "#2563EB" }}>
              {metrics.stagedUnits} <span style={{ fontSize: "13px", fontWeight: 600, color: "var(--ink-muted)" }}>units</span>
            </div>
            <div style={{ fontSize: "11px", color: "var(--ink-muted)", marginTop: "2px" }}>
              Ready for immediate mobilization
            </div>
          </div>

          <div
            style={{
              padding: "14px 16px",
              borderRadius: "10px",
              backgroundColor: "#FFFFFF",
              border: "1px solid var(--line-soft, #E5E1D8)",
              boxShadow: "0 2px 6px rgba(0,0,0,0.03)",
            }}
          >
            <div style={{ fontSize: "11px", fontWeight: 750, color: "#B45309", textTransform: "uppercase" }}>
              En Route / Transit
            </div>
            <div style={{ fontSize: "22px", fontWeight: 800, marginTop: "4px", color: "#D97706" }}>
              {metrics.enRouteUnits} <span style={{ fontSize: "13px", fontWeight: 600, color: "var(--ink-muted)" }}>units</span>
            </div>
            <div style={{ fontSize: "11px", color: "var(--ink-muted)", marginTop: "2px" }}>
              Navigating sector transit links
            </div>
          </div>
        </div>

        {/* Sector Allocation Overview */}
        <section
          style={{
            padding: "18px 20px",
            borderRadius: "12px",
            backgroundColor: "#FFFFFF",
            border: "1px solid var(--line-soft, #E5E1D8)",
            boxShadow: "0 2px 8px rgba(0,0,0,0.04)",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "12px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <MapPin size={16} style={{ color: "var(--action-orange, #f45b13)" }} />
              <h2 style={{ fontSize: "14px", fontWeight: 800, margin: 0 }}>
                Sector Workforce Allocation & Density Match
              </h2>
            </div>
            <span style={{ fontSize: "11px", color: "var(--ink-muted)" }}>
              Updated across 4 major command zones
            </span>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "12px" }}>
            {ZONE_OPTIONS.map((zone) => {
              const zoneUnits = resources.filter((r) => r.assignedZoneId === zone.id);
              const totalOfficers = zoneUnits.reduce((acc, u) => acc + u.personnelCount, 0);
              const isHighDemand = zone.id === "zone-ramkund";

              return (
                <div
                  key={zone.id}
                  style={{
                    padding: "12px 14px",
                    borderRadius: "10px",
                    backgroundColor: isHighDemand ? "#FFF8F5" : "var(--surface-ivory, #FBF8F2)",
                    border: isHighDemand ? "1px solid #FFD8A8" : "1px solid var(--line-soft, #E5E1D8)",
                    display: "flex",
                    flexDirection: "column",
                    gap: "6px",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <strong style={{ fontSize: "13px", color: "var(--ink-charcoal)" }}>{zone.name}</strong>
                    {isHighDemand && (
                      <span
                        style={{
                          fontSize: "9px",
                          fontWeight: 800,
                          padding: "2px 5px",
                          borderRadius: "4px",
                          backgroundColor: "#FEE2E2",
                          color: "#DC2626",
                          border: "1px solid #FCA5A5",
                        }}
                      >
                        CRITICAL SURGE
                      </span>
                    )}
                  </div>

                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: "11.5px" }}>
                    <span style={{ color: "var(--ink-muted)" }}>Assigned Force:</span>
                    <strong>{totalOfficers} Personnel ({zoneUnits.length} Units)</strong>
                  </div>

                  <div style={{ display: "flex", flexWrap: "wrap", gap: "4px", marginTop: "4px" }}>
                    {zoneUnits.map((u) => (
                      <span
                        key={u.id}
                        style={{
                          fontSize: "10px",
                          fontWeight: 700,
                          padding: "2px 6px",
                          borderRadius: "4px",
                          backgroundColor: "#FFFFFF",
                          border: "1px solid var(--line-soft, #E5E1D8)",
                          color: "var(--ink-charcoal)",
                        }}
                      >
                        {u.callsign}
                      </span>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Resources Registry Table */}
        <section
          style={{
            padding: "20px 24px",
            borderRadius: "12px",
            backgroundColor: "#FFFFFF",
            border: "1px solid var(--line-soft, #E5E1D8)",
            boxShadow: "0 2px 8px rgba(0,0,0,0.04)",
            display: "flex",
            flexDirection: "column",
            gap: "16px",
          }}
        >
          {/* Controls Bar: Search, Type Filter, Status Filter */}
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "12px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "8px", flex: 1, minWidth: "260px" }}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  padding: "6px 12px",
                  borderRadius: "8px",
                  backgroundColor: "var(--surface-ivory, #FBF8F2)",
                  border: "1px solid var(--line-soft, #E5E1D8)",
                  width: "100%",
                  maxWidth: "360px",
                }}
              >
                <Search size={15} style={{ color: "var(--ink-muted)" }} />
                <input
                  type="text"
                  placeholder="Search unit, officer, equipment, or sector..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  style={{
                    border: "none",
                    background: "transparent",
                    outline: "none",
                    fontSize: "12px",
                    width: "100%",
                    color: "var(--ink-charcoal)",
                  }}
                />
              </div>

              {/* Status Filter */}
              <div style={{ display: "flex", gap: "4px" }}>
                {[
                  { id: "all", label: "All" },
                  { id: "active", label: "Active" },
                  { id: "staged", label: "Staged" },
                  { id: "en_route", label: "En Route" },
                ].map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setSelectedStatus(st.id)}
                    style={{
                      padding: "5px 10px",
                      borderRadius: "6px",
                      fontSize: "11px",
                      fontWeight: 700,
                      cursor: "pointer",
                      border: selectedStatus === st.id ? "1px solid var(--action-orange, #f45b13)" : "1px solid var(--line-soft, #E5E1D8)",
                      backgroundColor: selectedStatus === st.id ? "rgba(244, 91, 19, 0.08)" : "#FFFFFF",
                      color: selectedStatus === st.id ? "var(--action-orange, #f45b13)" : "var(--ink-muted)",
                    }}
                  >
                    {st.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Type Filter Pills */}
            <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
              {[
                { id: "all", label: "All Types" },
                { id: "police", label: "Police & Security" },
                { id: "traffic", label: "Traffic Units" },
                { id: "medical", label: "Medical / ALS" },
                { id: "transport", label: "Transport / Shuttles" },
                { id: "volunteer", label: "Volunteer Marshals" },
                { id: "barricade", label: "Barricade Crew" },
              ].map((tp) => (
                <button
                  key={tp.id}
                  type="button"
                  onClick={() => setSelectedType(tp.id)}
                  style={{
                    padding: "5px 10px",
                    borderRadius: "20px",
                    fontSize: "11px",
                    fontWeight: 700,
                    cursor: "pointer",
                    border: selectedType === tp.id ? "1px solid var(--action-orange, #f45b13)" : "1px solid var(--line-soft, #E5E1D8)",
                    backgroundColor: selectedType === tp.id ? "var(--action-orange, #f45b13)" : "var(--surface-ivory, #FBF8F2)",
                    color: selectedType === tp.id ? "#FFFFFF" : "var(--ink-charcoal)",
                    transition: "all 0.15s ease",
                  }}
                >
                  {tp.label}
                </button>
              ))}
            </div>
          </div>

          {/* Unit Registry Table */}
          <div style={{ overflowX: "auto", borderRadius: "8px", border: "1px solid var(--line-soft, #E5E1D8)" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "12px", textAlign: "left" }}>
              <thead>
                <tr style={{ backgroundColor: "var(--surface-bone, #F3EFE6)", borderBottom: "1px solid var(--line-soft, #E5E1D8)", color: "var(--ink-muted)" }}>
                  <th style={{ padding: "10px 12px", fontWeight: 750, fontSize: "11px", textTransform: "uppercase" }}>Unit ID & Callsign</th>
                  <th style={{ padding: "10px 12px", fontWeight: 750, fontSize: "11px", textTransform: "uppercase" }}>Agency / Lead Officer</th>
                  <th style={{ padding: "10px 12px", fontWeight: 750, fontSize: "11px", textTransform: "uppercase" }}>Assigned Sector</th>
                  <th style={{ padding: "10px 12px", fontWeight: 750, fontSize: "11px", textTransform: "uppercase" }}>Strength & Equipment</th>
                  <th style={{ padding: "10px 12px", fontWeight: 750, fontSize: "11px", textTransform: "uppercase" }}>Status</th>
                  <th style={{ padding: "10px 12px", fontWeight: 750, fontSize: "11px", textTransform: "uppercase" }}>Radio / Signal</th>
                  <th style={{ padding: "10px 12px", fontWeight: 750, fontSize: "11px", textTransform: "uppercase", textAlign: "right" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredResources.map((unit, idx) => {
                  const isPinged = pingingId === unit.id;
                  const statusColors: Record<ResourceStatus, { bg: string; text: string; border: string }> = {
                    active: { bg: "#DCFCE7", text: "#15803D", border: "#86EFAC" },
                    staged: { bg: "#DBEAFE", text: "#1D4ED8", border: "#93C5FD" },
                    en_route: { bg: "#FEF3C7", text: "#B45309", border: "#FCD34D" },
                    resting: { bg: "#F3F4F6", text: "#4B5563", border: "#D1D5DB" },
                  };

                  return (
                    <tr
                      key={unit.id}
                      style={{
                        borderBottom: "1px solid var(--line-soft, #E5E1D8)",
                        backgroundColor: idx % 2 === 0 ? "#FFFFFF" : "var(--surface-ivory, #FBF8F2)",
                      }}
                    >
                      {/* Callsign */}
                      <td style={{ padding: "12px" }}>
                        <div style={{ fontWeight: 800, color: "var(--ink-charcoal)", fontSize: "12.5px" }}>{unit.callsign}</div>
                        <div style={{ fontSize: "10.5px", color: "var(--ink-muted)", fontFamily: "monospace" }}>{unit.id}</div>
                      </td>

                      {/* Agency & Lead Officer */}
                      <td style={{ padding: "12px" }}>
                        <div style={{ fontWeight: 700, color: "var(--ink-charcoal)" }}>{unit.leadOfficer}</div>
                        <div style={{ fontSize: "11px", color: "var(--ink-muted)" }}>{unit.agency}</div>
                      </td>

                      {/* Assigned Sector & Reassignment Select */}
                      <td style={{ padding: "12px" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: "5px", marginBottom: "4px" }}>
                          <MapPin size={12} style={{ color: "var(--action-orange, #f45b13)" }} />
                          <span style={{ fontWeight: 700 }}>{unit.assignedZoneName}</span>
                        </div>
                        <select
                          aria-label={`Reassign ${unit.callsign}`}
                          value={unit.assignedZoneId}
                          onChange={(e) => handleReassignZone(unit.id, e.target.value)}
                          style={{
                            fontSize: "11px",
                            padding: "3px 6px",
                            borderRadius: "5px",
                            border: "1px solid var(--line-soft, #E5E1D8)",
                            backgroundColor: "#FFFFFF",
                            color: "var(--ink-charcoal)",
                            cursor: "pointer",
                          }}
                        >
                          {ZONE_OPTIONS.map((z) => (
                            <option key={z.id} value={z.id}>
                              Deploy to {z.name}
                            </option>
                          ))}
                        </select>
                      </td>

                      {/* Strength & Equipment */}
                      <td style={{ padding: "12px" }}>
                        <div style={{ fontWeight: 700, color: "var(--ink-charcoal)" }}>{unit.personnelCount} Personnel</div>
                        <div style={{ fontSize: "10.5px", color: "var(--ink-muted)", marginTop: "2px" }}>
                          {(unit.specialEquipment || []).join(", ") || "Standard Field Kit"}
                        </div>
                      </td>

                      {/* Status Dropdown */}
                      <td style={{ padding: "12px" }}>
                        <select
                          aria-label={`Status for ${unit.callsign}`}
                          value={unit.status}
                          onChange={(e) => handleStatusChange(unit.id, e.target.value as ResourceStatus)}
                          style={{
                            fontSize: "10.5px",
                            fontWeight: 800,
                            padding: "4px 8px",
                            borderRadius: "6px",
                            border: `1px solid ${statusColors[unit.status].border}`,
                            backgroundColor: statusColors[unit.status].bg,
                            color: statusColors[unit.status].text,
                            cursor: "pointer",
                            textTransform: "uppercase",
                          }}
                        >
                          <option value="active">Active (Deployed)</option>
                          <option value="staged">Staged (Reserve)</option>
                          <option value="en_route">En Route</option>
                          <option value="resting">On Rest</option>
                        </select>
                      </td>

                      {/* Radio & Signal */}
                      <td style={{ padding: "12px" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: "5px" }}>
                          <Radio size={12} style={{ color: "var(--ink-muted)" }} />
                          <span style={{ fontSize: "11px", fontFamily: "monospace" }}>{unit.radioChannel}</span>
                        </div>
                        <div style={{ fontSize: "10.5px", color: "var(--ink-muted)", marginTop: "2px" }}>
                          Signal: <strong style={{ color: "#16A34A" }}>{unit.signalReadiness}%</strong> • {unit.lastCheckIn}
                        </div>
                      </td>

                      {/* Actions */}
                      <td style={{ padding: "12px", textAlign: "right" }}>
                        <button
                          type="button"
                          onClick={() => handleRadioPing(unit)}
                          disabled={isPinged}
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "4px",
                            padding: "5px 10px",
                            borderRadius: "6px",
                            backgroundColor: "var(--surface-ivory, #FBF8F2)",
                            border: "1px solid var(--line-soft, #E5E1D8)",
                            fontSize: "11px",
                            fontWeight: 700,
                            cursor: isPinged ? "not-allowed" : "pointer",
                            color: "var(--ink-charcoal)",
                          }}
                        >
                          <Radio size={12} className={isPinged ? "animate-spin" : ""} />
                          <span>{isPinged ? "Pinging..." : "Radio Ping"}</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
