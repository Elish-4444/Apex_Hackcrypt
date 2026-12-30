import pytest
from app.services.resources.service import ResourceDispatchService
from app.core.audit import audit_ledger
from app.core.errors import PersistenceUnavailable
from app.repositories.operations import InMemoryOperationsRepository

def test_resource_dispatch_lifecycle():
    service = ResourceDispatchService(repository=resource_repository())
    resources = service.get_resources()
    assert len(resources) > 0
    res_id = resources[0]["id"]

    # Dispatch to staged
    updated = service.dispatch_resource(
        resource_id=res_id,
        status="staged",
        assigned_zone_id="zone-tapovan",
        assigned_zone_name="Tapovan Holding Ground"
    )
    assert updated["status"] == "staged"
    assert updated["assignedZoneId"] == "zone-tapovan"

    # Dispatch to en_route
    updated2 = service.dispatch_resource(resource_id=res_id, status="en_route")
    assert updated2["status"] == "en_route"

    # Audit ledger has valid chain
    assert audit_ledger.verify_chain_integrity() is True

def test_resource_invalid_status_raises_value_error():
    service = ResourceDispatchService(repository=resource_repository())
    resources = service.get_resources()
    res_id = resources[0]["id"]

    with pytest.raises(ValueError) as excinfo:
        service.dispatch_resource(resource_id=res_id, status="flying_patrol")
    assert "Invalid resource status" in str(excinfo.value)

def test_resource_not_found_raises_key_error():
    service = ResourceDispatchService(repository=resource_repository())
    with pytest.raises(KeyError):
        service.dispatch_resource(resource_id="non-existent-res-xyz", status="active")


def resource_repository():
    return InMemoryOperationsRepository(resources=[{
        "id": "RES-1",
        "callsign": "Unit-1",
        "agency": "police",
        "status": "active",
        "assignedZoneId": "zone-ramkund",
    }])


class FailingResourceRepository(InMemoryOperationsRepository):
    def update_resource(self, public_id, changes):
        raise PersistenceUnavailable("update_resource", RuntimeError("offline"))


def test_failed_resource_write_is_not_reported_as_success():
    repository = FailingResourceRepository(
        resources=[{"id": "RES-1", "status": "staged", "callsign": "Unit-1"}]
    )
    service = ResourceDispatchService(repository=repository, audit=audit_ledger)

    with pytest.raises(PersistenceUnavailable):
        service.dispatch_resource("RES-1", status="en_route")
