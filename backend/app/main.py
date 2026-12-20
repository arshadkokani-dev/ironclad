import time
from fastapi import FastAPI
from app.guards.egress_guard import evaluate_egress_tool, evaluate_financial_tool
from app.guards.sql_guard import evaluate_sql_query
from app.schemas import AuthorizeRequest, AuthorizeResponse, Verdict

app = FastAPI(
    title="IRONCLAD — Security Before Execution",
    description="Deterministic <5ms Zero-Trust Policy Firewall for AI Agent Tool Calls",
    version="0.1.0",
)


@app.get("/health")
def health_check() -> dict[str, str]:
    return {"status": "ok", "service": "ironclad-policy-engine"}


@app.post("/v1/authorize-action", response_model=AuthorizeResponse)
def authorize_action(request: AuthorizeRequest) -> AuthorizeResponse:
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
        # Zero-Trust Default Deny: any unknown tool is blocked automatically
        verdict = Verdict.DENY
        reason_code = "UNREGISTERED_TOOL_DENIED"
        detail = f"Tool '{request.tool_name}' is not registered in IRONCLAD policy."

    latency_ms = round((time.perf_counter_ns() - start_ns) / 1_000_000, 3)

    return AuthorizeResponse(
        verdict=verdict,
        reason_code=reason_code,
        detail=detail,
        approval_token=approval_token,
        latency_ms=latency_ms,
    )