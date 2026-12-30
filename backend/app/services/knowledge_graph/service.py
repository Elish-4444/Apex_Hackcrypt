import logging
from typing import Any, Dict, List, Optional
from collections import deque

from app.schemas.knowledge_graph import (
    KnowledgeGraphEdge,
    KnowledgeGraphLineage,
    KnowledgeGraphNode,
    KnowledgeGraphSummary,
)

logger = logging.getLogger(__name__)


class KnowledgeGraphService:
    """
    Vantage AI Knowledge Graph Service.
    Maintains an active directed graph mapping Data Sources -> Mathematical Models ->
    AI Agents & Tools -> Business Logic -> APIs -> Frontend Components.
    Enables deep causal tracing, topology queries, and lineage verification.
    """

    def __init__(self):
        self._nodes: Dict[str, KnowledgeGraphNode] = {}
        self._edges: List[KnowledgeGraphEdge] = []
        self._adj: Dict[str, List[KnowledgeGraphEdge]] = {}
        self._rev_adj: Dict[str, List[KnowledgeGraphEdge]] = {}
        self._bootstrap_knowledge_graph()

    def _bootstrap_knowledge_graph(self):
        """Initializes the production Knowledge Graph mapping all operational relationships."""
        raw_nodes = [
            # 1. Real Data Sources & Ingestion Connectors
            KnowledgeGraphNode(
                id="src-cctv-ramkund",
                name="Ramkund Riverfront CCTV & Optical Counter Stream",
                category="data_source",
                domain="public",
                properties={"feedType": "rtsp", "fps": 30, "sampleIntervalSec": 2, "metric": "headcount"},
            ),
            KnowledgeGraphNode(
                id="src-open-meteo",
                name="Open-Meteo Weather & Thermal Heat Index",
                category="data_source",
                domain="public",
                properties={"api": "https://api.open-meteo.com/v1/forecast", "metric": "temperature_c,heat_index"},
            ),
            KnowledgeGraphNode(
                id="src-osm-routes",
                name="OpenStreetMap Nashik Highway & Corridor Network",
                category="data_source",
                domain="public",
                properties={"dataset": "OSM Overpass / OSRM", "metric": "road_geometry,capacity"},
            ),
            KnowledgeGraphNode(
                id="src-gtfs-transit",
                name="Citilinc & MSRTC Bus Transit Telemetry",
                category="data_source",
                domain="public",
                properties={"metric": "transit_buses_delayed,dwell_time_mins"},
            ),
            KnowledgeGraphNode(
                id="src-turnstile-net",
                name="Facility Optical Turnstiles & IR Ceiling Sensors",
                category="data_source",
                domain="private",
                properties={"locations": ["Apollo Hospital", "Sanctum Waiting Hall"], "metric": "inflow_rate_per_min"},
            ),
            KnowledgeGraphNode(
                id="src-accommodation",
                name="Tapovan & Regional Accommodation Bed Registry",
                category="data_source",
                domain="public",
                properties={"totalBeds": 18400, "metric": "bed_availability_deficit"},
            ),

            # 2. Mathematical Models & Physics Equations
            KnowledgeGraphNode(
                id="math-fruin-los",
                name="Fruin Level of Service & Pedestrian Density (D = N/A)",
                category="mathematical_model",
                domain="system",
                properties={"formula": "D = N / A (people/m²)", "thresholdLOSF": 4.0},
            ),
            KnowledgeGraphNode(
                id="math-weidmann-speed",
                name="Weidmann Contextual Pedestrian Velocity",
                category="mathematical_model",
                domain="system",
                properties={
                    "formula": "v = v0 * Ψ_intent * Φ_flow * [1 - exp(-γ(1/D - 1/Dmax))]",
                    "gamma": 1.913,
                    "dMax": 5.4,
                },
            ),
            KnowledgeGraphNode(
                id="math-crush-pressure",
                name="Biomechanical Crowd Crush Pressure Index",
                category="mathematical_model",
                domain="system",
                properties={"formula": "P = max(0, (D - 3.8) * 1.6) kPa", "asphyxiationThresholdKPa": 4.5},
            ),
            KnowledgeGraphNode(
                id="math-akcelik-transit",
                name="Akçelik Transit Queue & Corridor Choke Delay",
                category="mathematical_model",
                domain="system",
                properties={"formula": "Delay = f(capacity_ratio, dwell_time, bus_flow)", "unit": "minutes"},
            ),
            KnowledgeGraphNode(
                id="math-tapovan-buffer",
                name="Tapovan Slack Absorption & Bed Deficit Model",
                category="mathematical_model",
                domain="system",
                properties={"bufferCapacityBeds": 18000, "feederFleetShuttles": 18, "diversionPercent": 35},
            ),

            # 3. AI Agents & LangChain Tools
            KnowledgeGraphNode(
                id="agent-context-simulation",
                name="LangChain Context Simulation Orchestration Agent",
                category="ai_agent",
                domain="system",
                properties={"framework": "LangChain", "mode": "tool_calling", "llm": "gpt-4o / gpt-4o-mini"},
            ),
            KnowledgeGraphNode(
                id="agent-cause-inference",
                name="Crowd Cause & Intent Inference Reasoner",
                category="ai_agent",
                domain="system",
                properties={"output": "CauseIntelligenceSummary", "confidence": "0.88+"},
            ),
            KnowledgeGraphNode(
                id="agent-tactical-planner",
                name="HITL Tactical Response Emergency Planning Engine",
                category="ai_agent",
                domain="system",
                properties={"workflow": "Human-In-The-Loop Clearance & Directives"},
            ),
            KnowledgeGraphNode(
                id="tool-simulate-crowd",
                name="tool_simulate_crowd_dynamics",
                category="ai_tool",
                domain="system",
                properties={"calls": "math-fruin-los, math-weidmann-speed, math-crush-pressure"},
            ),
            KnowledgeGraphNode(
                id="tool-simulate-transit",
                name="tool_simulate_transit_and_traffic",
                category="ai_tool",
                domain="system",
                properties={"calls": "math-akcelik-transit"},
            ),
            KnowledgeGraphNode(
                id="tool-simulate-buffer",
                name="tool_simulate_buffer_capacity",
                category="ai_tool",
                domain="system",
                properties={"calls": "math-tapovan-buffer"},
            ),
            KnowledgeGraphNode(
                id="tool-query-knowledge-graph",
                name="tool_query_knowledge_graph",
                category="ai_tool",
                domain="system",
                properties={"description": "Traces operational relationships, corridors, and sensor net"},
            ),

            # 4. Physical Sectors & Zones
            KnowledgeGraphNode(
                id="zone-ramkund",
                name="Ramkund Sacred Basin",
                category="zone",
                domain="public",
                properties={"safeCap": 12000, "surgeCap": 20000, "lat": 19.9984, "lon": 73.7915},
            ),
            KnowledgeGraphNode(
                id="zone-panchavati",
                name="Panchavati Temple Precinct",
                category="zone",
                domain="public",
                properties={"safeCap": 9000, "surgeCap": 15000, "lat": 20.0022, "lon": 73.7942},
            ),
            KnowledgeGraphNode(
                id="zone-tapovan",
                name="Tapovan Mega Staging Grounds",
                category="zone",
                domain="public",
                properties={"safeCap": 25000, "surgeCap": 35000, "bedsAvailable": 15900, "lat": 19.9880, "lon": 73.8150},
            ),
            KnowledgeGraphNode(
                id="zone-cbs",
                name="Central Bus Stand (CBS) Hub",
                category="zone",
                domain="public",
                properties={"safeCap": 8000, "surgeCap": 14000, "lat": 19.9910, "lon": 73.7820},
            ),
            KnowledgeGraphNode(
                id="zone-sanctum-hall",
                name="Sanctum Waiting Hall (Ground Floor)",
                category="zone",
                domain="private",
                properties={"safeCap": 150, "surgeCap": 250, "type": "indoor_complex"},
            ),
            KnowledgeGraphNode(
                id="zone-triage-bay",
                name="Red Triage Bay Concourse",
                category="zone",
                domain="private",
                properties={"safeCap": 120, "surgeCap": 180, "type": "hospital_triage"},
            ),

            # 5. Corridors & Transport Arterials
            KnowledgeGraphNode(
                id="corridor-road-12",
                name="Road 12 Arterial Spine",
                category="corridor",
                domain="public",
                properties={"capacityVehPerHour": 2200, "currentCongestion": 86, "emergencyCorridor": True},
            ),
            KnowledgeGraphNode(
                id="corridor-godavari-ring",
                name="Godavari Outer Ring Road Diversion Arc",
                category="corridor",
                domain="public",
                properties={"lengthKm": 4.2, "status": "active_anti_herding_route"},
            ),

            # 6. Operational Alerts
            KnowledgeGraphNode(
                id="alert-ramkund-surge",
                name="Sacred Basin Ghats Peak Choke Alert",
                category="alert",
                domain="public",
                properties={"severity": "critical", "threshold": 4.0, "unit": "ppl/m²"},
            ),
            KnowledgeGraphNode(
                id="alert-road12-choke",
                name="East Arterial Axis Congestion Hold",
                category="alert",
                domain="public",
                properties={"severity": "warning", "congestion": 88},
            ),
            KnowledgeGraphNode(
                id="alert-sanctum-indoor",
                name="Critical Indoor Congestion — Sanctum Gate",
                category="alert",
                domain="private",
                properties={"severity": "critical", "qLevel": 4},
            ),

            # 7. Frontend UI Screens & Components
            KnowledgeGraphNode(
                id="ui-operations-dashboard",
                name="Operations Dashboard View",
                category="ui_component",
                domain="system",
                properties={"file": "operations-dashboard-view.tsx", "route": "/dashboard"},
            ),
            KnowledgeGraphNode(
                id="ui-diagnostic-modal",
                name="Critical Indoor Congestion & Unified Diagnostic Modal",
                category="ui_component",
                domain="system",
                properties={"file": "unified-diagnostic-modal.tsx", "singleSourceOfTruth": True},
            ),
            KnowledgeGraphNode(
                id="ui-vantage-safety-assistant",
                name="Vantage Safety Assistant Workspace",
                category="ui_component",
                domain="system",
                properties={"file": "plan-response-modal.tsx", "powers": "LangChain Agentic Planning"},
            ),
            KnowledgeGraphNode(
                id="ui-scenario-simulation-bar",
                name="Floating Digital Twin Simulator Bar",
                category="ui_component",
                domain="system",
                properties={"file": "scenario-simulation-bar.tsx", "models": "Fruin / Weidmann / Akcelik"},
            ),
            KnowledgeGraphNode(
                id="ui-analysis-map",
                name="MapLibre Geospatial Command Map",
                category="ui_component",
                domain="system",
                properties={"file": "analysis-map.tsx", "layers": ["crowd", "traffic", "facilities", "anti_herding"]},
            ),
        ]

        raw_edges = [
            # Data Sources -> Mathematical Models & Zones
            KnowledgeGraphEdge(sourceId="src-cctv-ramkund", targetId="zone-ramkund", relationship="MONITORS"),
            KnowledgeGraphEdge(sourceId="src-cctv-ramkund", targetId="math-fruin-los", relationship="FEEDS_INTO"),
            KnowledgeGraphEdge(sourceId="src-cctv-ramkund", targetId="math-weidmann-speed", relationship="FEEDS_INTO"),
            KnowledgeGraphEdge(sourceId="src-open-meteo", targetId="math-weidmann-speed", relationship="FEEDS_INTO"),
            KnowledgeGraphEdge(sourceId="src-gtfs-transit", targetId="math-akcelik-transit", relationship="FEEDS_INTO"),
            KnowledgeGraphEdge(sourceId="src-accommodation", targetId="math-tapovan-buffer", relationship="FEEDS_INTO"),
            KnowledgeGraphEdge(sourceId="src-turnstile-net", targetId="zone-sanctum-hall", relationship="MONITORS"),
            KnowledgeGraphEdge(sourceId="src-turnstile-net", targetId="zone-triage-bay", relationship="MONITORS"),

            # Mathematical Models -> AI Tools
            KnowledgeGraphEdge(sourceId="math-fruin-los", targetId="tool-simulate-crowd", relationship="EXECUTED_BY"),
            KnowledgeGraphEdge(sourceId="math-weidmann-speed", targetId="tool-simulate-crowd", relationship="EXECUTED_BY"),
            KnowledgeGraphEdge(sourceId="math-crush-pressure", targetId="tool-simulate-crowd", relationship="EXECUTED_BY"),
            KnowledgeGraphEdge(sourceId="math-akcelik-transit", targetId="tool-simulate-transit", relationship="EXECUTED_BY"),
            KnowledgeGraphEdge(sourceId="math-tapovan-buffer", targetId="tool-simulate-buffer", relationship="EXECUTED_BY"),

            # AI Tools -> AI Agents
            KnowledgeGraphEdge(sourceId="tool-simulate-crowd", targetId="agent-context-simulation", relationship="APPLIED_BY"),
            KnowledgeGraphEdge(sourceId="tool-simulate-transit", targetId="agent-context-simulation", relationship="APPLIED_BY"),
            KnowledgeGraphEdge(sourceId="tool-simulate-buffer", targetId="agent-context-simulation", relationship="APPLIED_BY"),
            KnowledgeGraphEdge(sourceId="tool-query-knowledge-graph", targetId="agent-context-simulation", relationship="APPLIED_BY"),
            KnowledgeGraphEdge(sourceId="agent-context-simulation", targetId="agent-tactical-planner", relationship="FEEDS_INTO"),

            # Physical Connectivity
            KnowledgeGraphEdge(sourceId="zone-ramkund", targetId="corridor-godavari-ring", relationship="CONNECTED_TO"),
            KnowledgeGraphEdge(sourceId="corridor-godavari-ring", targetId="zone-tapovan", relationship="CONNECTED_TO"),
            KnowledgeGraphEdge(sourceId="zone-ramkund", targetId="corridor-road-12", relationship="CONNECTED_TO"),
            KnowledgeGraphEdge(sourceId="corridor-road-12", targetId="zone-cbs", relationship="CONNECTED_TO"),
            KnowledgeGraphEdge(sourceId="zone-ramkund", targetId="zone-panchavati", relationship="CONNECTED_TO"),

            # Zones -> Alerts
            KnowledgeGraphEdge(sourceId="zone-ramkund", targetId="alert-ramkund-surge", relationship="GENERATES"),
            KnowledgeGraphEdge(sourceId="corridor-road-12", targetId="alert-road12-choke", relationship="GENERATES"),
            KnowledgeGraphEdge(sourceId="zone-sanctum-hall", targetId="alert-sanctum-indoor", relationship="GENERATES"),

            # Alerts & Logic -> Frontend UI Components
            KnowledgeGraphEdge(sourceId="alert-ramkund-surge", targetId="ui-operations-dashboard", relationship="PRESENTED_IN"),
            KnowledgeGraphEdge(sourceId="alert-sanctum-indoor", targetId="ui-diagnostic-modal", relationship="PRESENTED_IN"),
            KnowledgeGraphEdge(sourceId="agent-tactical-planner", targetId="ui-vantage-safety-assistant", relationship="PRESENTED_IN"),
            KnowledgeGraphEdge(sourceId="agent-context-simulation", targetId="ui-scenario-simulation-bar", relationship="PRESENTED_IN"),
            KnowledgeGraphEdge(sourceId="corridor-godavari-ring", targetId="ui-analysis-map", relationship="PRESENTED_IN"),

            # Anti-Herding Mitigation
            KnowledgeGraphEdge(sourceId="math-tapovan-buffer", targetId="alert-ramkund-surge", relationship="MITIGATES"),
            KnowledgeGraphEdge(sourceId="corridor-godavari-ring", targetId="alert-ramkund-surge", relationship="MITIGATES"),
        ]

        for n in raw_nodes:
            self._nodes[n.id] = n
            self._adj[n.id] = []
            self._rev_adj[n.id] = []

        for e in raw_edges:
            self._edges.append(e)
            if e.sourceId in self._adj:
                self._adj[e.sourceId].append(e)
            if e.targetId in self._rev_adj:
                self._rev_adj[e.targetId].append(e)

        logger.info(
            "KnowledgeGraphService bootstrapped: %d nodes, %d edges.",
            len(self._nodes),
            len(self._edges),
        )

    def get_summary(self) -> KnowledgeGraphSummary:
        """Returns statistical overview and all nodes/edges in the Knowledge Graph."""
        cat_counts: Dict[str, int] = {}
        for n in self._nodes.values():
            cat_counts[n.category] = cat_counts.get(n.category, 0) + 1

        rel_counts: Dict[str, int] = {}
        for e in self._edges:
            rel_counts[e.relationship] = rel_counts.get(e.relationship, 0) + 1

        return KnowledgeGraphSummary(
            totalNodes=len(self._nodes),
            totalEdges=len(self._edges),
            categories=cat_counts,
            relationships=rel_counts,
            nodes=list(self._nodes.values()),
            edges=self._edges,
        )

    def query_entity(self, entity_id: str) -> Optional[KnowledgeGraphNode]:
        """Looks up a specific node by ID."""
        return self._nodes.get(entity_id)

    def trace_lineage(self, entity_id: str) -> Optional[KnowledgeGraphLineage]:
        """
        Traces the full end-to-end provenance lineage of an entity:
        Upstream Data Sources -> Math Models -> AI Tools -> AI Agents -> UI Components.
        """
        node = self._nodes.get(entity_id)
        if not node:
            return None

        visited_nodes: Dict[str, KnowledgeGraphNode] = {node.id: node}
        visited_edges: List[KnowledgeGraphEdge] = []
        lineage_path: List[Dict[str, Any]] = []

        # Traverse upstream (reverse edges)
        queue = deque([node.id])
        seen = {node.id}
        while queue:
            curr = queue.popleft()
            for edge in self._rev_adj.get(curr, []):
                visited_edges.append(edge)
                src_node = self._nodes.get(edge.sourceId)
                if src_node and src_node.id not in seen:
                    seen.add(src_node.id)
                    visited_nodes[src_node.id] = src_node
                    queue.append(src_node.id)
                    lineage_path.append({
                        "step": "upstream",
                        "from": src_node.id,
                        "fromName": src_node.name,
                        "category": src_node.category,
                        "relationship": edge.relationship,
                        "to": curr,
                    })

        # Traverse downstream (forward edges)
        queue = deque([node.id])
        seen_down = {node.id}
        while queue:
            curr = queue.popleft()
            for edge in self._adj.get(curr, []):
                visited_edges.append(edge)
                tgt_node = self._nodes.get(edge.targetId)
                if tgt_node and tgt_node.id not in seen_down:
                    seen_down.add(tgt_node.id)
                    visited_nodes[tgt_node.id] = tgt_node
                    queue.append(tgt_node.id)
                    lineage_path.append({
                        "step": "downstream",
                        "from": curr,
                        "relationship": edge.relationship,
                        "to": tgt_node.id,
                        "toName": tgt_node.name,
                        "category": tgt_node.category,
                    })

        return KnowledgeGraphLineage(
            targetId=node.id,
            targetName=node.name,
            targetCategory=node.category,
            lineagePath=lineage_path,
            relatedNodes=list(visited_nodes.values()),
            relatedEdges=visited_edges,
        )

    def find_mitigations_for_zone(self, zone_id: str) -> List[Dict[str, Any]]:
        """Finds all mitigation mechanisms and connected overflow staging routes for a zone."""
        mitigations: List[Dict[str, Any]] = []
        for edge in self._adj.get(zone_id, []):
            if edge.relationship == "CONNECTED_TO":
                corridor = self._nodes.get(edge.targetId)
                if corridor:
                    for c_edge in self._adj.get(corridor.id, []):
                        if c_edge.relationship == "CONNECTED_TO" and c_edge.targetId != zone_id:
                            target_zone = self._nodes.get(c_edge.targetId)
                            if target_zone:
                                mitigations.append({
                                    "corridorId": corridor.id,
                                    "corridorName": corridor.name,
                                    "targetZoneId": target_zone.id,
                                    "targetZoneName": target_zone.name,
                                    "properties": {**corridor.properties, **target_zone.properties},
                                })
        return mitigations


knowledge_graph_service = KnowledgeGraphService()
