"""
UNWIND Governance Engine (Shared Authority Core)
==============================================
Provides scoped, time-bound, decaying warrants for AI Access Commons
and AEGISNOVA autonomous engineering runs. Prevents unauthorized
credential sharing and enforces deterministic action accountability.
"""

from dataclasses import dataclass
from datetime import datetime, timedelta, timezone
import hashlib
import uuid


@dataclass
class GovernanceWarrant:
    warrant_id: str
    subject_id: str
    scope: str
    max_tokens: int
    remaining_tokens: int
    expires_at: datetime
    revoked: bool = False


class UnwindGovernanceEngine:
    def __init__(self) -> None:
        self._warrants: dict[str, GovernanceWarrant] = {}

    def issue_warrant(
        self, subject_id: str, scope: str, max_tokens: int, ttl_hours: int
    ) -> GovernanceWarrant:
        warrant_id = f"unwind-{uuid.uuid4().hex[:12]}"
        warrant = GovernanceWarrant(
            warrant_id=warrant_id,
            subject_id=subject_id,
            scope=scope,
            max_tokens=max_tokens,
            remaining_tokens=max_tokens,
            expires_at=datetime.now(timezone.utc) + timedelta(hours=ttl_hours),
        )
        self._warrants[warrant_id] = warrant
        return warrant

    def verify_and_debit(self, warrant_id: str, tokens_needed: int) -> bool:
        warrant = self._warrants.get(warrant_id)
        if not warrant or warrant.revoked:
            return False
        if datetime.now(timezone.utc) > warrant.expires_at:
            return False
        if warrant.remaining_tokens < tokens_needed:
            return False
        warrant.remaining_tokens -= tokens_needed
        return True

    def revoke_warrant(self, warrant_id: str) -> None:
        if warrant_id in self._warrants:
            self._warrants[warrant_id].revoked = True

    @staticmethod
    def compute_lineage_hash(payload: str) -> str:
        return hashlib.sha256(payload.encode("utf-8")).hexdigest()
