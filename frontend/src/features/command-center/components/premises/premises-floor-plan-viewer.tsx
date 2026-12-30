"use client";

import { useState, useEffect } from "react";
import { vantageApiClient } from "@/services/api-client";
import {
  Building,
  ChevronRight,
  Cpu,
  Layers,
  Sparkles,
  Video,
  AlertCircle,
  HelpCircle,
  CheckCircle2,
  Eye,
  ShieldAlert,
} from "lucide-react";
import { MOCK_PRIVATE_PREMISES } from "@/mock/mock-revised-data";
import type { BuildingAsset, FloorPlanAsset, MonitoredZone, SitePremises } from "@/contracts/organization-asset.types";
import { FloorPlanStudio } from "./floor-plan-studio";
import { ReportMistakeDialog } from "@/features/command-center/components/dispatch/dialogs/report-mistake-dialog";
import { UnifiedDiagnosticModal } from "../common/unified-diagnostic-modal";
import {
  PlanResponseModal,
  type FinalizedEmergencyPlan,
} from "../dispatch/plan-response-modal";
import { ReviewBeforeSendingModal } from "../dispatch/dialogs/review-before-sending-modal";
import { getDiagnosticDataForZone } from "@/mock/mock-unified-diagnostics";
import type { UnifiedDiagnosticData } from "@/contracts/unified-diagnostic.types";

interface PremisesFloorPlanViewerProps {
  onPlanAiResponse: (zoneName: string, telemetry: string) => void;
  onEmergencyPlanSent?: (incidentId?: string) => void;
  targetZoneId?: string;
  onOpenPoliceIncident?: (incidentId: string) => void;
  onOpenPoliceProof?: (incidentId: string) => void;
  onReportMistake?: (incidentId: string) => void;
}

function normalizeZone(zone: Partial<MonitoredZone> & { id: string; name: string }): MonitoredZone {
  return {
    ...zone,
    capacityMax: zone.capacityMax ?? 0,
    currentDensity: zone.currentDensity ?? 0,
    status: zone.status ?? "nominal",
    cameraIds: Array.isArray(zone.cameraIds) ? zone.cameraIds : [],
    sensorIds: Array.isArray(zone.sensorIds) ? zone.sensorIds : [],
  };
}

function normalizePremises(data: SitePremises[]): SitePremises[] {
  return data.map((site) => ({
    ...site,
    buildings: (site.buildings || []).map((building) => ({
      ...building,
      floors: (building.floors || []).map((floor) => ({
        ...floor,
        zones: (floor.zones || []).map((zone) => normalizeZone(zone)),
      })),
    })),
  }));
}

