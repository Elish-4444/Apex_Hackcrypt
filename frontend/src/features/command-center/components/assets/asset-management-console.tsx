"use client";

import { useState, useEffect } from "react";
import {
  Building2,
  CheckCircle2,
  HardDrive,
  Layers,
  Plus,
  Radio,
  Video,
  Wifi,
  WifiOff,
} from "lucide-react";
import { MOCK_PRIVATE_PREMISES } from "@/mock/mock-revised-data";
import { vantageApiClient } from "@/services/api-client";
import type { CameraDevice, SensorDevice } from "@/contracts/organization-asset.types";

export const MOCK_HARDWARE_INVENTORY: { cameras: CameraDevice[]; sensors: SensorDevice[] } = {
  cameras: [
    {
      id: "cam-amb-01",
      label: "Ambulance Deck North PTZ",
      streamUrl: "rtsp://live.nashik-command.internal/stream/cam-amb-01",
      siteId: "site-apollo-nashik",
      buildingId: "bldg-emergency-trauma",
      floorId: "floor-ground-trauma",
      zoneId: "zone-amb-bay",
      status: "online",
      fps: 30,
      crowdCountEstimate: 28,
      anomalyDetected: false,
    },
    {
      id: "cam-amb-02",
      label: "Ambulance Deck Ingress Optical",
      streamUrl: "rtsp://live.nashik-command.internal/stream/cam-amb-02",
      siteId: "site-apollo-nashik",
      buildingId: "bldg-emergency-trauma",
      floorId: "floor-ground-trauma",
      zoneId: "zone-amb-bay",
      status: "online",
      fps: 28,
      crowdCountEstimate: 14,
      anomalyDetected: false,
    },
    {
      id: "cam-triage-01",
      label: "Triage Waiting Room Panoramic 360",
      streamUrl: "rtsp://live.nashik-command.internal/stream/cam-triage-01",
      siteId: "site-apollo-nashik",
      buildingId: "bldg-emergency-trauma",
      floorId: "floor-ground-trauma",
      zoneId: "zone-triage-lobby",
      status: "online",
      fps: 25,
      crowdCountEstimate: 74,
      anomalyDetected: true,
    },
    {
      id: "cam-icu-01",
      label: "ICU Access Hallway Surveillance",
      streamUrl: "rtsp://live.nashik-command.internal/stream/cam-icu-01",
      siteId: "site-apollo-nashik",
      buildingId: "bldg-emergency-trauma",
      floorId: "floor-level-1-icu",
      zoneId: "zone-icu-corridor",
      status: "online",
      fps: 30,
      crowdCountEstimate: 6,
      anomalyDetected: false,
    },
    {
      id: "cam-perim-04",
      label: "West Perimeter Highway Gate",
      streamUrl: "rtsp://live.nashik-command.internal/stream/cam-perim-04",
      siteId: "site-apollo-nashik",
      zoneId: "zone-amb-bay",
      status: "offline",
      fps: 0,
      crowdCountEstimate: 0,
      anomalyDetected: false,
    },
  ],
  sensors: [
    {
      id: "sens-turnstile-01",
      label: "Bi-directional Optical Turnstiles A1-A4",
      type: "optical_turnstile",
      siteId: "site-apollo-nashik",
      zoneId: "zone-amb-bay",
      status: "online",
      lastReading: "42 entries / min",
      lastPingAt: "10s ago",
    },
    {
      id: "sens-ir-triage",
      label: "Overhead IR People Counter Deck",
      type: "ir_beam",
      siteId: "site-apollo-nashik",
      zoneId: "zone-triage-lobby",
      status: "online",
      lastReading: "112 detected",
      lastPingAt: "4s ago",
    },
  ],
};

