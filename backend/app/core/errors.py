class EntityNotFound(LookupError):
    pass


class StateConflict(RuntimeError):
    pass


class PersistenceUnavailable(RuntimeError):
    def __init__(self, operation: str, cause: Exception) -> None:
        super().__init__(f"Persistence unavailable during {operation}")
        self.__cause__ = cause


class UpstreamUnavailable(RuntimeError):
    pass
