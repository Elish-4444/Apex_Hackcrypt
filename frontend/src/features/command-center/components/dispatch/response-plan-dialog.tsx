import { ArrowRight, X } from "lucide-react";
import type { Intervention } from "@/features/command-center/types/command-center.types";

type ResponsePlanDialogProps = {
  zoneName: string;
  interventions: Intervention[];
  onClose: () => void;
  onRunSimulation: () => void;
};

export function ResponsePlanDialog({ zoneName, interventions, onClose, onRunSimulation }: ResponsePlanDialogProps) {
  return (
    <div className="dialog-backdrop" role="presentation">
      <section className="response-dialog" role="dialog" aria-modal="true" aria-label="Response plan">
        <header>
          <div>
            <span>Response plan</span>
            <h2 id="response-plan-title">Choose a response for {zoneName}</h2>
          </div>
          <button suppressHydrationWarning type="button" className="icon-control" onClick={onClose} aria-label="Close response plan">
            <X size={17} aria-hidden="true" />
          </button>
        </header>
        <div className="response-options">
          {interventions.map((intervention, index) => (
            <label key={intervention.id} className="response-option">
              <input suppressHydrationWarning type="radio" name="response" defaultChecked={index === 0} />
              <span>
                <strong>{intervention.title}</strong>
                <small>{intervention.impactLabel} · {intervention.costLabel}</small>
              </span>
              <em>{Math.round(intervention.confidence * 100)}%</em>
            </label>
          ))}
        </div>
        <footer>
          <button suppressHydrationWarning type="button" className="quiet-action" onClick={onClose}>Cancel</button>
          <button suppressHydrationWarning type="button" className="dispatch-orange-key response-run" onClick={onRunSimulation}>
            Run simulation <ArrowRight size={16} aria-hidden="true" />
          </button>
        </footer>
      </section>
    </div>
  );
}




