"""
AI Access Commons — Core Configuration
======================================
Environment-driven configuration for the FastAPI metered proxy,
PostgreSQL ledger, Redis session quota store, and UNWIND governance bridge.
"""

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    APP_NAME: str = "AI Access Commons (Powered by AEGISNOVA)"
    APP_ENV: str = "local"
    DEBUG: bool = True

    # Database & Cache
    DATABASE_URL: str = "postgresql+asyncpg://commons:commons_dev@postgres:5432/ai_access_commons"
    REDIS_URL: str = "redis://redis:6379/0"

    # Security & Compliance
    JWT_SECRET_KEY: str = "change_me_in_production_use_32_char_secret"
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 120
    STRICT_NO_ACCOUNT_SHARING: bool = True

    # Revenue Share Split (Transparent Commons Economics)
    CONTRIBUTOR_REVENUE_SHARE_PCT: float = 82.0
    COMMONS_INFRA_FEE_PCT: float = 10.0
    UNWIND_GOVERNANCE_POOL_PCT: float = 8.0

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")


settings = Settings()
