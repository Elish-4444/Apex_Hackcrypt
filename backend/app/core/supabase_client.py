import logging
from typing import Optional
from supabase import create_client, Client
from app.config import settings

logger = logging.getLogger(__name__)

_supabase_client: Optional[Client] = None

def init_supabase_client() -> Optional[Client]:
    global _supabase_client
    if settings.SUPABASE_URL and settings.SUPABASE_SERVICE_ROLE_KEY:
        try:
            _supabase_client = create_client(
                supabase_url=settings.SUPABASE_URL,
                supabase_key=settings.SUPABASE_SERVICE_ROLE_KEY,
            )
            logger.info("Supabase client successfully initialized.")
        except Exception as e:
            logger.warning(f"Failed to connect to Supabase: {e}")
            _supabase_client = None
    else:
        logger.info("Supabase credentials not configured in environment. Running in repository-contract mode.")
        _supabase_client = None
    return _supabase_client

def get_supabase_client() -> Optional[Client]:
    global _supabase_client
    if _supabase_client is None:
        init_supabase_client()
    return _supabase_client
