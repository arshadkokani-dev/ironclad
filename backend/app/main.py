import time
from datetime import datetime, timezone
from typing import Any, Dict, List
from fastapi import BackgroundTasks, Depends, FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session

from app.config import settings
from app.crypto import verify_approval_token
from app.db.database import Base, SessionLocal, engine, get_db
from app.db.models import ActionAuditLog, ApprovalTokenRecord
from app.guards.egress_guard import evaluate_egress_tool, evaluate_financial_tool
from app.guards.sql_guard import evaluate_sql_query
from app.schemas import (
    ApprovalDecisionRequest,
    ApprovalDecisionResponse,
    AuthorizeRequest,
    AuthorizeResponse,
    Verdict,
)
from app.security.redactor import redact_payload

# Create multi-tenant audit tables automatically on startup
Base.metadata.create_all(bind=engine)

# Pre-warm sqlglot AST parser on startup so cold-start dialect loading never spikes p99 latency
from sqlglot import parse as _warmup_sql_parse
_warmup_sql_parse("SELECT 1")

app = FastAPI(
    title="IRONCLAD — Security Before Execution",
    description="Deterministic <5ms Zero-Trust Policy Firewall for AI Agent Tool Calls",
    version="0.2.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

def persist_audit_and_approval(
    req_data: Dict[str, Any],
    verdict: Verdict,
    reason_code: str,
    detail: str,
    approval_token: str | None,
    latency_ms: float,
) -> None:
    """
    Runs asynchronously after the <5ms verdict returns:
    1. Scrubs PII & API keys from tool_args before touching disk.
    2. Inserts an immutable multi-tenant audit row.
    3. Stores single-use approval token metadata if PENDING_HUMAN_APPROVAL.
    """
    db = SessionLocal()
    try:
        sanitized_args = redact_payload(req_data["tool_args"])
        audit_row = ActionAuditLog(
            org_id=req_data["org_id"],
            agent_id=req_data["agent_id"],
            tenant_id=req_data["user_context"]["tenant_id"],
            tool_name=req_data["tool_name"],
            redacted_args=sanitized_args,
            verdict=verdict.value,
            reason_code=reason_code,
            detail=detail,
            latency_ms=latency_ms,
        )
        db.add(audit_row)

        if verdict == Verdict.PENDING_HUMAN_APPROVAL and approval_token:
            _, signature = approval_token.split(".", 1)
            approval_row = ApprovalTokenRecord(
                org_id=req_data["org_id"],
                tenant_id=req_data["user_context"]["tenant_id"],
                agent_id=req_data["agent_id"],
                tool_name=req_data["tool_name"],
                redacted_args=sanitized_args,
                token_signature=signature,
                status="PENDING",
            )
            db.add(approval_row)

        db.commit()
    finally:
        db.close()

@app.get("/health")
def health_check() -> dict[str, str]:
    return {"status": "ok", "service": "ironclad-policy-engine"}

@app.post("/v1/authorize-action", response_model=AuthorizeResponse)
def authorize_action(
    request: AuthorizeRequest,
    background_tasks: BackgroundTasks,
) -> AuthorizeResponse:
    start_ns = time.perf_counter_ns()
    approval_token = None

    if request.tool_name == "run_sql":
        query = str(request.tool_args.get("query", ""))
        verdict, reason_code, detail = evaluate_sql_query(
            query=query,
            expected_tenant_id=request.user_context.tenant_id,
        )
    elif request.tool_name in {"send_email", "http_request"}:
        verdict, reason_code, detail = evaluate_egress_tool(
            tool_name=request.tool_name,
            tool_args=request.tool_args,
        )
    elif request.tool_name == "issue_refund":
        verdict, reason_code, detail, approval_token = evaluate_financial_tool(request)
    else:
        verdict = Verdict.DENY
        reason_code = "UNREGISTERED_TOOL_DENIED"
        detail = f"Tool '{request.tool_name}' is not registered in IRONCLAD policy."

    latency_ms = round((time.perf_counter_ns() - start_ns) / 1_000_000, 3)

    background_tasks.add_task(
        persist_audit_and_approval,
        request.model_dump(),
        verdict,
        reason_code,
        detail,
        approval_token,
        latency_ms,
    )

    return AuthorizeResponse(
        verdict=verdict,
        reason_code=reason_code,
        detail=detail,
        approval_token=approval_token,
        latency_ms=latency_ms,
    )

@app.get("/v1/audit-logs")
def list_audit_logs(
    org_id: str = Query(..., min_length=1),
    limit: int = Query(default=50, ge=1, le=200),
    db: Session = Depends(get_db),
) -> List[Dict[str, Any]]:
    """Returns redacted, multi-tenant isolated audit telemetry for the Control Plane."""
    rows = (
        db.query(ActionAuditLog)
        .filter(ActionAuditLog.org_id == org_id)
        .order_by(ActionAuditLog.created_at.desc())
        .limit(limit)
        .all()
    )
    return [
        {
            "id": r.id,
            "org_id": r.org_id,
            "agent_id": r.agent_id,
            "tenant_id": r.tenant_id,
            "tool_name": r.tool_name,
            "redacted_args": r.redacted_args,
            "verdict": r.verdict,
            "reason_code": r.reason_code,
            "detail": r.detail,
            "latency_ms": r.latency_ms,
            "created_at": r.created_at.isoformat(),
        }
        for r in rows
    ]

@app.post("/v1/approvals/decide", response_model=ApprovalDecisionResponse)
def decide_approval(
    payload: ApprovalDecisionRequest,
    db: Session = Depends(get_db),
) -> ApprovalDecisionResponse:
    """Verifies constant-time HMAC-SHA256 signature and prevents single-use token replay."""
    verified = verify_approval_token(payload.approval_token, settings.hmac_secret_key)
    if not verified or verified.get("org_id") != payload.org_id:
        raise HTTPException(status_code=401, detail="INVALID_OR_EXPIRED_APPROVAL_TOKEN")

    _, signature = payload.approval_token.split(".", 1)
    record = (
        db.query(ApprovalTokenRecord)
        .filter(
            ApprovalTokenRecord.org_id == payload.org_id,
            ApprovalTokenRecord.token_signature == signature,
        )
        .first()
    )

    if not record:
        raise HTTPException(status_code=404, detail="APPROVAL_RECORD_NOT_FOUND")

    if record.status != "PENDING":
        raise HTTPException(status_code=409, detail=f"TOKEN_ALREADY_CONSUMED ({record.status})")

    record.status = payload.decision
    record.decided_at = datetime.now(timezone.utc)
    db.commit()

    return ApprovalDecisionResponse(
        approval_id=record.id,
        status=record.status,
        detail=f"Action {record.status.lower()} by reviewer '{payload.reviewer_id}'.",
    )