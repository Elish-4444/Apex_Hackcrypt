from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field


class KnowledgeGraphNode(BaseModel):
    id: str = Field(..., description="Unique entity identifier")
    name: str = Field(..., description="Human-readable entity name")
    category: str = Field(
        ...,
        description="Entity category: data_source, mathematical_model, ai_agent, ai_tool, zone, corridor, sensor, resource, alert, ui_component",
    )
    domain: str = Field(default="public", description="Domain: public, private, or system")
    properties: Dict[str, Any] = Field(default_factory=dict, description="Metadata and telemetry attributes")


class KnowledgeGraphEdge(BaseModel):
    sourceId: str = Field(..., description="Source node identifier")
    targetId: str = Field(..., description="Target node identifier")
    relationship: str = Field(
        ...,
        description="Relationship type: FEEDS_INTO, MONITORED_BY, EVALUATED_BY, EXECUTED_BY, GENERATES, MITIGATES, CONNECTED_TO, PRESENTED_IN, ASSIGNED_TO",
    )
    properties: Dict[str, Any] = Field(default_factory=dict, description="Edge metadata or weight")


class KnowledgeGraphLineage(BaseModel):
    targetId: str
    targetName: str
    targetCategory: str
    lineagePath: List[Dict[str, Any]] = Field(
        ..., description="Trace path from raw Data Source -> Math Model -> AI Agent -> API Endpoint -> UI Component"
    )
    relatedNodes: List[KnowledgeGraphNode]
    relatedEdges: List[KnowledgeGraphEdge]


class KnowledgeGraphSummary(BaseModel):
    totalNodes: int
    totalEdges: int
    categories: Dict[str, int]
    relationships: Dict[str, int]
    nodes: List[KnowledgeGraphNode]
    edges: List[KnowledgeGraphEdge]
