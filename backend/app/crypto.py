import base64
import hashlib
import hmac
import json
import time
from typing import Any, Dict, Optional


def mint_approval_token(payload: Dict[str, Any], secret_key: str, ttl_seconds: int = 900) -> str:
    """
    Creates a tamper-proof 'base64_payload.hex_signature' token using HMAC-SHA256.
    If an attacker alters even 1 character of the amount or tenant_id, verification fails.
    """
    enriched_payload = {
        **payload,
        "exp": int(time.time()) + ttl_seconds,
    }
    # sort_keys=True guarantees identical JSON bytes every time
    canonical_bytes = json.dumps(enriched_payload, sort_keys=True, separators=(",", ":")).encode("utf-8")
    encoded_payload = base64.urlsafe_b64encode(canonical_bytes).decode("utf-8")

    signature = hmac.new(
        secret_key.encode("utf-8"),
        encoded_payload.encode("utf-8"),
        hashlib.sha256,
    ).hexdigest()

    return f"{encoded_payload}.{signature}"


def verify_approval_token(token: str, secret_key: str) -> Optional[Dict[str, Any]]:
    """
    Verifies token integrity in constant time (stopping timing side-channel attacks)
    and ensures the token has not expired.
    """
    try:
        encoded_payload, provided_sig = token.split(".", 1)
    except ValueError:
        return None

    expected_sig = hmac.new(
        secret_key.encode("utf-8"),
        encoded_payload.encode("utf-8"),
        hashlib.sha256,
    ).hexdigest()

    # Constant-time comparison prevents attackers from guessing characters by timing responses
    if not hmac.compare_digest(provided_sig, expected_sig):
        return None

    try:
        raw_json = base64.urlsafe_b64decode(encoded_payload.encode("utf-8")).decode("utf-8")
        data = json.loads(raw_json)
    except Exception:
        return None

    if data.get("exp", 0) < int(time.time()):
        return None

    return data