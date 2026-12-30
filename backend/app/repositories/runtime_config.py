from typing import Any, Dict, Protocol, Tuple

from app.schemas.runtime_config import RuntimeOperationalConfig


class RuntimeConfigUnavailable(RuntimeError):
    """Raised when an event has no validated runtime configuration."""


class RuntimeConfigConflict(RuntimeError):
    """Raised when an update is based on a stale configuration version."""


class RuntimeConfigRepository(Protocol):
    def get(self, organization_id: str, event_id: str) -> RuntimeOperationalConfig: ...

    def update(
        self,
        organization_id: str,
        event_id: str,
        config: RuntimeOperationalConfig,
        expected_version: int,
    ) -> RuntimeOperationalConfig: ...


class InMemoryRuntimeConfigRepository:
    """Deterministic repository used by unit tests and explicit local composition."""

    def __init__(self) -> None:
        self._documents: Dict[Tuple[str, str], RuntimeOperationalConfig] = {}

    def create(
        self,
        organization_id: str,
        event_id: str,
        config: RuntimeOperationalConfig,
    ) -> RuntimeOperationalConfig:
        key = (organization_id, event_id)
        if key in self._documents:
            raise RuntimeConfigConflict("runtime configuration already exists")
        stored = config.model_copy(deep=True)
        self._documents[key] = stored
        return stored.model_copy(deep=True)

    def get(self, organization_id: str, event_id: str) -> RuntimeOperationalConfig:
        config = self._documents.get((organization_id, event_id))
        if config is None:
            raise RuntimeConfigUnavailable(
                f"runtime configuration unavailable for {organization_id}/{event_id}"
            )
        return config.model_copy(deep=True)

    def update(
        self,
        organization_id: str,
        event_id: str,
        config: RuntimeOperationalConfig,
        expected_version: int,
    ) -> RuntimeOperationalConfig:
        current = self.get(organization_id, event_id)
        if current.version != expected_version:
            raise RuntimeConfigConflict(
                f"expected version {expected_version}, found {current.version}"
            )
        updated = config.model_copy(update={"version": expected_version + 1}, deep=True)
        self._documents[(organization_id, event_id)] = updated
        return updated.model_copy(deep=True)


class SupabaseRuntimeConfigRepository:
    """Supabase adapter with atomic compare-and-set version updates."""

    def __init__(self, client: Any) -> None:
        self._client = client

    @staticmethod
    def _key(event_id: str) -> str:
        return f"runtime_config:{event_id}"

    def _require_client(self) -> Any:
        if self._client is None:
            raise RuntimeConfigUnavailable("Supabase client is unavailable")
        return self._client

    def _organization_uuid(self, organization_id: str) -> str:
        client = self._require_client()
        slug = organization_id.strip().lower()
        response = (
            client.table("organizations")
            .select("id")
            .eq("slug", slug)
            .limit(1)
            .execute()
        )
        if not response.data:
            raise RuntimeConfigUnavailable(f"organization '{slug}' was not found")
        return response.data[0]["id"]

    def get(self, organization_id: str, event_id: str) -> RuntimeOperationalConfig:
        client = self._require_client()
        organization_uuid = self._organization_uuid(organization_id)
        response = (
            client.table("system_settings")
            .select("value,version")
            .eq("organization_id", organization_uuid)
            .eq("key", self._key(event_id))
            .limit(1)
            .execute()
        )
        if not response.data:
            raise RuntimeConfigUnavailable(
                f"runtime configuration unavailable for {organization_id}/{event_id}"
            )
        row = response.data[0]
        payload = dict(row["value"])
        payload["version"] = row["version"]
        return RuntimeOperationalConfig.model_validate(payload)

    def update(
        self,
        organization_id: str,
        event_id: str,
        config: RuntimeOperationalConfig,
        expected_version: int,
    ) -> RuntimeOperationalConfig:
        client = self._require_client()
        organization_uuid = self._organization_uuid(organization_id)
        next_version = expected_version + 1
        value = config.model_dump(exclude={"version"}, mode="json")
        response = (
            client.table("system_settings")
            .update({"value": value, "version": next_version})
            .eq("organization_id", organization_uuid)
            .eq("key", self._key(event_id))
            .eq("version", expected_version)
            .execute()
        )
        if not response.data:
            raise RuntimeConfigConflict(
                f"runtime configuration version {expected_version} is stale"
            )
        payload = dict(response.data[0]["value"])
        payload["version"] = response.data[0]["version"]
        return RuntimeOperationalConfig.model_validate(payload)
