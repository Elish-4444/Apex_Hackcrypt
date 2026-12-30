import logging
from typing import Optional, TypeVar
from langchain_openai import ChatOpenAI
from langchain_core.messages import BaseMessage, SystemMessage, HumanMessage
from pydantic import BaseModel, ValidationError
from app.config import Settings, settings
from app.schemas.ai import AIDiagnostics, AIResult

logger = logging.getLogger(__name__)
StructuredT = TypeVar("StructuredT", bound=BaseModel)

class TacticalLLMClient:
    """
    Tactical LangChain-orchestrated LLM Engine for Vantage.
    Connects LangChain to OpenAI using validated deployment settings.
    Guarantees Cognitive Ergonomics and strict L2 Autonomy boundaries.
    """

    def __init__(self, config: Settings = settings):
        self._settings = config
        self._llm: Optional[ChatOpenAI] = None
        self._init_llm()

    def _init_llm(self):
        if self._settings.OPENAI_API_KEY:
            try:
                llm_kwargs = {
                    "api_key": self._settings.OPENAI_API_KEY,
                    "model": self._settings.OPENAI_CHAT_MODEL,
                    "temperature": self._settings.OPENAI_TEMPERATURE,
                    "timeout": self._settings.OPENAI_TIMEOUT_SECONDS,
                    "max_retries": self._settings.OPENAI_MAX_RETRIES,
                }
                if self._settings.OPENAI_BASE_URL:
                    llm_kwargs["base_url"] = str(self._settings.OPENAI_BASE_URL)

                self._llm = ChatOpenAI(**llm_kwargs)
                logger.info(
                    "LangChain ChatOpenAI initialized with model: %s (base_url: %s)",
                    self._settings.OPENAI_CHAT_MODEL,
                    self._settings.OPENAI_BASE_URL or "default",
                )
            except Exception as e:
                logger.error(f"Failed to initialize LangChain ChatOpenAI: {e}")
                self._llm = None
        else:
            logger.warning("OPENAI_API_KEY not configured. LangChain ChatOpenAI unavailable.")
            self._llm = None

    def get_llm(self) -> Optional[ChatOpenAI]:
        if self._llm is None and self._settings.OPENAI_API_KEY:
            self._init_llm()
        return self._llm

    async def ainvoke_structured(
        self,
        messages: list[BaseMessage],
        schema: type[StructuredT],
    ) -> AIResult[StructuredT]:
        llm = self.get_llm()
        if llm is None:
            return AIResult(
                status="unavailable",
                diagnostics=AIDiagnostics(
                    code="llm_unavailable",
                    message="The configured language model is unavailable",
                    retryable=True,
                ),
            )
        try:
            raw = await llm.with_structured_output(schema).ainvoke(messages)
            data = raw if isinstance(raw, schema) else schema.model_validate(raw)
            return AIResult(status="available", data=data)
        except (ValidationError, TypeError, ValueError) as error:
            return AIResult(
                status="invalid_output",
                diagnostics=AIDiagnostics(
                    code="llm_invalid_output",
                    message=str(error),
                    retryable=False,
                ),
            )
        except Exception as error:
            logger.error("Structured LangChain invocation failed: %s", error)
            return AIResult(
                status="unavailable",
                diagnostics=AIDiagnostics(
                    code="llm_unavailable",
                    message=str(error),
                    retryable=True,
                ),
            )

    async def ainvoke(
        self,
        system_prompt: str,
        user_prompt: str,
    ) -> str:
        """
        Asynchronously invokes OpenAI via LangChain with system and human prompts.
        """
        llm = self.get_llm()
        if not llm:
            raise RuntimeError("LangChain ChatOpenAI client is not configured or missing API key.")

        messages = [
            SystemMessage(content=system_prompt),
            HumanMessage(content=user_prompt)
        ]
        try:
            response = await llm.ainvoke(messages)
            return response.content if isinstance(response.content, str) else str(response.content)
        except Exception as e:
            logger.error(f"LangChain ainvoke call failed: {e}")
            raise e

    def invoke(
        self,
        system_prompt: str,
        user_prompt: str,
    ) -> str:
        """
        Synchronously invokes OpenAI via LangChain.
        """
        llm = self.get_llm()
        if not llm:
            raise RuntimeError("LangChain ChatOpenAI client is not configured or missing API key.")

        messages = [
            SystemMessage(content=system_prompt),
            HumanMessage(content=user_prompt)
        ]
        try:
            response = llm.invoke(messages)
            return response.content if isinstance(response.content, str) else str(response.content)
        except Exception as e:
            logger.error(f"LangChain invoke call failed: {e}")
            raise e

llm_client = TacticalLLMClient()
