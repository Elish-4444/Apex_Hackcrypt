import type {
  PoliceIncident,
  PolicePlanAction,
  PoliceCorrectionReport,
  PoliceClosureRecord,
} from "@/contracts/police-incident-flow.types";

const INITIAL_INCIDENTS: PoliceIncident[] = [
  {
    id: "INC-2026-0924-A1",
    placeName: "Ramkund Ghat",
    zoneId: "zone-ramkund",
    urgency: "act_now",
    updatedTime: "20:45 IST",
    shortReason: "Very crowded. Above the safe limit.",
    crowdLevel: "very_crowded",
    movementTrend: "More people are entering than leaving.",
    timeEstimateMinutes: 8,
    whyThisAlert: "Camera + gate count",
    status: "active",
    evidences: [
      {
        id: "ev-cam-1",
        sourceType: "camera",
        sourceName: "Ghat Main PTZ Cam 01",
        finding: "Camera: Area looks very full.",
        status: "working",
        lastObservedTime: "20:45 IST",
        cameraStreamUrl: "rtsp://live.nashik-command.internal/stream/cam-ramkund-01",
      },
      {
        id: "ev-gate-1",
        sourceType: "gate_count",
        sourceName: "Gate 2 Optical Counter",
        finding: "Gate count: More entering than leaving.",
        status: "working",
        lastObservedTime: "20:44 IST",
        inflowCountPerMin: 124,
        outflowCountPerMin: 32,
      },
      {
        id: "ev-rep-1",
        sourceType: "officer_report",
        sourceName: "On-site Field Unit",
        finding: "Officer report: Awaiting field check.",
        status: "not_received",
        lastObservedTime: "20:40 IST",
        reportNote: "Ground team dispatched to verify east corridor blockage.",
      },
    ],
    plan: {
      planId: "plan-ramkund-01",
      incidentId: "INC-2026-0924-A1",
      version: 1,
      status: "draft",
      lastSavedAt: "20:45 IST",
      actions: [
        {
          id: "act-1",
          stepNumber: 1,
          instruction: "Slow entry at Gate 2",
          targetPlace: "Gate 2",
          assignedTeam: "Gate team",
          isCheckedOnGround: false,
          routeStatus: "open",
        },
        {
          id: "act-2",
          stepNumber: 2,
          instruction: "Keep the east exit clear",
          targetPlace: "East exit",
          assignedTeam: "Route team",
          isCheckedOnGround: false,
          routeStatus: "needs_checking",
          routeCheckedBy: "Not yet",
        },
        {
          id: "act-3",
          stepNumber: 3,
          instruction: "Ask nearby team to check area",
          targetPlace: "Lower Ghat Concourse",
          assignedTeam: "On-site team",
          isCheckedOnGround: false,
        },
      ],
    },
    orders: [],
    timeline: [
      {
        id: "tl-0",
        timestamp: "20:42 IST",
        actor: "System Radar",
        action: "High crowd ingress rate flagged at Ramkund basin.",
      },
    ],
  },
  {
    id: "INC-2026-0924-A2",
    placeName: "Panchavati Gate",
    zoneId: "zone-panchavati",
    urgency: "watch",
    updatedTime: "20:42 IST",
    shortReason: "Crowded. Movement is slow.",
    crowdLevel: "crowded",
    movementTrend: "Stable movement.",
    timeEstimateMinutes: null,
    whyThisAlert: "Turnstile gate flow",
    status: "active",
    evidences: [
      {
        id: "ev-cam-2",
        sourceType: "camera",
        sourceName: "Panchavati Junction Cam",
        finding: "Camera is not working. Last image at 20:38.",
        status: "not_working",
        lastObservedTime: "20:38 IST",
      },
      {
        id: "ev-gate-2",
        sourceType: "gate_count",
        sourceName: "Panchavati North Turnstile",
        finding: "Gate count: Slow steady passage.",
        status: "working",
        lastObservedTime: "20:41 IST",
        inflowCountPerMin: 68,
        outflowCountPerMin: 64,
      },
      {
        id: "ev-rep-2",
        sourceType: "officer_report",
        sourceName: "Traffic Sub-Inspector Shinde",
        finding: "Officer report: Pedestrian density elevated along temple approach.",
        status: "working",
        lastObservedTime: "20:40 IST",
        reportNote: "Pilgrims queuing peacefully, no crush risk yet.",
      },
    ],
    plan: {
      planId: "plan-panchavati-01",
      incidentId: "INC-2026-0924-A2",
      version: 1,
      status: "draft",
      lastSavedAt: "20:42 IST",
      actions: [
        {
          id: "act-pv-1",
          stepNumber: 1,
          instruction: "Deploy queue stanchions at North Entrance",
          targetPlace: "North Entrance",
          assignedTeam: "Gate team",
          isCheckedOnGround: true,
          routeStatus: "open",
        },
      ],
    },
    orders: [],
    timeline: [
      {
        id: "tl-pv-0",
        timestamp: "20:40 IST",
        actor: "Officer Shinde",
        action: "Observed gathering outside main temple perimeter.",
      },
    ],
  },
  {
    id: "INC-2026-0924-A3",
    placeName: "City Hospital — Waiting Area",
    zoneId: "zone-triage-lobby",
    siteId: "site-apollo-nashik",
    buildingId: "bldg-emergency-trauma",
    floorId: "floor-ground-trauma",
    isIndoor: true,
    urgency: "watch",
    updatedTime: "20:40 IST",
    shortReason: "Waiting area is crowded.",
    crowdLevel: "crowded",
    movementTrend: "More people moving in than leaving.",
    timeEstimateMinutes: 14,
    whyThisAlert: "Turnstile sensor + indoor camera",
    status: "active",
    evidences: [
      {
        id: "ev-cam-hosp",
        sourceType: "camera",
        sourceName: "Triage 360 PTZ Cam",
        finding: "Camera: Waiting area chairs and concourse occupied.",
        status: "working",
        lastObservedTime: "20:40 IST",
        cameraStreamUrl: "rtsp://live.nashik-command.internal/stream/cam-triage-01",
      },
      {
        id: "ev-gate-hosp",
        sourceType: "gate_count",
        sourceName: "Turnstile Optical Sensor 01",
        finding: "Gate counter: Working (Inflow: 48/min, Outflow: 12/min).",
        status: "working",
        lastObservedTime: "20:39 IST",
        inflowCountPerMin: 48,
        outflowCountPerMin: 12,
      },
      {
        id: "ev-rep-hosp",
        sourceType: "officer_report",
        sourceName: "Hospital Guard Deshmukh",
        finding: "Officer report: Relatives waiting outside emergency rooms.",
        status: "working",
        lastObservedTime: "20:35 IST",
      },
    ],
    plan: {
      planId: "plan-hosp-01",
      incidentId: "INC-2026-0924-A3",
      version: 1,
      status: "draft",
      lastSavedAt: "20:40 IST",
      actions: [
        {
          id: "act-hosp-1",
          stepNumber: 1,
          instruction: "Open secondary waiting gallery in Block B",
          targetPlace: "Block B Gallery",
          assignedTeam: "Hospital security",
          isCheckedOnGround: false,
          routeStatus: "needs_checking",
        },
      ],
    },
    orders: [],
    timeline: [],
  },
  {
    id: "INC-2026-0924-A4",
    placeName: "Hospital Road",
    zoneId: "zone-hospital-road",
    urgency: "info",
    updatedTime: "20:38 IST",
    shortReason: "Road blocked.",
    crowdLevel: "busy",
    movementTrend: "Vehicular bottleneck holding up traffic.",
    timeEstimateMinutes: null,
    whyThisAlert: "Traffic sensor node 07",
    status: "active",
    evidences: [
      {
        id: "ev-cam-rd",
        sourceType: "camera",
        sourceName: "Traffic Cam 07",
        finding: "Camera: Road blocked by stationary transport.",
        status: "working",
        lastObservedTime: "20:38 IST",
      },
    ],
    plan: {
      planId: "plan-rd-01",
      incidentId: "INC-2026-0924-A4",
      version: 1,
      status: "draft",
      lastSavedAt: "20:38 IST",
      actions: [
        {
          id: "act-rd-1",
          stepNumber: 1,
          instruction: "Clear emergency green corridor for ambulances",
          targetPlace: "Hospital approach junction",
          assignedTeam: "Traffic police",
          isCheckedOnGround: true,
          routeStatus: "open",
        },
      ],
    },
    orders: [],
    timeline: [],
  },
];

