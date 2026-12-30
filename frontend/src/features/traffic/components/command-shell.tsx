"use client";

import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  BarChart3,
  FlaskConical,
  LayoutDashboard,
  Map,
  RefreshCw,
  Route,
  Settings,
  Siren,
  SlidersHorizontal,
} from "lucide-react";
import type {
  AntiHerdingPlanResponse,
  AuditTrailResponse,
  TrafficDashboardSnapshot,
  TrafficNavView,
} from "@/features/traffic/types";
import { trafficApi } from "@/lib/traffic-api";
import { TrafficOperationalMap } from "./traffic-map";
import { OverviewView } from "./views/overview-view";
import { IncidentsView } from "./views/incidents-view";
import { SignalsView } from "./views/signals-view";
import { CorridorsView } from "./views/corridors-view";
import { SimulationView } from "./views/simulation-view";
import { RoutingView } from "./views/routing-view";
import { AnalyticsView } from "./views/analytics-view";
import { SettingsView } from "./views/settings-view";

const NAV_ITEMS: { id: TrafficNavView; label: string; icon: typeof LayoutDashboard }[] = [
  { id: "overview", label: "Command", icon: LayoutDashboard },
  { id: "map", label: "Traffic Map", icon: Map },
  { id: "incidents", label: "Incidents", icon: AlertTriangle },
  { id: "signals", label: "Signals", icon: SlidersHorizontal },
  { id: "corridors", label: "Emergency", icon: Siren },
  { id: "simulation", label: "Sim Lab", icon: FlaskConical },
  { id: "routing", label: "Alt Routes", icon: Route },
  { id: "analytics", label: "Analytics", icon: BarChart3 },
  { id: "settings", label: "Sources", icon: Settings },
];

export function TrafficCommandShell() {
  const searchParams = useSearchParams();
  const initialView = (searchParams.get("view") as TrafficNavView) || "overview";

  const [activeView, setActiveView] = useState<TrafficNavView>(
    NAV_ITEMS.some((n) => n.id === initialView) ? initialView : "overview"
  );
  const [snapshot, setSnapshot] = useState<TrafficDashboardSnapshot | null>(null);
  const [antiHerdingPlan, setAntiHerdingPlan] = useState<AntiHerdingPlanResponse | null>(null);
  const [auditTrail, setAuditTrail] = useState<AuditTrailResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const loadAll = useCallback(async () => {
    setRefreshing(true);
    try {
      const [snap, routes, audit] = await Promise.all([
        trafficApi.getSnapshot(),
        trafficApi.getAntiHerdingRoutes(),
        trafficApi.getAuditTrail(),
      ]);
      setSnapshot(snap);
      setAntiHerdingPlan(routes);
      setAuditTrail(audit);
      setError(null);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to connect to VANTAGE FastAPI backend on port 8000."
      );
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  return (
    <div className="relative flex min-h-dvh bg-[#09090B] text-[#F4F4F5]">
      <div className="vantage-scanlines fixed inset-0 z-0" />

      {/* Sidebar */}
      <aside className="sticky top-0 z-20 flex h-dvh w-16 md:w-56 shrink-0 flex-col border-r border-[#27272A] bg-[#09090B]">
        <Link
          href="/"
          className="flex h-16 items-center gap-3 border-b border-[#27272A] px-3 md:px-4"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[#3F3F46] bg-[#111114] text-sm font-bold text-[#10B981]">
            △
          </div>
          <div className="hidden md:block min-w-0">
            <div className="text-sm font-bold tracking-[0.16em] text-white">VANTAGE</div>
            <div className="font-mono-tech text-[9px] uppercase tracking-wider text-[#71717A] truncate">
              Apex HackCrypt · PS-03
            </div>
          </div>
        </Link>

        <nav className="flex-1 space-y-1 p-2 overflow-y-auto" aria-label="VANTAGE navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeView === item.id;
            const badgeCount =
              item.id === "incidents"
                ? snapshot?.activeIncidentsCount
                : item.id === "corridors"
                  ? snapshot?.pendingApprovalsCount
                  : 0;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveView(item.id)}
                className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2.5 text-xs font-medium transition ${
                  active
                    ? "bg-[#18181B] text-white border border-[#3F3F46]"
                    : "border border-transparent text-[#A1A1AA] hover:bg-[#111114] hover:text-white"
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon
                    className="h-4 w-4 shrink-0"
                    style={{ color: active ? "#10B981" : undefined }}
                  />
                  <span className="hidden md:inline">{item.label}</span>
                </span>
                {!!badgeCount && badgeCount > 0 && (
                  <span className="hidden md:inline-flex h-4 min-w-4 items-center justify-center rounded bg-[#FF244F]/20 px-1 font-mono-tech text-[9px] font-bold text-[#FF6B86]">
                    {badgeCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="hidden md:block border-t border-[#27272A] p-3 font-mono-tech text-[9px] text-[#71717A] space-y-1">
          <div className="flex items-center justify-between">
            <span>○ Clear</span>
            <span>△ Warn</span>
            <span>□ Gate</span>
          </div>
          <div className="text-[#10B981]">Team Apex · PS-03</div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="relative z-10 flex flex-1 flex-col min-w-0">
        {/* Topbar */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-[#27272A] bg-[#09090B]/92 px-4 md:px-6 backdrop-blur">
          <div className="min-w-0">
            <h1 className="text-sm font-bold text-white truncate">
              {NAV_ITEMS.find((n) => n.id === activeView)?.label} Console
            </h1>
            <p className="font-mono-tech text-[10px] text-[#71717A] truncate">
              {snapshot?.city ?? "Autonomous Urban Traffic Intelligence & Emergency Corridor Engine"}
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <span className="hidden sm:inline-flex items-center gap-1.5 rounded-md border border-[#F59E0B]/40 bg-[#F59E0B]/10 px-2.5 py-1 font-mono-tech text-[10px] font-bold text-[#FBBF24]">
              <Activity className="h-3 w-3" />
              SIMULATION MODE
            </span>
            <button
              type="button"
              onClick={loadAll}
              disabled={refreshing}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#27272A] bg-[#111114] px-3 py-1.5 font-mono-tech text-[10px] text-[#E4E4E7] hover:border-[#3F3F46]"
            >
              <RefreshCw className={`h-3 w-3 ${refreshing ? "animate-spin" : ""}`} />
              Refresh
            </button>
          </div>
        </header>

        {/* Body */}
        <main className="flex-1 p-4 md:p-6 overflow-x-hidden">
          {error && !snapshot && (
            <div className="rounded-xl border border-[#FF244F]/50 bg-[#FF244F]/10 p-6 space-y-2">
              <div className="text-sm font-bold text-[#FF6B86]">
                Backend API Unavailable
              </div>
              <p className="text-xs text-[#E4E4E7]">{error}</p>
              <p className="font-mono-tech text-[10px] text-[#A1A1AA]">
                Start backend with: uvicorn app.main:app --host 0.0.0.0 --port 8000 (inside backend/)
              </p>
              <button
                type="button"
                onClick={loadAll}
                className="mt-2 rounded-lg bg-[#FF244F] px-4 py-1.5 text-xs font-semibold text-white"
              >
                Retry Connection
              </button>
            </div>
          )}

          {!snapshot && !error && (
            <div className="flex h-72 flex-col items-center justify-center gap-3 text-[#71717A]">
              <div className="h-7 w-7 animate-spin rounded-full border-2 border-[#27272A] border-t-[#10B981]" />
              <span className="font-mono-tech text-[10px] uppercase tracking-widest">
                Syncing traffic digital twin…
              </span>
            </div>
          )}

          {snapshot && (
            <>
              {activeView === "overview" && (
                <OverviewView
                  snapshot={snapshot}
                  antiHerdingPlan={antiHerdingPlan}
                  onNavigate={setActiveView}
                />
              )}
              {activeView === "map" && (
                <TrafficOperationalMap
                  intersections={snapshot.intersections}
                  corridors={snapshot.corridors}
                  incidents={snapshot.incidents}
                  emergencyUnits={snapshot.emergencyUnits}
                  antiHerdingPlan={antiHerdingPlan}
                />
              )}
              {activeView === "incidents" && (
                <IncidentsView snapshot={snapshot} onRefresh={loadAll} />
              )}
              {activeView === "signals" && (
                <SignalsView snapshot={snapshot} onRefresh={loadAll} />
              )}
              {activeView === "corridors" && (
                <CorridorsView
                  snapshot={snapshot}
                  auditTrail={auditTrail}
                  onRefresh={loadAll}
                />
              )}
              {activeView === "simulation" && <SimulationView snapshot={snapshot} />}
              {activeView === "routing" && <RoutingView plan={antiHerdingPlan} />}
              {activeView === "analytics" && (
                <AnalyticsView snapshot={snapshot} auditTrail={auditTrail} />
              )}
              {activeView === "settings" && (
                <SettingsView snapshot={snapshot} onRefresh={loadAll} />
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
