"""
Structured Audit Logger with Redaction
======================================
Records governance, metered usage, and sandbox events without exposing secrets.
"""

from datetime import datetime, timezone
import json
import re


SECRET_PATTERN = re.compile(r"(sk-[a-zA-Z0-9]{12,}|ghp_[a-zA-Z0-9]{12,}|tvly-[a-zA-Z0-9\-]{12,})")


def redact_secrets(text: str) -> str:
    return SECRET_PATTERN.sub("[REDACTED_SECRET]", text)


def log_governance_event(event_type: str, actor: str, details: dict) -> str:
    record = {
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "event_type": event_type,
        "actor": actor,
        "details": json.loads(redact_secrets(json.dumps(details))),
    }
    return json.dumps(record)