export function PremisesFloorPlanViewer({
  onPlanAiResponse,
  onEmergencyPlanSent,
  targetZoneId,
  onOpenPoliceIncident,
  onOpenPoliceProof,
  onReportMistake,
}: PremisesFloorPlanViewerProps) {
  const [premisesList, setPremisesList] = useState(MOCK_PRIVATE_PREMISES);
  const premises = premisesList[0] || MOCK_PRIVATE_PREMISES[0];
  const [selectedBuilding, setSelectedBuilding] = useState<BuildingAsset>(premises.buildings[0]);
  const [selectedFloor, setSelectedFloor] = useState<FloorPlanAsset>(
    premises.buildings[0].floors[0]
  );
  const [selectedZone, setSelectedZone] = useState<MonitoredZone | null>(
    premises.buildings[0].floors[0].zones[0] || null
  );
  const [activeCameraPreview, setActiveCameraPreview] = useState<string | null>(null);
  const [isDiagnosticModalOpen, setIsDiagnosticModalOpen] = useState(false);
  const [isPlanResponseModalOpen, setIsPlanResponseModalOpen] = useState(false);
  const [pendingPlanReview, setPendingPlanReview] = useState<FinalizedEmergencyPlan | null>(null);
  const [activeDiagnosticData, setActiveDiagnosticData] = useState<UnifiedDiagnosticData>(() =>
    getDiagnosticDataForZone("zone-sanctum-hall", "Sanctum Waiting Hall", "private")
  );

  const handleOpenDiagnosticModal = (zoneId?: string, zoneName?: string) => {
    const targetId = zoneId || selectedZone?.id || "zone-sanctum-hall";
    const targetName = zoneName || selectedZone?.name || "Sanctum Waiting Hall";
    setActiveDiagnosticData(getDiagnosticDataForZone(targetId, targetName, "private"));
    setIsDiagnosticModalOpen(true);
  };
  const [isStudioOpen, setIsStudioOpen] = useState(false);
  const [isMistakeDialogOpen, setIsMistakeDialogOpen] = useState(false);

  // Focus target zone if specified
  useEffect(() => {
    if (!targetZoneId) return;
    for (const site of premisesList) {
      for (const bldg of site.buildings || []) {
        for (const fl of bldg.floors || []) {
          const match = fl.zones.find((z) => z.id === targetZoneId);
          if (match) {
            setSelectedBuilding(bldg);
            setSelectedFloor(fl);
            setSelectedZone(match);
            if (match.cameraIds?.[0]) {
              setActiveCameraPreview(match.cameraIds[0]);
            }
            return;
          }
        }
      }
    }
  }, [targetZoneId, premisesList]);

  useEffect(() => {
    vantageApiClient.premises.getAll<SitePremises>()
      .then((data) => {
        if (Array.isArray(data) && data.length > 0) {
          const normalized = normalizePremises(data);
          setPremisesList(normalized);
          if (!targetZoneId) {
            const firstSite = normalized[0];
            if (firstSite.buildings?.[0]) {
              setSelectedBuilding(firstSite.buildings[0]);
              if (firstSite.buildings[0].floors?.[0]) {
                setSelectedFloor(firstSite.buildings[0].floors[0]);
                setSelectedZone(firstSite.buildings[0].floors[0].zones?.[0] || null);
              }
            }
          }
        }
      })
      .catch(() => {});
  }, [targetZoneId]);

  return (
    <div
      className="premises-floor-plan-console"
      style={{
        display: "grid",
        gridTemplateColumns: "320px 1fr 320px",
        height: "100%",
        width: "100%",
        overflow: "hidden",
        background: "var(--surface-canvas, #F4F1EA)",
        color: "var(--ink-charcoal, #1C1B1A)",
      }}
    >
      {/* LEFT COLUMN: Premises Hierarchy & Floor Selector */}
      <aside
        style={{
          borderRight: "1px solid rgba(0,0,0,0.08)",
          background: "rgba(255, 255, 255, 0.75)",
          backdropFilter: "blur(12px)",
          padding: "20px",
          display: "flex",
          flexDirection: "column",
          gap: "18px",
          overflowY: "auto",
        }}
      >
        <header>
          <div
            style={{
              fontSize: "11px",
              fontWeight: 700,
              textTransform: "uppercase",
              letterSpacing: "0.06em",
              color: "#1971C2",
              display: "flex",
              alignItems: "center",
              gap: "6px",
            }}
          >
            <Building size={14} />
            <span>Closed Facility Environment</span>
          </div>
          <h2 style={{ fontSize: "17px", fontWeight: 700, margin: "6px 0 2px 0" }}>
            {premises.name}
          </h2>
          <p style={{ fontSize: "12px", color: "var(--ink-muted)", margin: 0 }}>
            {premises.address}
          </p>
        </header>

        {/* Building & Multi-floor Selector */}
        <div>
          <label style={{ fontSize: "11px", fontWeight: 700, textTransform: "uppercase", color: "var(--ink-muted)", display: "block", marginBottom: "8px" }}>
            Select Facility Floor
          </label>
          <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
            {selectedBuilding.floors.map((floor) => {
              const isSelected = selectedFloor.floorId === floor.floorId;
              return (
                <button
                  suppressHydrationWarning
                  key={floor.floorId}
                  type="button"
                  onClick={() => {
                    setSelectedFloor(floor);
                    setSelectedZone(floor.zones[0] || null);
                  }}
                  style={{
                    padding: "10px 14px",
                    borderRadius: "10px",
                    background: isSelected ? "var(--frame-gunmetal, #1E2022)" : "rgba(255,255,255,0.6)",
                    color: isSelected ? "#fff" : "var(--ink-charcoal)",
                    border: isSelected ? "none" : "1px solid rgba(0,0,0,0.08)",
                    cursor: "pointer",
                    textAlign: "left",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    fontWeight: 600,
                    fontSize: "13px",
                    transition: "all 0.15s ease",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <Layers size={15} />
                    <span>{floor.label}</span>
                  </div>
                  <ChevronRight size={14} opacity={isSelected ? 1 : 0.4} />
                </button>
              );
            })}
          </div>
        </div>

        {/* Monitored Zones on Floor */}
        <div>
          <label style={{ fontSize: "11px", fontWeight: 700, textTransform: "uppercase", color: "var(--ink-muted)", display: "block", marginBottom: "8px" }}>
            Active Indoor Zones ({selectedFloor.zones.length})
          </label>
          <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
            {selectedFloor.zones.map((zone) => {
              const isSelected = selectedZone?.id === zone.id;
              const isCritical = zone.status === "critical" || zone.status === "elevated";

              return (
                <div
                  key={zone.id}
                  onClick={() => setSelectedZone(zone)}
                  role="button"
                  tabIndex={0}
                  style={{
                    padding: "10px 12px",
                    borderRadius: "8px",
                    background: isSelected ? "rgba(255,255,255,0.95)" : "rgba(255,255,255,0.4)",
                    border: isSelected ? "1.5px solid #F45B13" : "1px solid rgba(0,0,0,0.06)",
                    cursor: "pointer",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span style={{ fontSize: "12.5px", fontWeight: 700 }}>{zone.name}</span>
                    <span
                      style={{
                        fontSize: "10px",
                        fontWeight: 700,
                        textTransform: "uppercase",
                        padding: "2px 6px",
                        borderRadius: "4px",
                        background: isCritical ? "#FFE3E3" : "#D3F9D8",
                        color: isCritical ? "#C92A2A" : "#2B8A3E",
                      }}
                    >
                      {isCritical ? "Very Crowded 🔴" : "Normal 🟢"}
                    </span>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "6px" }}>
                    <div style={{ fontSize: "11px", color: "var(--ink-muted)" }}>
                      Capacity: <strong>{zone.capacityMax} max</strong>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedZone(zone);
                        handleOpenDiagnosticModal(zone.id, zone.name);
                      }}
                      style={{
                        fontSize: "10.5px",
                        fontWeight: 700,
                        padding: "3px 8px",
                        borderRadius: "4px",
                        backgroundColor: isCritical ? "#F45B13" : "#E2E8F0",
                        color: isCritical ? "#FFFFFF" : "#1E293B",
                        border: "none",
                        cursor: "pointer",
                      }}
                    >
                      Inspect Room →
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </aside>

      {/* CENTER: Interactive SVG / Plan Vector Layout Stage */}
      <section
        style={{
          display: "flex",
          flexDirection: "column",
          height: "100%",
          position: "relative",
          background: "#EBE7DF",
          overflow: "hidden",
        }}
      >
        {/* Floor-plan Header Bar */}
        <div
          style={{
            padding: "14px 20px",
            background: "rgba(255,255,255,0.75)",
            backdropFilter: "blur(12px)",
            borderBottom: "1px solid rgba(0,0,0,0.08)",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <div>
            <h3 style={{ fontSize: "15px", fontWeight: 700, margin: 0 }}>
              {selectedBuilding.name} — {selectedFloor.label}
            </h3>
            <p style={{ fontSize: "12px", color: "var(--ink-muted)", margin: "2px 0 0 0" }}>
              Architectural CAD Blueprint with Live Density Telemetry & CCTV Nodes
            </p>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <span
              style={{
                fontSize: "11px",
                fontWeight: 600,
                background: "#fff",
                border: "1px solid rgba(0,0,0,0.1)",
                padding: "6px 10px",
                borderRadius: "6px",
              }}
            >
              Zoom: 100%
            </span>
            <button
              type="button"
              onClick={() => setIsStudioOpen(true)}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "6px",
                fontSize: "12px",
                fontWeight: 700,
                background: "var(--action-orange, #F45B13)",
                color: "#fff",
                border: "none",
                padding: "7px 14px",
                borderRadius: "8px",
                cursor: "pointer",
                boxShadow: "0 2px 8px rgba(244, 91, 19, 0.25)",
              }}
            >
              <Cpu size={14} />
              <span>AI Floor Plan Studio & Hardware Allocator</span>
            </button>
          </div>
        </div>

        {/* Vector SVG Blueprint Simulation */}
        <div
          style={{
            flex: 1,
            position: "relative",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "20px",
          }}
        >
          <svg
            viewBox="0 0 800 500"
            style={{
              width: "100%",
              maxHeight: "100%",
              background: "#FFFFFF",
              borderRadius: "14px",
              boxShadow: "0 10px 30px rgba(0,0,0,0.08)",
              border: "1.5px solid rgba(0,0,0,0.12)",
            }}
          >
            {/* Grid Pattern */}
            <defs>
              <pattern id="cadGrid" width="40" height="40" patternUnits="userSpaceOnUse">
                <path d="M 40 0 L 0 0 0 40" fill="none" stroke="rgba(0,0,0,0.05)" strokeWidth="1" />
              </pattern>
            </defs>
            <rect width="800" height="500" fill="url(#cadGrid)" />

            {/* Architectural Outer Boundary */}
            <rect x="40" y="40" width="720" height="420" rx="8" fill="none" stroke="#2B2D42" strokeWidth="4" />

            {/* Zone A: Ambulance Arrival Deck */}
            <rect
              x="60"
              y="60"
              width="320"
              height="180"
              rx="6"
              fill={selectedZone?.id === "zone-amb-bay" ? "rgba(43, 138, 62, 0.22)" : "rgba(43, 138, 62, 0.1)"}
              stroke="#2B8A3E"
              strokeWidth={selectedZone?.id === "zone-amb-bay" ? "3" : "1.5"}
              style={{ cursor: "pointer", transition: "all 0.2s" }}
              onClick={() => {
                const z = selectedFloor.zones.find((item) => item.id === "zone-amb-bay");
                if (z) setSelectedZone(z);
              }}
            />
            <text x="80" y="95" fill="#2B8A3E" fontSize="13" fontWeight="700">
              Ambulance Arrival Deck (Zone A)
            </text>
            <text x="80" y="115" fill="#555" fontSize="11">
              Normal • Safe limit: Not added
            </text>

            {/* Zone B: Primary Triage Waiting Lobby */}
            <rect
              x="420"
              y="60"
              width="320"
              height="240"
              rx="6"
              fill={selectedZone?.id === "zone-triage-lobby" ? "rgba(244, 91, 19, 0.25)" : "rgba(244, 91, 19, 0.12)"}
              stroke="#F45B13"
              strokeWidth={selectedZone?.id === "zone-triage-lobby" ? "3" : "1.5"}
              style={{ cursor: "pointer", transition: "all 0.2s" }}
              onClick={() => {
                const z = selectedFloor.zones.find((item) => item.id === "zone-triage-lobby");
                if (z) setSelectedZone(z);
              }}
            />
            <text x="440" y="95" fill="#D9480F" fontSize="13" fontWeight="700">
              Primary Triage Waiting Lobby (Zone B)
            </text>
            <text x="440" y="115" fill="#555" fontSize="11">
              Crowded • Safe limit: 120 persons
            </text>

            {/* Evacuation Route Line */}
            <path
              d="M 220 240 L 220 380 L 580 380 L 580 300"
              fill="none"
              stroke="#F45B13"
              strokeWidth="4"
              strokeDasharray="8 6"
            />
            <text x="240" y="370" fill="#D9480F" fontSize="11" fontWeight="700">
              Suggested exit route — check before use (Needs checking)
            </text>

            {/* Camera Pin 1 */}
            <g
              transform="translate(180, 150)"
              style={{ cursor: "pointer" }}
              onClick={() => setActiveCameraPreview("cam-amb-01")}
            >
              <circle r="16" fill="#1E2022" />
              <circle r="6" fill="#00E676" />
              <text x="22" y="5" fontSize="11" fontWeight="600" fill="#1C1B1A">
                CAM-01 (Ambulance Bay)
              </text>
            </g>

            {/* Camera Pin 2 */}
            <g
              transform="translate(560, 180)"
              style={{ cursor: "pointer" }}
              onClick={() => setActiveCameraPreview("cam-triage-01")}
            >
              <circle r="16" fill="#D9480F" />
              <circle r="6" fill="#FFF" />
              <text x="22" y="5" fontSize="11" fontWeight="600" fill="#1C1B1A">
                CAM-02 (Triage Lobby)
              </text>
            </g>
          </svg>
        </div>
      </section>

      {/* RIGHT COLUMN: Zone Telemetry, CCTV Live Stream, & AI Dispatch Trigger */}
      <aside
        style={{
          borderLeft: "1px solid rgba(0,0,0,0.08)",
          background: "rgba(255, 255, 255, 0.8)",
          backdropFilter: "blur(12px)",
          padding: "20px",
          display: "flex",
          flexDirection: "column",
          gap: "18px",
          overflowY: "auto",
        }}
      >
        <div>
          <h3 style={{ fontSize: "13px", fontWeight: 700, margin: "0 0 10px 0", textTransform: "uppercase" }}>
            Zone Telemetry Analysis
          </h3>
          {selectedZone ? (
            <div
              style={{
                padding: "14px",
                borderRadius: "10px",
                background: "rgba(0,0,0,0.03)",
                border: "1px solid rgba(0,0,0,0.06)",
                display: "flex",
                flexDirection: "column",
                gap: "8px",
                fontSize: "12px",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span>Zone Name:</span>
                <strong>{selectedZone.name}</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span>Crowd status:</span>
                <strong
                  style={{
                    color:
                      selectedZone.status === "evacuating" || selectedZone.currentDensity > 3.5
                        ? "#FF3B30"
                        : selectedZone.status === "elevated" || selectedZone.currentDensity > 2.0
                        ? "#FF9F0A"
                        : "#2B8A3E",
                  }}
                >
                  {selectedZone.status === "evacuating" || selectedZone.currentDensity > 3.5
                    ? "Very crowded"
                    : selectedZone.status === "elevated" || selectedZone.currentDensity > 2.0
                    ? "Crowded"
                    : "Normal"}
                </strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span>Safe limit:</span>
                <span style={{ fontWeight: 600 }}>
                  {selectedZone.capacityMax && selectedZone.capacityMax > 0
                    ? `${selectedZone.capacityMax} persons`
                    : "Safe limit: Not added"}
                </span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span>Exit routes:</span>
                <span style={{ color: "#D9480F", fontWeight: 600 }}>1 route (Needs checking)</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span>Optical Turnstiles:</span>
                <span>
                  {Array.isArray(selectedZone.sensorIds)
                    ? `${selectedZone.sensorIds.length} online`
                    : "0 online (unavailable)"}
                </span>
              </div>

              {/* Police Crowd Safety Direct Action Controls */}
              <div style={{ display: "flex", flexDirection: "column", gap: "6px", marginTop: "8px", paddingTop: "8px", borderTop: "1px dashed rgba(0,0,0,0.1)" }}>
                <button
                  type="button"
                  onClick={() => handleOpenDiagnosticModal(selectedZone.id, selectedZone.name)}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "6px",
                    padding: "8px 12px",
                    borderRadius: "6px",
                    background: "#F45B13",
                    color: "#fff",
                    border: "none",
                    fontWeight: 750,
                    fontSize: "12px",
                    cursor: "pointer",
                    boxShadow: "0 2px 6px rgba(244, 91, 19, 0.3)",
                  }}
                >
                  <Eye size={14} />
                  <span>Inspect Room Situation</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const incId = selectedZone.id === "zone-triage-lobby" ? "INC-2026-0924-A3" : "INC-2026-0924-A1";
                    onOpenPoliceIncident?.(incId);
                  }}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "6px",
                    padding: "7px 10px",
                    borderRadius: "6px",
                    background: "#0F172A",
                    color: "#fff",
                    border: "none",
                    fontWeight: 700,
                    fontSize: "11px",
                    cursor: "pointer",
                  }}
                >
                  <AlertCircle size={13} />
                  <span>Open alert</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const incId = selectedZone.id === "zone-triage-lobby" ? "INC-2026-0924-A3" : "INC-2026-0924-A1";
                    onOpenPoliceProof?.(incId);
                  }}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "6px",
                    padding: "7px 10px",
                    borderRadius: "6px",
                    background: "#fff",
                    color: "#0F172A",
                    border: "1px solid rgba(0,0,0,0.15)",
                    fontWeight: 600,
                    fontSize: "11px",
                    cursor: "pointer",
                  }}
                >
                  <Video size={13} />
                  <span>See camera</span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsMistakeDialogOpen(true)}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "6px",
                    padding: "6px 10px",
                    borderRadius: "6px",
                    background: "transparent",
                    color: "var(--ink-muted)",
                    border: "1px dashed rgba(0,0,0,0.2)",
                    fontWeight: 600,
                    fontSize: "11px",
                    cursor: "pointer",
                  }}
                >
                  <HelpCircle size={13} />
                  <span>Report wrong information</span>
                </button>
              </div>
            </div>
          ) : (
            <p style={{ fontSize: "12px", color: "var(--ink-muted)" }}>Select a zone to inspect telemetry.</p>
          )}
        </div>

        {/* Live Camera Feed Preview */}
        <div>
          <h3 style={{ fontSize: "13px", fontWeight: 700, margin: "0 0 8px 0", textTransform: "uppercase" }}>
            Live CCTV Feed
          </h3>
          <div
            style={{
              height: "170px",
              background: "#1E2022",
              borderRadius: "10px",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              color: "#fff",
              position: "relative",
              overflow: "hidden",
            }}
          >
            <div style={{ position: "absolute", top: "10px", left: "10px", display: "flex", alignItems: "center", gap: "6px" }}>
              <span style={{ width: 8, height: 8, borderRadius: "50%", background: "#FF3B30", display: "inline-block" }} />
              <span style={{ fontSize: "10px", fontWeight: 700, letterSpacing: "0.06em" }}>REC • LIVE</span>
            </div>
            <Video size={28} opacity={0.6} />
            <div style={{ fontSize: "11px", marginTop: "8px", opacity: 0.8 }}>
              {activeCameraPreview ? `Feed: ${activeCameraPreview.toUpperCase()}` : "CAM-02: Triage Concourse"}
            </div>
            <div style={{ fontSize: "10px", opacity: 0.6, marginTop: "2px" }}>
              25 FPS • Optical Flow Active
            </div>
          </div>
        </div>

        {/* Trigger Dynamic AI Response for this Zone */}
        {selectedZone && (
          <button
            suppressHydrationWarning
            type="button"
            onClick={() =>
              onPlanAiResponse(
                `${selectedBuilding.name} — ${selectedZone.name}`,
                `Indoor density exceeds safe facility standard.`
              )
            }
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "8px",
              padding: "14px",
              borderRadius: "10px",
              background: "var(--action-orange, #F45B13)",
              color: "#fff",
              border: "none",
              fontWeight: 700,
              fontSize: "13px",
              cursor: "pointer",
              boxShadow: "0 4px 14px rgba(244, 91, 19, 0.25)",
              marginTop: "auto",
            }}
          >
            <Sparkles size={16} />
            <span>Plan AI Response For Zone</span>
          </button>
        )}
      </aside>

      {/* Report Mistake Dialog */}
      {isMistakeDialogOpen && (
        <ReportMistakeDialog
          incidentId={selectedZone?.id === "zone-triage-lobby" ? "INC-2026-0924-A3" : "INC-2026-0924-A1"}
          placeName={selectedZone ? `${selectedBuilding.name} — ${selectedZone.name}` : "Triage Lobby"}
          onClose={() => setIsMistakeDialogOpen(false)}
        />
      )}

      {/* AI Blueprint Studio & Hardware Allocator Modal */}
      {isStudioOpen && (
        <FloorPlanStudio
          premises={premises}
          building={selectedBuilding}
          initialFloorId={selectedFloor.floorId}
          onClose={() => setIsStudioOpen(false)}
          onSaved={() => {
            // Re-fetch or update premises if needed
          }}
        />
      )}

      {/* UNIFIED SITUATION INSPECTOR (PREMISES CARD MODAL) */}
      {isDiagnosticModalOpen && (
        <UnifiedDiagnosticModal
          data={activeDiagnosticData}
          isOpen={isDiagnosticModalOpen}
          onClose={() => setIsDiagnosticModalOpen(false)}
          onInspectPhysicalSector={(diag) => {
            setIsDiagnosticModalOpen(false);
          }}
          onRunEmergencyActionPlan={() => {
            setIsDiagnosticModalOpen(false);
            setIsPlanResponseModalOpen(true);
          }}
        />
      )}

      {/* BEFORE & AFTER PROPOSED PLAN RESPONSE WORKSPACE */}
      {isPlanResponseModalOpen && (
        <PlanResponseModal
          data={activeDiagnosticData}
          isOpen={isPlanResponseModalOpen}
          onClose={() => setIsPlanResponseModalOpen(false)}
          onDeployPlan={(plan) => {
            setIsPlanResponseModalOpen(false);
            setPendingPlanReview(plan);
          }}
        />
      )}

      {pendingPlanReview && (
        <ReviewBeforeSendingModal
          draft={pendingPlanReview}
          onBack={() => {
            setPendingPlanReview(null);
            setIsPlanResponseModalOpen(true);
          }}
          onClose={() => setPendingPlanReview(null)}
          onOrderSent={() => {
            setPendingPlanReview(null);
            onEmergencyPlanSent?.(activeDiagnosticData.incidentId);
          }}
        />
      )}
    </div>
  );
}
