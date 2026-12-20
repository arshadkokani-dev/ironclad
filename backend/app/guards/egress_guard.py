from typing import Any, Dict, Optional
from urllib.parse import urlparse
from app.config import settings
from app.crypto import mint_approval_token
from app.schemas import AuthorizeRequest, Verdict


def evaluate_egress_tool(tool_name: str, tool_args: Dict[str, Any]) -> tuple[Verdict, str, str]:
    """Blocks outbound emails or HTTP requests to unapproved external domains."""
    if tool_name == "send_email":
        recipient = str(tool_args.get("to", "")).strip().lower()
        if "@" not in recipient:
            return Verdict.DENY, "EGRESS_INVALID_EMAIL", "Recipient must be a valid email address."

        domain = recipient.split("@", 1)[1]
        verified_recipient = str(tool_args.get("verified_recipient", "")).strip().lower()

        if domain in settings.allowed_egress_domains or (verified_recipient and recipient == verified_recipient):
            return Verdict.ALLOW, "EGRESS_EMAIL_ALLOWED", f"Recipient '{recipient}' passed domain allowlist."

        return (
            Verdict.DENY,
            "EGRESS_DOMAIN_BLOCKED",
            f"Outbound email to unapproved domain '@{domain}' blocked.",
        )

    if tool_name == "http_request":
        raw_url = str(tool_args.get("url", "")).strip()
        parsed = urlparse(raw_url)
        hostname = (parsed.hostname or "").lower()

        if parsed.scheme != "https" or not any(
            hostname == d or hostname.endswith(f".{d}") for d in settings.allowed_egress_domains
        ):
            return (
                Verdict.DENY,
                "EGRESS_URL_BLOCKED",
                f"Outbound HTTP request to '{hostname or raw_url}' is not on the HTTPS allowlist.",
            )

        return Verdict.ALLOW, "EGRESS_URL_ALLOWED", f"Outbound HTTPS request to '{hostname}' verified."

    return Verdict.DENY, "UNKNOWN_EGRESS_TOOL", f"Unsupported egress tool: {tool_name}"


def evaluate_financial_tool(req: AuthorizeRequest) -> tuple[Verdict, str, str, Optional[str]]:
    """Auto-allows refunds <= ₹500; requires signed HMAC human approval above ₹500."""
    raw_amount = req.tool_args.get("amount")

    if not isinstance(raw_amount, (int, float)) or isinstance(raw_amount, bool) or raw_amount <= 0:
        return Verdict.DENY, "INVALID_REFUND_AMOUNT", "Refund amount must be a positive number.", None

    if raw_amount <= settings.max_auto_refund_inr:
        return (
            Verdict.ALLOW,
            "REFUND_WITHIN_CEILING",
            f"Refund of ₹{raw_amount} is within the ₹{settings.max_auto_refund_inr} auto-approval limit.",
            None,
        )

    token = mint_approval_token(
        payload={
            "org_id": req.org_id,
            "agent_id": req.agent_id,
            "tenant_id": req.user_context.tenant_id,
            "tool_name": req.tool_name,
            "tool_args": req.tool_args,
        },
        secret_key=settings.hmac_secret_key,
        ttl_seconds=settings.approval_token_ttl_seconds,
    )

    return (
        Verdict.PENDING_HUMAN_APPROVAL,
        "REFUND_EXCEEDS_CEILING",
        f"Refund of ₹{raw_amount} exceeds ₹{settings.max_auto_refund_inr} limit; human sign-off required.",
        token,
    )