import {
  AlertTriangle,
  Building2,
  FileCheck2,
  Flame,
  HardDrive,
  History,
  LayoutDashboard,
  Repeat,
  Settings,
  ShieldCheck,
  UsersRound,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/context/auth-context";
import type { DispatchNavItem } from "./dispatch.types";

type DispatchNavigationProps = {
  active: DispatchNavItem;
  onChange: (item: DispatchNavItem) => void;
  onOpenAuth?: () => void;
};

// Government authorities: Operations Dashboard, Incidents, Alerts, Facilities/Premises, CCTV & Assets, History, Reports
const GOV_ITEMS = [
  { id: "dashboard" as const, label: "Dashboard", icon: LayoutDashboard },
  { id: "incidents" as const, label: "Incidents", icon: Flame },
  { id: "alerts" as const, label: "Alerts", icon: AlertTriangle },
  { id: "premises" as const, label: "Premises", icon: Building2 },
  { id: "assets" as const, label: "Assets", icon: HardDrive },
  { id: "history" as const, label: "History", icon: History },
  { id: "reports" as const, label: "Reports", icon: FileCheck2 },
];

// Private venue operators: Premises, Sensors & CAD, Incidents, Alerts, Reports (City Map/History hidden)
const PVT_ITEMS = [
  { id: "dashboard" as const, label: "Dashboard", icon: LayoutDashboard },
  { id: "premises" as const, label: "Premises", icon: Building2 },
  { id: "assets" as const, label: "Assets", icon: HardDrive },
  { id: "incidents" as const, label: "Incidents", icon: Flame },
  { id: "alerts" as const, label: "Alerts", icon: AlertTriangle },
  { id: "reports" as const, label: "Reports", icon: FileCheck2 },
];

export function DispatchNavigation({ active, onChange, onOpenAuth }: DispatchNavigationProps) {
  let activeDomain = "government";
  let switchDomain: ((domain: "government" | "private") => void) | undefined;

  try {
    const auth = useAuth();
    if (auth?.activeDomain) activeDomain = auth.activeDomain;
    switchDomain = auth?.switchDomain;
  } catch {
    // fallback if outside provider
  }

  const isGov = activeDomain === "government";
  const items = isGov ? GOV_ITEMS : PVT_ITEMS;

  return (
    <aside className="dispatch-navigation" aria-label="Operational navigation">
      {/* Domain Indicator Pill */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: "4px",
          marginBottom: "12px",
          paddingBottom: "10px",
          borderBottom: "1px solid var(--line-soft)",
        }}
      >
        <span
          style={{
            fontSize: "8px",
            fontWeight: 800,
            textTransform: "uppercase",
            letterSpacing: "0.06em",
            padding: "2px 6px",
            borderRadius: "6px",
            background: isGov ? "#FFF4E6" : "#E7F5FF",
            color: isGov ? "#D9480F" : "#1971C2",
            border: isGov ? "1px solid #FFD8A8" : "1px solid #A5D8FF",
            whiteSpace: "nowrap",
          }}
        >
          {isGov ? "Traffic Cmd" : "Corridor Ops"}
        </span>
        {switchDomain && (
          <button
            suppressHydrationWarning
            type="button"
            onClick={() => switchDomain!(isGov ? "private" : "government")}
            title={`Switch to ${isGov ? "Private Venue" : "Government"} Mode`}
            style={{
              background: "transparent",
              border: "none",
              color: "var(--ink-muted)",
              fontSize: "8px",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: "3px",
              padding: "2px 4px",
            }}
          >
            <Repeat size={10} />
            <span>Switch</span>
          </button>
        )}
      </div>

      <nav>
        {items.map((item) => {
          const Icon = item.icon;
          const selected = active === item.id;
          return (
            <button
              suppressHydrationWarning
              key={item.id}
              type="button"
              className={cn("dispatch-nav-item", selected && "dispatch-nav-item--active")}
              aria-current={selected ? "page" : undefined}
              onClick={() => onChange(item.id)}
            >
              <Icon size={20} strokeWidth={1.8} aria-hidden="true" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="dispatch-nav-bottom">
        {onOpenAuth && (
          <button
            suppressHydrationWarning
            type="button"
            className="dispatch-nav-item"
            onClick={onOpenAuth}
            aria-label="Identity & Portal Access"
          >
            <ShieldCheck size={20} aria-hidden="true" />
            <span>Identity</span>
          </button>
        )}
        <button
          suppressHydrationWarning
          type="button"
          className={cn("dispatch-nav-item", active === "resources" && "dispatch-nav-item--active")}
          onClick={() => onChange("resources")}
          aria-label="Resources"
        >
          <UsersRound size={20} aria-hidden="true" />
          <span>Resources</span>
        </button>
        <button
          suppressHydrationWarning
          type="button"
          className={cn("dispatch-nav-item", active === "settings" && "dispatch-nav-item--active")}
          onClick={() => onChange("settings")}
          aria-label="Settings"
        >
          <Settings size={20} aria-hidden="true" />
          <span>Settings</span>
        </button>
      </div>
    </aside>
  );
}




