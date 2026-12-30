from fastapi import APIRouter, HTTPException
from typing import Dict, Any, List

from app.schemas.knowledge_graph import (
    KnowledgeGraphLineage,
    KnowledgeGraphNode,
    KnowledgeGraphSummary,
)
from app.services.knowledge_graph.service import knowledge_graph_service

router = APIRouter(prefix="/knowledge-graph", tags=["Knowledge Graph"])


@router.get("/summary", response_model=KnowledgeGraphSummary)
def get_knowledge_graph_summary():
    """Returns the full knowledge graph topology, mapping Data Sources -> Math Models -> AI Agents -> UI."""
    return knowledge_graph_service.get_summary()


@router.get("/nodes/{node_id}", response_model=KnowledgeGraphNode)
def get_knowledge_graph_node(node_id: str):
    """Retrieves metadata and properties for an entity in the Knowledge Graph."""
    node = knowledge_graph_service.query_entity(node_id)
    if not node:
        raise HTTPException(status_code=404, detail=f"Entity '{node_id}' not found in Knowledge Graph")
    return node


@router.get("/trace/{node_id}", response_model=KnowledgeGraphLineage)
def trace_entity_lineage(node_id: str):
    """
    Traces complete provenance lineage for an entity:
    Raw Data Sources -> Physics/Math Models -> AI Tools -> Operational Alerts -> UI Presentation.
    """
    lineage = knowledge_graph_service.trace_lineage(node_id)
    if not lineage:
        raise HTTPException(status_code=404, detail=f"Entity '{node_id}' not found in Knowledge Graph")
    return lineage


@router.get("/mitigations/{zone_id}", response_model=List[Dict[str, Any]])
def get_zone_mitigations(zone_id: str):
    """Queries topological connections and anti-herding staging routes for a specific zone."""
    return knowledge_graph_service.find_mitigations_for_zone(zone_id)
