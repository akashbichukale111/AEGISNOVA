"""
AI Access Commons — Pydantic API Schemas
"""

from datetime import datetime
from typing import Literal, Optional
from pydantic import BaseModel, Field


PassTier = Literal["HOUR_PASS_20", "DAY_PASS_30", "WEEK_DEV_99"]


class CreatePassRequest(BaseModel):
    user_id: str = Field(..., min_length=3, max_length=64)
    tier_name: PassTier


class MicroBudgetPassOut(BaseModel):
    id: str
    user_id: str
    tier_name: str
    amount_inr: float
    token_quota: int
    tokens_used: int
    status: str
    isolated_session_id: str
    unwind_warrant_id: str
    expires_at: datetime
    compliance_note: str = "ISOLATED_SESSION_API_PROXY_ONLY"


class RegisterProviderPoolRequest(BaseModel):
    contributor_id: str = Field(..., min_length=3, max_length=64)
    provider_name: Literal["NVIDIA_NIM", "NEBIUS", "OPENAI_API", "ANTHROPIC_API", "TAVILY_API"]
    model_id: str = Field(..., min_length=2, max_length=128)
    vault_key_reference: str = Field(..., description="KMS/Vault key handle. Raw keys are rejected.")
    available_credits_inr: float = Field(..., gt=0, le=50000)
    rate_limit_rpm: int = Field(default=60, ge=1, le=1000)


class MeteredInferenceRequest(BaseModel):
    pass_id: str
    isolated_session_id: str
    model_id: str
    prompt: str = Field(..., min_length=1, max_length=16000)
    enable_aegisnova_sandbox: bool = False


class MeteredInferenceResponse(BaseModel):
    ledger_id: str
    model_id: str
    response_text: str
    prompt_tokens: int
    completion_tokens: int
    cost_inr: float
    contributor_share_inr: float
    remaining_tokens: int
    governance_warrant_id: str
    governance_decision_hash: str
    session_isolation: str = "VERIFIED_EPHEMERAL_CONTEXT"
    sandbox_verified: Optional[bool] = None
