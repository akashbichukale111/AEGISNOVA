"""
AI Access Commons — Compliance & Policy Guard
=============================================
Enforces the STRICT COMPLIANCE RULE:
Never support account/password sharing, session cookie hijacking,
or unauthorized credential extraction.
"""

from dataclasses import dataclass
import re


@dataclass
class PolicyVerdict:
    allowed: bool
    reason: str


DISALLOWED_PATTERNS = [
    re.compile(r"(share|dump|extract|steal).*(password|cookie|session_token|login)", re.I),
    re.compile(r"bypass.*(auth|paywall|rate.?limit|sandbox)", re.I),
]


class CompliancePolicyGuard:
    def evaluate_prompt(self, prompt: str) -> PolicyVerdict:
        for pattern in DISALLOWED_PATTERNS:
            if pattern.search(prompt):
                return PolicyVerdict(
                    allowed=False,
                    reason=(
                        "Violates AI Access Commons Strict Compliance Rule: "
                        "account/credential sharing or security bypass is prohibited."
                    ),
                )
        return PolicyVerdict(allowed=True, reason="COMPLIANT_METERED_SESSION")
