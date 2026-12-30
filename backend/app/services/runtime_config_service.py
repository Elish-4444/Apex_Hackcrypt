from app.config import Settings, settings
from app.core.supabase_client import get_supabase_client
from app.repositories.runtime_config import (
    RuntimeConfigRepository,
    SupabaseRuntimeConfigRepository,
)
from app.schemas.runtime_config import RuntimeOperationalConfig


class RuntimeConfigService:
    def __init__(self, repository: RuntimeConfigRepository, config: Settings = settings) -> None:
        self._repository = repository
        self._settings = config

    def get(self) -> RuntimeOperationalConfig:
        return self._repository.get(
            self._settings.VANTAGE_ORGANIZATION_PUBLIC_ID,
            self._settings.VANTAGE_EVENT_PUBLIC_ID,
        )

    def update(
        self,
        config: RuntimeOperationalConfig,
        expected_version: int,
    ) -> RuntimeOperationalConfig:
        return self._repository.update(
            self._settings.VANTAGE_ORGANIZATION_PUBLIC_ID,
            self._settings.VANTAGE_EVENT_PUBLIC_ID,
            config,
            expected_version,
        )


runtime_config_service = RuntimeConfigService(
    SupabaseRuntimeConfigRepository(get_supabase_client())
)
