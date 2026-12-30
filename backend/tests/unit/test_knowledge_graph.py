import pytest
from app.services.knowledge_graph.service import knowledge_graph_service


def test_knowledge_graph_summary():
    summary = knowledge_graph_service.get_summary()
    assert summary.totalNodes >= 20
    assert summary.totalEdges >= 20
    assert "data_source" in summary.categories
    assert "mathematical_model" in summary.categories
    assert "ai_agent" in summary.categories
    assert "zone" in summary.categories
    assert "ui_component" in summary.categories


def test_knowledge_graph_lineage_trace():
    lineage = knowledge_graph_service.trace_lineage("alert-ramkund-surge")
    assert lineage is not None
    assert lineage.targetId == "alert-ramkund-surge"
    # Should trace to physical zone and upstream mathematical models/sources
    related_ids = [n.id for n in lineage.relatedNodes]
    assert "zone-ramkund" in related_ids
    assert "ui-operations-dashboard" in related_ids


def test_knowledge_graph_mitigations():
    mitigations = knowledge_graph_service.find_mitigations_for_zone("zone-ramkund")
    assert len(mitigations) > 0
    # Ramkund connects to Tapovan via Godavari Ring Road
    targets = [m["targetZoneId"] for m in mitigations]
    assert "zone-tapovan" in targets or "zone-cbs" in targets
