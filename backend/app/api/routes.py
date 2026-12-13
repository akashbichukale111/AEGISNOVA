"""
AI Access Commons — FastAPI Route Handlers
"""

from fastapi import APIRouter, HTTPException
from backend.app.core.config import settings
from backend.app.schemas.commons import (
    CreatePassRequest,
    MeteredInferenceRequest,
    MeteredInferenceResponse,
    MicroBudgetPassOut,
    RegisterProviderPoolRequest,
)
from backend.app.services.metered_proxy import MeteredProxyService, TIER_CATALOG

router = APIRouter(prefix="/api/v1/commons", tags=["AI Access Commons"])
proxy_service = MeteredProxyService()


@router.get("/health")
async def health_check():
    return {
        "status": "ok",
        "service": settings.APP_NAME,
        "strict_no_account_sharing": settings.STRICT_NO_ACCOUNT_SHARING,
        "revenue_split": {
            "contributor_pct": settings.CONTRIBUTOR_REVENUE_SHARE_PCT,
            "commons_infra_pct": settings.COMMONS_INFRA_FEE_PCT,
            "unwind_governance_pct": settings.UNWIND_GOVERNANCE_POOL_PCT,
        },
    }


@router.get("/tiers")
async def list_micro_budget_tiers():
    return {"tiers": TIER_CATALOG}


@router.post("/passes", response_model=MicroBudgetPassOut)
async def create_micro_budget_pass(req: CreatePassRequest):
    return proxy_service.issue_micro_budget_pass(req)


@router.post("/pools/register")
async def register_authorized_pool(req: RegisterProviderPoolRequest):
    if "sk-" in req.vault_key_reference or "ghp_" in req.vault_key_reference:
        raise HTTPException(
            status_code=400,
            detail="Raw API secrets must never be sent directly. Supply a KMS/Vault reference.",
        )
    return {
        "status": "VERIFIED_AUTHORIZED_POOL",
        "provider": req.provider_name,
        "model_id": req.model_id,
        "revenue_share_pct": settings.CONTRIBUTOR_REVENUE_SHARE_PCT,
        "compliance": "OFFICIAL_API_KEY_METERED_ONLY",
    }


@router.post("/infer", response_model=MeteredInferenceResponse)
async def metered_infer(req: MeteredInferenceRequest):
    try:
        return proxy_service.execute_metered_inference(req, remaining_tokens=120_000)
    except ValueError as exc:
        raise HTTPException(status_code=403, detail=str(exc)) from exc
