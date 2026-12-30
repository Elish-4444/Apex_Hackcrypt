import pytest

from app.config import Settings
from app.core.llm_client import TacticalLLMClient
from app.schemas.ai import SituationAnalysis


class InvalidStructuredRunnable:
    async def ainvoke(self, messages):
        return "not-json"


class InvalidStructuredLLM:
    def with_structured_output(self, schema):
        return InvalidStructuredRunnable()


@pytest.mark.asyncio
async def test_missing_llm_returns_unavailable_without_invented_data():
    client = TacticalLLMClient(
        Settings(_env_file=None, OPENAI_API_KEY=None)
    )

    result = await client.ainvoke_structured([], SituationAnalysis)

    assert result.status == "unavailable"
    assert result.data is None
    assert result.diagnostics.code == "llm_unavailable"


@pytest.mark.asyncio
async def test_invalid_structured_output_is_not_converted_to_prose():
    client = TacticalLLMClient(
        Settings(_env_file=None, OPENAI_API_KEY=None)
    )
    client._llm = InvalidStructuredLLM()

    result = await client.ainvoke_structured([], SituationAnalysis)

    assert result.status == "invalid_output"
    assert result.data is None
