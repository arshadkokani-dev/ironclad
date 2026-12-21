import re
from typing import Any

# Deterministic regex patterns for common PII and secret formats
EMAIL_PATTERN = re.compile(r"[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+")
SECRET_KEY_PATTERN = re.compile(
    r"\b(sk-[a-zA-Z0-9_-]{16,}|ghp_[a-zA-Z0-9]{20,}|AKIA[0-9A-Z]{16}|Bearer\s+[a-zA-Z0-9._-]+)\b"
)
# Word boundaries ensure phone regex does not match digits embedded inside API keys or UUIDs
PHONE_PATTERN = re.compile(r"(?<!\w)(\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}(?!\w)")
SENSITIVE_FIELD_NAMES = {"password", "secret", "token", "api_key", "authorization", "credit_card", "ssn"}

def redact_string(value: str) -> str:
    """Scrubs API keys first, then emails and phone numbers from any string."""
    scrubbed = SECRET_KEY_PATTERN.sub("[REDACTED_SECRET]", value)
    scrubbed = EMAIL_PATTERN.sub("[REDACTED_EMAIL]", scrubbed)
    scrubbed = PHONE_PATTERN.sub("[REDACTED_PHONE]", scrubbed)
    return scrubbed

def redact_payload(data: Any, parent_key: str = "") -> Any:
    """
    Recursively walks dicts and lists to redact sensitive keys and PII values
    before writing telemetry to PostgreSQL.
    """
    if parent_key.lower() in SENSITIVE_FIELD_NAMES:
        return "[REDACTED_FIELD]"

    if isinstance(data, dict):
        return {k: redact_payload(v, parent_key=k) for k, v in data.items()}
    if isinstance(data, list):
        return [redact_payload(item, parent_key=parent_key) for item in data]
    if isinstance(data, str):
        return redact_string(data)
    return data