class PoliceIncidentService {
  private incidents: PoliceIncident[] = [...INITIAL_INCIDENTS];
  private corrections: PoliceCorrectionReport[] = [];
  private listeners: (() => void)[] = [];

  public getIncidents(): PoliceIncident[] {
    return this.incidents;
  }

  public getIncidentById(id: string): PoliceIncident | undefined {
    return this.incidents.find((i) => i.id === id);
  }

  public getActiveAlertCount(): number {
    return this.incidents.filter((i) => i.status !== "closed").length;
  }

  public getActNowCount(): number {
    return this.incidents.filter((i) => i.status !== "closed" && i.urgency === "act_now").length;
  }

  public getWatchCount(): number {
    return this.incidents.filter((i) => i.status !== "closed" && i.urgency === "watch").length;
  }

  public getUncheckedRouteCount(): number {
    let count = 0;
    for (const inc of this.incidents) {
      if (inc.status !== "closed") {
        for (const act of inc.plan.actions) {
          if (act.routeStatus === "needs_checking") count++;
        }
      }
    }
    return count;
  }

  public updatePlanAction(
    incidentId: string,
    actionId: string,
    updates: Partial<PolicePlanAction>
  ): void {
    const inc = this.getIncidentById(incidentId);
    if (!inc) return;

    inc.plan.actions = inc.plan.actions.map((act) =>
      act.id === actionId ? { ...act, ...updates } : act
    );
    inc.plan.lastSavedAt = new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }) + " IST";
    this.notify();
  }

  public addPlanAction(
    incidentId: string,
    action: Omit<PolicePlanAction, "id" | "stepNumber">
  ): void {
    const inc = this.getIncidentById(incidentId);
    if (!inc) return;

    const newAction: PolicePlanAction = {
      ...action,
      id: `act-${Date.now()}`,
      stepNumber: inc.plan.actions.length + 1,
    };
    inc.plan.actions.push(newAction);
    inc.plan.lastSavedAt = new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }) + " IST";
    this.notify();
  }

  public removePlanAction(incidentId: string, actionId: string): void {
    const inc = this.getIncidentById(incidentId);
    if (!inc) return;

    inc.plan.actions = inc.plan.actions
      .filter((a) => a.id !== actionId)
      .map((a, idx) => ({ ...a, stepNumber: idx + 1 }));
    this.notify();
  }

  public savePlanDraft(incidentId: string): void {
    const inc = this.getIncidentById(incidentId);
    if (!inc) return;
    inc.plan.lastSavedAt = new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }) + " IST";
    this.notify();
  }

  public sendOrder(
    incidentId: string,
    params: {
      recipientTeams: string[];
      message: string;
      sentBy: string;
      checkedPlaceAndRoute: boolean;
    }
  ): string {
    const inc = this.getIncidentById(incidentId);
    if (!inc) throw new Error("Incident not found");

    const orderId = `ORD-${Date.now()}`;
    const nowTime = new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }) + " IST";

    const newOrder = {
      orderId,
      incidentId,
      planVersion: inc.plan.version,
      recipientTeams: params.recipientTeams,
      message: params.message,
      sentAt: nowTime,
      sentBy: params.sentBy,
      checkedPlaceAndRoute: params.checkedPlaceAndRoute,
      deliveryStatus: "sent" as const,
    };

    inc.orders.push(newOrder);
    inc.status = "in_response";
    inc.plan.status = "sent";

    // Append chronological timeline receipts
    inc.timeline.push({
      id: `tl-${Date.now()}-1`,
      timestamp: nowTime,
      actor: params.sentBy,
      action: `Order sent to ${params.recipientTeams.join(", ")}`,
      deliveryState: "Sent",
    });

    inc.timeline.push({
      id: `tl-${Date.now()}-2`,
      timestamp: nowTime,
      actor: params.recipientTeams[0] || "Field Unit",
      action: `${params.recipientTeams[0] || "Field Unit"} received the order`,
      deliveryState: "Delivered",
    });

    this.notify();
    return orderId;
  }

  public addTimelineNote(incidentId: string, noteText: string, actor = "Duty Officer"): void {
    const inc = this.getIncidentById(incidentId);
    if (!inc) return;

    const nowTime = new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }) + " IST";
    inc.timeline.push({
      id: `tl-${Date.now()}`,
      timestamp: nowTime,
      actor,
      action: noteText,
      note: noteText,
    });
    this.notify();
  }

  public askForUpdate(incidentId: string, teamName: string): void {
    const inc = this.getIncidentById(incidentId);
    if (!inc) return;

    const nowTime = new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }) + " IST";
    inc.timeline.push({
      id: `tl-${Date.now()}`,
      timestamp: nowTime,
      actor: "Command Control",
      action: `Requested status check from ${teamName} at ${inc.placeName}`,
    });
    this.notify();
  }

  public closeIncident(
    incidentId: string,
    params: {
      outcome: "crowd_cleared" | "handed_over" | "false_alert" | "other";
      shortNote: string;
      closedBy: string;
    }
  ): void {
    const inc = this.getIncidentById(incidentId);
    if (!inc) return;

    const nowTime = new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }) + " IST";
    const closure: PoliceClosureRecord = {
      incidentId,
      outcome: params.outcome,
      shortNote: params.shortNote,
      closedAt: nowTime,
      closedBy: params.closedBy,
      reportReference: `REP-${incidentId}`,
    };

    inc.closure = closure;
    inc.status = "closed";

    inc.timeline.push({
      id: `tl-${Date.now()}`,
      timestamp: nowTime,
      actor: params.closedBy,
      action: `Incident closed. Result: ${params.outcome.replace("_", " ")}. Note: ${params.shortNote}`,
    });

    this.notify();
  }

  public submitCorrection(report: PoliceCorrectionReport): void {
    this.corrections.push(report);
    const inc = this.getIncidentById(report.incidentId);
    if (inc) {
      inc.timeline.push({
        id: `tl-${Date.now()}`,
        timestamp: report.observedTime,
        actor: report.reportedBy,
        action: `Correction logged: ${report.wrongType} — ${report.description}`,
      });
      this.notify();
    }
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  private notify(): void {
    this.listeners.forEach((listener) => {
      try {
        listener();
      } catch (err) {
        console.error("Error in PoliceIncidentService listener:", err);
      }
    });
  }
}

export const policeIncidentService = new PoliceIncidentService();
