"use client";

import { useState } from "react";
import {
  Camera,
  Maximize2,
  Minimize2,
  ShieldAlert,
  Video
} from "lucide-react";

export type FacilityRoom = {
  id: string;
  floor: string;
  name: string;
  capacity: number;
  currentOccupancy: number;
  statusText: string;
  statusLevel: "comfortable" | "busy" | "unsafe" | "critical";
  cameraFeedUrl?: string;
  cameraName: string;
  activeAlert?: string;
};

const DEFAULT_ROOMS: FacilityRoom[] = [
  {
    id: "room-triage",
    floor: "Ground Floor",
    name: "Trauma Intake & Emergency Ingress Bay",
    capacity: 80,
    currentOccupancy: 74,
    statusText: "Crowding is becoming unsafe",
    statusLevel: "unsafe",
    cameraName: "CAM-01 (Ambulance Bay South)",
    activeAlert: "3 unauthorized vehicles stalled in emergency lane",
  },
  {
    id: "room-atrium",
    floor: "Ground Floor",
    name: "Main Outpatient Waiting Atrium",
    capacity: 120,
    currentOccupancy: 112,
    statusText: "Very Crowded",
    statusLevel: "critical",
    cameraName: "CAM-02 (Central Atrium Panoramic)",
    activeAlert: "Waiting area at 93% capacity. Spillover into corridor.",
  },
  {
    id: "room-icu",
    floor: "Level 1",
    name: "ICU Access Hallway & Surgical Lift Deck",
    capacity: 35,
    currentOccupancy: 8,
    statusText: "Comfortable",
    statusLevel: "comfortable",
    cameraName: "CAM-03 (ICU Corridor East)",
  },
  {
    id: "room-west-gate",
    floor: "Perimeter",
    name: "West Highway Security Gate & Turnstiles",
    capacity: 150,
    currentOccupancy: 28,
    statusText: "Normal Movement",
    statusLevel: "comfortable",
    cameraName: "CAM-04 (Perimeter Ingress Gate)",
  },
];

interface PrivateFacilityCardMatrixProps {
  onPlanResponse?: (roomName: string, issue: string) => void;
  onOpenOutdoorMap?: () => void;
}