export function AssetManagementConsole() {
  const [activeTab, setActiveTab] = useState<"cameras" | "sensors" | "cad">("cameras");
  const [cameraList, setCameraList] = useState<CameraDevice[]>(MOCK_HARDWARE_INVENTORY.cameras);
  const [sensorList, setSensorList] = useState<SensorDevice[]>(MOCK_HARDWARE_INVENTORY.sensors);
  const [isRegisterOpen, setIsRegisterOpen] = useState(false);
  const [newCamLabel, setNewCamLabel] = useState("");
  const [newCamStream, setNewCamStream] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    vantageApiClient.premises.getAll()
      .then((sites) => {
        if (!active || !Array.isArray(sites) || sites.length === 0) return;
        const liveCams: CameraDevice[] = [];
        const liveSensors: SensorDevice[] = [];
        for (const site of sites) {
          for (const bldg of site.buildings || []) {
            for (const floor of bldg.floors || []) {
              for (const pin of floor.devicePins || []) {
                if (pin.deviceType === "camera") {
                  liveCams.push({
                    id: pin.id,
                    label: pin.label || "CCTV Camera",
                    streamUrl: pin.streamUrl || `rtsp://live.nashik/${pin.id}`,
                    siteId: site.id,
                    buildingId: bldg.id || bldg.code,
                    floorId: floor.floorId,
                    zoneId: pin.roomId,
                    status: (pin.status || "online") as "online" | "offline",
                    fps: 30,
                    crowdCountEstimate: 20,
                    anomalyDetected: false,
                  });
                } else if (pin.deviceType === "sensor") {
                  liveSensors.push({
                    id: pin.id,
                    label: pin.label || "Optical Sensor",
                    type: (pin.subType || "optical_turnstile") as "optical_turnstile" | "ir_beam",
                    siteId: site.id,
                    zoneId: pin.roomId,
                    status: (pin.status || "online") as "online" | "offline",
                    lastReading: "Normal flow",
                    lastPingAt: "Just now",
                  });
                }
              }
            }
          }
        }
        if (liveCams.length > 0) setCameraList(liveCams);
        if (liveSensors.length > 0) setSensorList(liveSensors);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const handleRegisterCamera = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCamLabel.trim()) return;

    const createdCam: CameraDevice = {
      id: `cam-custom-${Date.now().toString().slice(-4)}`,
      label: newCamLabel.trim(),
      streamUrl: newCamStream.trim() || `rtsp://mock-stream/${Date.now()}`,
      siteId: "site-apollo-nashik",
      buildingId: "bldg-emergency-trauma",
      floorId: "floor-ground-trauma",
      zoneId: "zone-amb-bay",
      status: "online",
      fps: 30,
      crowdCountEstimate: 0,
      anomalyDetected: false,
    };

    setCameraList((prev) => [createdCam, ...prev]);
    setFeedback(`Successfully registered CCTV node: ${createdCam.label}`);
    setNewCamLabel("");
    setNewCamStream("");
    setIsRegisterOpen(false);
    setTimeout(() => setFeedback(null), 3500);
  };

  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "340px 1fr",
        height: "100%",
        width: "100%",
        overflow: "hidden",
        background: "var(--surface-canvas, #F7F5F0)",
        color: "var(--ink-charcoal, #1C1B1A)",
      }}
    >
      {/* LEFT SIDEBAR: Premise Info & Hardware KPI */}
      <aside
        style={{
          borderRight: "1px solid rgba(0,0,0,0.08)",
          background: "rgba(255, 255, 255, 0.75)",
          backdropFilter: "blur(14px)",
          padding: "24px 20px",
          display: "flex",
          flexDirection: "column",
          gap: "20px",
          overflowY: "auto",
        }}
      >
        <header>
          <div style={{ fontSize: "11px", fontWeight: 700, textTransform: "uppercase", color: "#1971C2", display: "flex", alignItems: "center", gap: "6px" }}>
            <HardDrive size={14} />
            <span>Infrastructure Gateway (PRD §§ 7, 9)</span>
          </div>
          <h2 style={{ fontSize: "18px", fontWeight: 750, margin: "6px 0 2px 0" }}>
            Asset & Sensor Registry
          </h2>
          <p style={{ fontSize: "12px", color: "var(--ink-muted)", margin: 0 }}>
            CCTV RTSP Pipelines, IR Turnstiles & Floor CAD Mapping
          </p>
        </header>

        {/* Hardware Status Metric Cards */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
          <div style={{ padding: "14px", borderRadius: "10px", background: "rgba(0,0,0,0.03)", border: "1px solid rgba(0,0,0,0.06)" }}>
            <div style={{ fontSize: "11px", color: "var(--ink-muted)", fontWeight: 700 }}>ACTIVE CCTV NODES</div>
            <div style={{ fontSize: "22px", fontWeight: 800, marginTop: "4px" }}>
              {cameraList.filter((c) => c.status === "online").length} / {cameraList.length}
            </div>
          </div>
          <div style={{ padding: "14px", borderRadius: "10px", background: "rgba(0,0,0,0.03)", border: "1px solid rgba(0,0,0,0.06)" }}>
            <div style={{ fontSize: "11px", color: "var(--ink-muted)", fontWeight: 700 }}>TELEMETRY SENSORS</div>
            <div style={{ fontSize: "22px", fontWeight: 800, marginTop: "4px" }}>
              {MOCK_HARDWARE_INVENTORY.sensors.length} Active
            </div>
          </div>
        </div>

        {/* Premise Organization Badge */}
        <div style={{ padding: "14px", borderRadius: "12px", background: "rgba(25, 113, 194, 0.06)", border: "1px solid rgba(25, 113, 194, 0.15)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "8px", fontWeight: 750, fontSize: "13px", color: "#1971C2" }}>
            <Building2 size={16} />
            <span>Assigned Premises</span>
          </div>
          <div style={{ fontSize: "13px", fontWeight: 650, marginTop: "6px" }}>
            {MOCK_PRIVATE_PREMISES[0].name}
          </div>
          <div style={{ fontSize: "11.5px", color: "var(--ink-muted)", marginTop: "2px" }}>
            {MOCK_PRIVATE_PREMISES[0].address}
          </div>
        </div>

        {/* Quick Action Button */}
        <button
          suppressHydrationWarning
          type="button"
          onClick={() => setIsRegisterOpen(true)}
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "8px",
            padding: "12px",
            borderRadius: "10px",
            background: "var(--frame-gunmetal, #1E2022)",
            color: "#fff",
            border: "none",
            fontWeight: 700,
            fontSize: "13px",
            cursor: "pointer",
            boxShadow: "0 4px 12px rgba(0,0,0,0.1)",
          }}
        >
          <Plus size={16} />
          <span>Register New Camera Node</span>
        </button>
      </aside>

      {/* RIGHT MAIN AREA: Inventory List, Sensor Feed & CAD Blueprint Upload */}
      <main
        style={{
          padding: "32px 40px",
          overflowY: "auto",
          display: "flex",
          flexDirection: "column",
          gap: "24px",
        }}
      >
        {/* Navigation Tabs */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ display: "flex", gap: "8px", background: "rgba(0,0,0,0.05)", padding: "4px", borderRadius: "10px" }}>
            <button
              suppressHydrationWarning
              type="button"
              onClick={() => setActiveTab("cameras")}
              style={{
                padding: "8px 16px",
                borderRadius: "8px",
                border: "none",
                background: activeTab === "cameras" ? "#fff" : "transparent",
                color: activeTab === "cameras" ? "var(--ink-charcoal)" : "var(--ink-muted)",
                fontWeight: 700,
                fontSize: "12.5px",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: "6px",
              }}
            >
              <Video size={14} />
              <span>CCTV Stream Grid ({cameraList.length})</span>
            </button>
            <button
              suppressHydrationWarning
              type="button"
              onClick={() => setActiveTab("sensors")}
              style={{
                padding: "8px 16px",
                borderRadius: "8px",
                border: "none",
                background: activeTab === "sensors" ? "#fff" : "transparent",
                color: activeTab === "sensors" ? "var(--ink-charcoal)" : "var(--ink-muted)",
                fontWeight: 700,
                fontSize: "12.5px",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: "6px",
              }}
            >
              <Radio size={14} />
              <span>Sensors & Turnstiles ({sensorList.length})</span>
            </button>
            <button
              suppressHydrationWarning
              type="button"
              onClick={() => setActiveTab("cad")}
              style={{
                padding: "8px 16px",
                borderRadius: "8px",
                border: "none",
                background: activeTab === "cad" ? "#fff" : "transparent",
                color: activeTab === "cad" ? "var(--ink-charcoal)" : "var(--ink-muted)",
                fontWeight: 700,
                fontSize: "12.5px",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: "6px",
              }}
            >
              <Layers size={14} />
              <span>CAD Floor Ingestion</span>
            </button>
          </div>
        </div>

        {feedback && (
          <div
            style={{
              padding: "12px 18px",
              borderRadius: "10px",
              background: "#D3F9D8",
              color: "#2B8A3E",
              fontWeight: 700,
              fontSize: "13px",
              display: "flex",
              alignItems: "center",
              gap: "8px",
            }}
          >
            <CheckCircle2 size={16} />
            <span>{feedback}</span>
          </div>
        )}

        {/* Modal / Ingestion Drawer: Register Camera */}
        {isRegisterOpen && (
          <div
            style={{
              padding: "20px 24px",
              borderRadius: "14px",
              background: "#fff",
              border: "1px solid rgba(0,0,0,0.08)",
              boxShadow: "0 8px 30px rgba(0,0,0,0.06)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}>
              <h3 style={{ margin: 0, fontSize: "15px", fontWeight: 750 }}>
                Register Live Surveillance Feed
              </h3>
              <button
                suppressHydrationWarning
                type="button"
                onClick={() => setIsRegisterOpen(false)}
                style={{ background: "transparent", border: "none", cursor: "pointer", fontSize: "13px", color: "var(--ink-muted)" }}
              >
                Cancel
              </button>
            </div>
            <form onSubmit={handleRegisterCamera} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              <div>
                <label style={{ fontSize: "11px", fontWeight: 700, textTransform: "uppercase", color: "var(--ink-muted)", display: "block", marginBottom: "4px" }}>
                  Camera Node Label
                </label>
                <input
                  type="text"
                  value={newCamLabel}
                  onChange={(e) => setNewCamLabel(e.target.value)}
                  placeholder="e.g. South Emergency Ingress Wide Angle"
                  style={{
                    width: "100%",
                    padding: "10px 14px",
                    borderRadius: "8px",
                    border: "1px solid rgba(0,0,0,0.12)",
                    fontSize: "13px",
                  }}
                  required
                />
              </div>
              <div>
                <label style={{ fontSize: "11px", fontWeight: 700, textTransform: "uppercase", color: "var(--ink-muted)", display: "block", marginBottom: "4px" }}>
                  RTSP / WebRTC Stream Endpoint
                </label>
                <input
                  type="text"
                  value={newCamStream}
                  onChange={(e) => setNewCamStream(e.target.value)}
                  placeholder="rtsp://cctv.local:554/stream1"
                  style={{
                    width: "100%",
                    padding: "10px 14px",
                    borderRadius: "8px",
                    border: "1px solid rgba(0,0,0,0.12)",
                    fontSize: "13px",
                  }}
                />
              </div>
              <button
                type="submit"
                style={{
                  alignSelf: "flex-start",
                  padding: "10px 20px",
                  borderRadius: "8px",
                  background: "#1971C2",
                  color: "#fff",
                  border: "none",
                  fontWeight: 700,
                  fontSize: "13px",
                  cursor: "pointer",
                  marginTop: "4px",
                }}
              >
                Complete Node Binding
              </button>
            </form>
          </div>
        )}

        {/* Tab 1: Cameras Grid */}
        {activeTab === "cameras" && (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))", gap: "16px" }}>
            {cameraList.map((cam) => {
              const isOnline = cam.status === "online";
              return (
                <div
                  key={cam.id}
                  style={{
                    padding: "16px",
                    borderRadius: "14px",
                    background: "#fff",
                    border: "1px solid rgba(0,0,0,0.08)",
                    display: "flex",
                    flexDirection: "column",
                    gap: "12px",
                    boxShadow: "0 2px 8px rgba(0,0,0,0.02)",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                    <div>
                      <div style={{ fontSize: "11px", fontWeight: 700, color: "var(--ink-muted)", textTransform: "uppercase" }}>
                        NODE {cam.id}
                      </div>
                      <h4 style={{ margin: "2px 0 0 0", fontSize: "14px", fontWeight: 750 }}>{cam.label}</h4>
                    </div>
                    <span
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "4px",
                        fontSize: "10px",
                        fontWeight: 800,
                        textTransform: "uppercase",
                        padding: "3px 8px",
                        borderRadius: "6px",
                        background: isOnline ? "#D3F9D8" : "#FFE3E3",
                        color: isOnline ? "#2B8A3E" : "#C92A2A",
                      }}
                    >
                      {isOnline ? <Wifi size={12} /> : <WifiOff size={12} />}
                      {cam.status}
                    </span>
                  </div>

                  {/* Simulated Stream Viewport */}
                  <div
                    style={{
                      height: "140px",
                      borderRadius: "8px",
                      background: "#1E2022",
                      color: "#A6A7A9",
                      display: "flex",
                      flexDirection: "column",
                      justifyContent: "space-between",
                      padding: "10px",
                      position: "relative",
                      overflow: "hidden",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: "10px", fontWeight: 700 }}>
                      <span style={{ color: "#FF6B6B" }}>● LIVE FEED</span>
                      <span>{cam.fps} FPS</span>
                    </div>

                    <div style={{ textAlign: "center", fontSize: "11px" }}>
                      {isOnline ? "RTSP STREAM DECODING NOMINAL" : "CONNECTION DROPPED — CHECK RTSP GATEWAY"}
                    </div>

                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: "10px", color: "#CED4DA" }}>
                      <span>Headcount: <strong>{cam.crowdCountEstimate}</strong></span>
                      <span>{cam.anomalyDetected ? "⚠️ ANOMALY" : "STABLE"}</span>
                    </div>
                  </div>

                  <div style={{ fontSize: "11px", color: "var(--ink-muted)", wordBreak: "break-all" }}>
                    Stream: <code>{cam.streamUrl}</code>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Tab 2: Sensors */}
        {activeTab === "sensors" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            {sensorList.map((sens) => (
              <div
                key={sens.id}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: "16px 20px",
                  borderRadius: "12px",
                  background: "#fff",
                  border: "1px solid rgba(0,0,0,0.08)",
                }}
              >
                <div>
                  <div style={{ fontSize: "11px", fontWeight: 700, color: "var(--ink-muted)", textTransform: "uppercase" }}>
                    {sens.type.replace(/_/g, " ")} • ID: {sens.id}
                  </div>
                  <h4 style={{ margin: "4px 0 0 0", fontSize: "14.5px", fontWeight: 750 }}>{sens.label}</h4>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: "24px" }}>
                  <div style={{ textAlign: "right" }}>
                    <div style={{ fontSize: "11px", color: "var(--ink-muted)" }}>LIVE TELEMETRY</div>
                    <div style={{ fontSize: "15px", fontWeight: 800 }}>{sens.lastReading}</div>
                  </div>
                  <span
                    style={{
                      fontSize: "11px",
                      fontWeight: 750,
                      padding: "4px 10px",
                      borderRadius: "6px",
                      background: "#D3F9D8",
                      color: "#2B8A3E",
                    }}
                  >
                    ONLINE
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Tab 3: CAD Ingestion */}
        {activeTab === "cad" && (
          <div
            style={{
              padding: "40px",
              borderRadius: "16px",
              background: "#fff",
              border: "2px dashed rgba(0,0,0,0.15)",
              textAlign: "center",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: "14px",
            }}
          >
            <div style={{ width: 56, height: 56, borderRadius: "50%", background: "#E7F5FF", color: "#1971C2", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <Layers size={28} />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: "17px", fontWeight: 750 }}>
                Upload CAD Blueprint or Building Floor Plan
              </h3>
              <p style={{ margin: "4px 0 0 0", fontSize: "13px", color: "var(--ink-muted)", maxWidth: "440px" }}>
                Supports DXF, GeoJSON, and high-resolution SVG. Automatically parses perimeter walls, emergency egress corridors, and elevator shafts.
              </p>
            </div>
            <button
              suppressHydrationWarning
              type="button"
              onClick={() => {
                setFeedback("Sample CAD Blueprint Ingested: Level 2 Surgical Deck");
                setTimeout(() => setFeedback(null), 3500);
              }}
              style={{
                padding: "10px 20px",
                borderRadius: "8px",
                background: "#1971C2",
                color: "#fff",
                border: "none",
                fontWeight: 700,
                fontSize: "13px",
                cursor: "pointer",
                marginTop: "8px",
              }}
            >
              Simulate CAD Ingestion (.DXF)
            </button>
          </div>
        )}
      </main>
    </div>
  );
}
