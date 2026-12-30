"use client";

import React, { useMemo } from "react";
import type { AlertDiagnosticsData, OperationalAlert } from "./alerts.types";
import { UnifiedDiagnosticModal } from "../common/unified-diagnostic-modal";
import { getDiagnosticDataForZone } from "@/mock/mock-unified-diagnostics";

export type { AlertDiagnosticsData };

export interface AlertDiagnosticModalProps {
  alert: OperationalAlert | null;
  onClose: () => void;
  onPlanResponse?: (alert: OperationalAlert) => void;
  onInspectSurface?: (alert: OperationalAlert) => void;
}

/**
 * Unified AlertDiagnosticModal:
 * Acts as the bridge ensuring the "CRITICAL INDOOR CONGESTION" / UnifiedDiagnosticModal
 * is the single source of truth for crowd and alert diagnostics across all screens.
 */
export function AlertDiagnosticModal({
  alert,
  onClose,
  onPlanResponse,
  onInspectSurface,
}: AlertDiagnosticModalProps) {
  const unifiedData = useMemo(() => {
    if (!alert) return null;
    const targetZoneId = (alert as { zoneId?: string }).zoneId || alert.id;
    const targetTitle = alert.title || alert.location;
    const domain = alert.domain === "private" ? "private" : "public";
    return getDiagnosticDataForZone(targetZoneId, targetTitle, domain);
  }, [alert]);

  if (!alert || !unifiedData) return null;

  return (
    <UnifiedDiagnosticModal
      data={unifiedData}
      isOpen={Boolean(alert)}
      onClose={onClose}
      onInspectPhysicalSector={(_diag) => {
        onClose();
        if (onInspectSurface) onInspectSurface(alert);
      }}
      onRunEmergencyActionPlan={(_diag) => {
        onClose();
        if (onPlanResponse) onPlanResponse(alert);
      }}
    />
  );
}
