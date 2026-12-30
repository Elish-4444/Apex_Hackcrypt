import { ChevronDown, Clock3, MapPin, Search, Shield, SlidersHorizontal, X } from "lucide-react";
import type { AnalysisRegion } from "@/features/command-center/components/analysis-map/analysis-map.types";

type DispatchTopbarProps = {
  query: string;
  onQueryChange: (query: string) => void;
  results: AnalysisRegion[];
  onSelectResult: (region: AnalysisRegion) => void;
  seed: number;
  onOpenAuth?: () => void;
};

export function DispatchTopbar({ query, onQueryChange, results, onSelectResult, seed, onOpenAuth }: DispatchTopbarProps) {
  return (
    <header className="dispatch-topbar">
      <div className="dispatch-brand" aria-label="Vantage home">
        <span className="dispatch-brand-mark" aria-hidden="true">V</span>
        <span className="dispatch-brand-copy">
          <strong>Vantage</strong>
          <small>Traffic intelligence</small>
        </span>
      </div>

      <div className="dispatch-search-wrap">
        <Search size={17} aria-hidden="true" />
        <input suppressHydrationWarning
          aria-label="Search analysis area"
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          placeholder="Search an intersection, corridor, or incident"
        />
        {query ? (
          <button suppressHydrationWarning type="button" className="icon-control" onClick={() => onQueryChange("")} aria-label="Clear search">
            <X size={15} aria-hidden="true" />
          </button>
        ) : (
          <kbd>⌘ K</kbd>
        )}
        {query && results.length > 0 && (
          <div className="dispatch-search-results" role="listbox" aria-label="Location search results">
            {results.map((region) => (
              <button suppressHydrationWarning key={region.id} type="button" role="option" aria-selected="false" onClick={() => onSelectResult(region)}>
                <MapPin size={15} aria-hidden="true" />
                <span>
                  <strong>{region.name}</strong>
                  <small>{region.tier} · Pressure {region.pressureIndex}</small>
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="dispatch-session">
        <span className="session-exercise">Apex HackCrypt PS-03</span>
        <span className="session-provenance">SIMULATED · DIGITAL TWIN</span>
        <div className="live-status" aria-label="Live data">
          <span className="live-beacon" aria-hidden="true" />
          <strong>Sim 18:15 IST</strong>
        </div>
        <span className="session-time"><Clock3 size={14} aria-hidden="true" />Delay 18s</span>
        <span className="session-seed">Seed: {seed}</span>
        {onOpenAuth && (
          <button
            suppressHydrationWarning
            type="button"
            onClick={onOpenAuth}
            className="auth-portal-trigger-btn"
            style={{
              display: "flex",
              alignItems: "center",
              gap: "6px",
              padding: "4px 10px",
              borderRadius: "6px",
              background: "rgba(244, 91, 19, 0.12)",
              border: "1px solid rgba(244, 91, 19, 0.25)",
              color: "var(--action-orange, #F45B13)",
              fontSize: "12px",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            <Shield size={14} />
            <span>Portal / Auth</span>
          </button>
        )}
        <button suppressHydrationWarning type="button" className="city-switcher" aria-label="Change operational area">
          Mumbai — WEH / BKC <ChevronDown size={14} aria-hidden="true" />
        </button>
        <button suppressHydrationWarning type="button" className="icon-control" aria-label={`Exercise parameters, synthetic seed ${seed}`}>
          <SlidersHorizontal size={17} aria-hidden="true" />
        </button>
      </div>
    </header>
  );
}