export function PrivateFacilityCardMatrix({
  onPlanResponse,
  onOpenOutdoorMap,
}: PrivateFacilityCardMatrixProps) {
  const [rooms] = useState<FacilityRoom[]>(DEFAULT_ROOMS);
  const [selectedRoomId, setSelectedRoomId] = useState<string | null>(null);
  const [currentSlide, setCurrentSlide] = useState(0);

  const selectedRoom = rooms.find((r) => r.id === selectedRoomId);

  const getStatusBadge = (level: FacilityRoom["statusLevel"], text: string) => {
    switch (level) {
      case "critical":
        return {
          bg: "#FFE3E3",
          border: "#FFA8A8",
          color: "#C92A2A",
          label: text,
        };
      case "unsafe":
        return {
          bg: "#FFF3BF",
          border: "#FFD43B",
          color: "#D9480F",
          label: text,
        };
      case "busy":
        return {
          bg: "#E7F5FF",
          border: "#A5D8FF",
          color: "#1971C2",
          label: text,
        };
      default:
        return {
          bg: "#EBFBEE",
          border: "#B2F2BB",
          color: "#2B8A3E",
          label: text,
        };
    }
  };

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        height: "100%",
        width: "100%",
        backgroundColor: "var(--surface-canvas, #F7F5F0)",
        color: "var(--ink-charcoal, #1C1B1A)",
        overflow: "hidden",
      }}
    >
      {/* Top Facility Control Strip */}
      <div
        style={{
          padding: "14px 24px",
          backgroundColor: "#fff",
          borderBottom: "1px solid rgba(0,0,0,0.07)",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: "12px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <div
            style={{
              padding: "6px 12px",
              borderRadius: "8px",
              backgroundColor: "rgba(244, 91, 19, 0.1)",
              color: "var(--action-orange, #F45B13)",
              fontWeight: 750,
              fontSize: "12px",
              display: "flex",
              alignItems: "center",
              gap: "6px",
            }}
          >
            <Video size={14} />
            <span>Building Video & Room Monitoring</span>
          </div>
          <span style={{ fontSize: "12px", color: "var(--ink-muted)" }}>
            Showing 4 Live Monitored Facility Spaces
          </span>
        </div>

        {onOpenOutdoorMap && (
          <button
            suppressHydrationWarning
            type="button"
            onClick={onOpenOutdoorMap}
            style={{
              padding: "7px 14px",
              borderRadius: "8px",
              backgroundColor: "rgba(0,0,0,0.04)",
              border: "1px solid rgba(0,0,0,0.08)",
              fontSize: "12px",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Switch to Outdoor Campus Map
          </button>
        )}
      </div>

      {/* Main Monitoring Surface */}
      <div
        style={{
          flex: 1,
          padding: "20px 24px",
          overflowY: "auto",
          display: "flex",
          flexDirection: "column",
          gap: "16px",
        }}
      >
        {selectedRoom ? (
          // Expanded Single Room Focus View
          <div
            style={{
              flex: 1,
              backgroundColor: "#fff",
              borderRadius: "14px",
              border: "1.5px solid rgba(0,0,0,0.08)",
              padding: "20px 24px",
              display: "flex",
              flexDirection: "column",
              gap: "16px",
              boxShadow: "0 4px 16px rgba(0,0,0,0.04)",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div>
                <span style={{ fontSize: "11px", fontWeight: 700, color: "var(--ink-muted)", textTransform: "uppercase" }}>
                  {selectedRoom.floor}
                </span>
                <h2 style={{ fontSize: "20px", fontWeight: 800, margin: "2px 0 0 0" }}>
                  {selectedRoom.name}
                </h2>
              </div>
              <button
                suppressHydrationWarning
                type="button"
                onClick={() => setSelectedRoomId(null)}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                  padding: "8px 14px",
                  borderRadius: "8px",
                  backgroundColor: "rgba(0,0,0,0.04)",
                  border: "none",
                  fontSize: "12px",
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                <Minimize2 size={14} />
                <span>Return to 4-Room Grid</span>
              </button>
            </div>

            {/* Video Feed Simulation Viewport */}
            <div
              style={{
                flex: 1,
                minHeight: "280px",
                borderRadius: "10px",
                backgroundColor: "#171A1E",
                position: "relative",
                overflow: "hidden",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <div
                style={{
                  position: "absolute",
                  top: "14px",
                  left: "16px",
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  backgroundColor: "rgba(0,0,0,0.6)",
                  padding: "4px 10px",
                  borderRadius: "6px",
                  color: "#fff",
                  fontSize: "11px",
                  fontWeight: 700,
                }}
              >
                <span style={{ width: 8, height: 8, borderRadius: "50%", backgroundColor: "#22c55e" }} />
                <span>{selectedRoom.cameraName}</span>
                <span>• LIVE 30 FPS</span>
              </div>

              <div style={{ textAlign: "center", color: "#8b949e" }}>
                <Camera size={44} style={{ opacity: 0.6, margin: "0 auto 8px auto" }} />
                <div style={{ fontSize: "14px", fontWeight: 600, color: "#fff" }}>
                  Live Optical Stream Active
                </div>
                <div style={{ fontSize: "12px", marginTop: "4px" }}>
                  Automated crowd counting & emergency exit surveillance
                </div>
              </div>

              {selectedRoom.activeAlert && (
                <div
                  style={{
                    position: "absolute",
                    bottom: "16px",
                    left: "16px",
                    right: "16px",
                    backgroundColor: "rgba(201, 42, 42, 0.9)",
                    backdropFilter: "blur(6px)",
                    color: "#fff",
                    padding: "10px 14px",
                    borderRadius: "8px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <ShieldAlert size={16} />
                    <span style={{ fontSize: "12px", fontWeight: 700 }}>
                      {selectedRoom.activeAlert}
                    </span>
                  </div>
                  {onPlanResponse && (
                    <button
                      suppressHydrationWarning
                      type="button"
                      onClick={() => onPlanResponse(selectedRoom.name, selectedRoom.activeAlert!)}
                      style={{
                        padding: "6px 12px",
                        borderRadius: "6px",
                        backgroundColor: "#fff",
                        color: "#C92A2A",
                        border: "none",
                        fontSize: "11px",
                        fontWeight: 750,
                        cursor: "pointer",
                      }}
                    >
                      Clear Bottleneck
                    </button>
                  )}
                </div>
              )}
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "14px" }}>
              <div style={{ padding: "12px 16px", borderRadius: "8px", backgroundColor: "rgba(0,0,0,0.02)", border: "1px solid rgba(0,0,0,0.06)" }}>
                <span style={{ fontSize: "11px", color: "var(--ink-muted)" }}>Current People Inside</span>
                <div style={{ fontSize: "22px", fontWeight: 800, marginTop: "2px" }}>
                  {selectedRoom.currentOccupancy} / {selectedRoom.capacity}
                </div>
              </div>
              <div style={{ padding: "12px 16px", borderRadius: "8px", backgroundColor: "rgba(0,0,0,0.02)", border: "1px solid rgba(0,0,0,0.06)" }}>
                <span style={{ fontSize: "11px", color: "var(--ink-muted)" }}>Crowd Status</span>
                <div style={{ fontSize: "16px", fontWeight: 750, marginTop: "4px", color: getStatusBadge(selectedRoom.statusLevel, selectedRoom.statusText).color }}>
                  {selectedRoom.statusText}
                </div>
              </div>
              <div style={{ padding: "12px 16px", borderRadius: "8px", backgroundColor: "rgba(0,0,0,0.02)", border: "1px solid rgba(0,0,0,0.06)" }}>
                <span style={{ fontSize: "11px", color: "var(--ink-muted)" }}>Exit Capacity</span>
                <div style={{ fontSize: "16px", fontWeight: 700, marginTop: "4px" }}>
                  2 Clear Fire Exits
                </div>
              </div>
            </div>
          </div>
        ) : (
          // 4-Card Multi-Room Security Matrix
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))",
              gap: "16px",
            }}
          >
            {rooms.map((room) => {
              const badge = getStatusBadge(room.statusLevel, room.statusText);
              return (
                <div
                  key={room.id}
                  style={{
                    backgroundColor: "#fff",
                    borderRadius: "14px",
                    border: `1.5px solid ${room.statusLevel === "critical" ? "#FFA8A8" : room.statusLevel === "unsafe" ? "#FFD43B" : "rgba(0,0,0,0.08)"}`,
                    padding: "16px 18px",
                    display: "flex",
                    flexDirection: "column",
                    gap: "12px",
                    boxShadow: "0 2px 10px rgba(0,0,0,0.03)",
                    transition: "all 0.15s ease",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between" }}>
                    <div>
                      <span style={{ fontSize: "10px", fontWeight: 700, color: "var(--ink-muted)", textTransform: "uppercase" }}>
                        {room.floor}
                      </span>
                      <h3 style={{ fontSize: "14px", fontWeight: 750, margin: "2px 0 0 0", lineHeight: 1.3 }}>
                        {room.name}
                      </h3>
                    </div>
                    <button
                      suppressHydrationWarning
                      type="button"
                      onClick={() => setSelectedRoomId(room.id)}
                      title="Expand to Full Room Feed"
                      style={{
                        padding: "5px",
                        borderRadius: "6px",
                        backgroundColor: "rgba(0,0,0,0.04)",
                        border: "none",
                        cursor: "pointer",
                      }}
                    >
                      <Maximize2 size={13} />
                    </button>
                  </div>

                  {/* Video Viewport Simulation */}
                  <div
                    onClick={() => setSelectedRoomId(room.id)}
                    style={{
                      height: "130px",
                      borderRadius: "8px",
                      backgroundColor: "#1E2022",
                      position: "relative",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      cursor: "pointer",
                      overflow: "hidden",
                    }}
                  >
                    <div
                      style={{
                        position: "absolute",
                        top: "8px",
                        left: "10px",
                        display: "flex",
                        alignItems: "center",
                        gap: "6px",
                        backgroundColor: "rgba(0,0,0,0.65)",
                        padding: "2px 6px",
                        borderRadius: "4px",
                        color: "#fff",
                        fontSize: "9px",
                        fontWeight: 700,
                      }}
                    >
                      <span style={{ width: 6, height: 6, borderRadius: "50%", backgroundColor: "#22c55e" }} />
                      <span>{room.cameraName}</span>
                    </div>

                    <Camera size={26} style={{ color: "#fff", opacity: 0.35 }} />

                    <span
                      style={{
                        position: "absolute",
                        bottom: "8px",
                        right: "10px",
                        fontSize: "10px",
                        color: "rgba(255,255,255,0.7)",
                        fontWeight: 600,
                      }}
                    >
                      Click to Expand
                    </span>
                  </div>

                  {/* Status Banner */}
                  <div
                    style={{
                      padding: "8px 10px",
                      borderRadius: "6px",
                      backgroundColor: badge.bg,
                      border: `1px solid ${badge.border}`,
                      color: badge.color,
                      fontSize: "11.5px",
                      fontWeight: 700,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                    }}
                  >
                    <span>{badge.label}</span>
                    <span>
                      {room.currentOccupancy} / {room.capacity}
                    </span>
                  </div>

                  {room.activeAlert && (
                    <div style={{ fontSize: "11px", color: "#C92A2A", lineHeight: 1.3, fontWeight: 500 }}>
                      ⚠️ {room.activeAlert}
                    </div>
                  )}

                  <div style={{ marginTop: "auto", display: "flex", gap: "8px" }}>
                    <button
                      suppressHydrationWarning
                      type="button"
                      onClick={() => setSelectedRoomId(room.id)}
                      style={{
                        flex: 1,
                        padding: "6px 10px",
                        borderRadius: "6px",
                        backgroundColor: "rgba(0,0,0,0.04)",
                        border: "1px solid rgba(0,0,0,0.06)",
                        fontSize: "11px",
                        fontWeight: 600,
                        cursor: "pointer",
                      }}
                    >
                      Inspect Video
                    </button>
                    {room.activeAlert && onPlanResponse && (
                      <button
                        suppressHydrationWarning
                        type="button"
                        onClick={() => onPlanResponse(room.name, room.activeAlert!)}
                        style={{
                          padding: "6px 10px",
                          borderRadius: "6px",
                          backgroundColor: "var(--action-orange, #F45B13)",
                          color: "#fff",
                          border: "none",
                          fontSize: "11px",
                          fontWeight: 700,
                          cursor: "pointer",
                        }}
                      >
                        Action
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
