"""
AI Access Commons — SQLAlchemy ORM Models
=========================================
Tracks micro-budget passes (₹20/hr, ₹30/day), provider-authorized API key pools,
isolated user sessions, metered token usage, and transparent revenue-share payouts.
STRICT COMPLIANCE: Never stores consumer account credentials or passwords.
"""

from datetime import datetime, timezone
from sqlalchemy import Boolean, DateTime, Float, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column
from backend.app.core.database import Base


class MicroBudgetPass(Base):
    __tablename__ = "micro_budget_passes"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    user_id: Mapped[str] = mapped_column(String(64), index=True)
    tier_name: Mapped[str] = mapped_column(String(64))  # e.g., "HOUR_PASS_20", "DAY_PASS_30"
    amount_inr: Mapped[float] = mapped_column(Float)
    token_quota: Mapped[int] = mapped_column(Integer)
    tokens_used: Mapped[int] = mapped_column(Integer, default=0)
    status: Mapped[str] = mapped_column(String(32), default="ACTIVE")  # ACTIVE | EXPIRED | DEPLETED
    isolated_session_id: Mapped[str] = mapped_column(String(128), unique=True)
    unwind_warrant_id: Mapped[str] = mapped_column(String(128))
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )


class AuthorizedProviderPool(Base):
    __tablename__ = "authorized_provider_pools"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    contributor_id: Mapped[str] = mapped_column(String(64), index=True)
    provider_name: Mapped[str] = mapped_column(String(64))  # e.g., "NVIDIA_NIM", "NEBIUS", "OPENAI_API"
    model_id: Mapped[str] = mapped_column(String(128))
    authorization_type: Mapped[str] = mapped_column(String(64), default="OFFICIAL_API_KEY_METERED")
    encrypted_key_ref: Mapped[str] = mapped_column(String(256))  # Vault/KMS reference only, never raw key
    rate_limit_rpm: Mapped[int] = mapped_column(Integer, default=60)
    available_credits_inr: Mapped[float] = mapped_column(Float, default=0.0)
    earned_revenue_inr: Mapped[float] = mapped_column(Float, default=0.0)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    compliance_verified: Mapped[bool] = mapped_column(Boolean, default=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )


class MeteredUsageLedger(Base):
    __tablename__ = "metered_usage_ledger"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    pass_id: Mapped[str] = mapped_column(ForeignKey("micro_budget_passes.id"), index=True)
    pool_id: Mapped[str] = mapped_column(ForeignKey("authorized_provider_pools.id"), index=True)
    isolated_session_id: Mapped[str] = mapped_column(String(128), index=True)
    model_id: Mapped[str] = mapped_column(String(128))
    prompt_tokens: Mapped[int] = mapped_column(Integer)
    completion_tokens: Mapped[int] = mapped_column(Integer)
    cost_inr: Mapped[float] = mapped_column(Float)
    contributor_share_inr: Mapped[float] = mapped_column(Float)
    governance_decision_hash: Mapped[str] = mapped_column(String(128))
    status: Mapped[str] = mapped_column(String(32), default="COMPLETED")
    error_redacted: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )
