"""
AI Access Commons — FastAPI Application Entrypoint
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from backend.app.api.routes import router as commons_router
from backend.app.core.config import settings

app = FastAPI(
    title=settings.APP_NAME,
    version="1.0.0",
    description=(
        "Responsible pay-per-use AI marketplace powered by authorized pooled API capacity, "
        "isolated sessions, and AEGISNOVA UNWIND Governance."
    ),
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(commons_router)


@app.get("/")
async def root():
    return {
        "platform": "AI Access Commons + AEGISNOVA",
        "compliance_rule": "NO_ACCOUNT_SHARING_AUTHORIZED_METERED_API_ONLY",
        "docs": "/docs",
    }
