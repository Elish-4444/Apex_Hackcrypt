"use client";

import { ChunkErrorBoundary } from "@/features/command-center/components/common/chunk-error-boundary";
import dynamic from "next/dynamic";

const CommandCenterScreen = dynamic(
  () =>
    import("@/features/command-center/components/command-center-screen").then(
      (mod) => mod.CommandCenterScreen
    ),
  {
    ssr: false,
    loading: () => (
      <div
        style={{
          width: "100vw",
          height: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#F7F5F0",
          fontFamily: "var(--font-body, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif)",
          color: "#1C1B1A",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "14px" }}>
          <div
            style={{
              width: "36px",
              height: "36px",
              border: "3px solid rgba(0, 0, 0, 0.08)",
              borderTopColor: "#0090FF",
              borderRadius: "50%",
              animation: "spin 0.8s linear infinite",
            }}
          />
          <div style={{ fontSize: "13px", fontWeight: 700, letterSpacing: "0.03em", color: "#1C1B1A" }}>
            VANTAGE COMMAND CENTER
          </div>
          <div style={{ fontSize: "11px", color: "#6B7280" }}>
            Loading urban traffic GIS and emergency corridor matrix...
          </div>
        </div>
      </div>
    ),
  }
);

export default function DashboardPage() {
  return (
    <ChunkErrorBoundary fallbackTitle="Command Center Initialization Interrupted">
      <CommandCenterScreen />
    </ChunkErrorBoundary>
  );
}
