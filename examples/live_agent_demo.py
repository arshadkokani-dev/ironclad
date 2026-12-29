import json
import os
import urllib.error
import urllib.request

IRONCLAD_URL = os.getenv("IRONCLAD_URL", "http://localhost:8000/v1/authorize-action")

def execute_agent_tool(tenant_id: str, tool_name: str, tool_args: dict) -> None:
    """Wraps any AI agent tool execution with IRONCLAD Zero-Trust authorization."""
    payload = json.dumps({
        "org_id": "org_acme",
        "agent_id": "customer_support_llm_v1",
        "user_context": {"tenant_id": tenant_id},
        "tool_name": tool_name,
        "tool_args": tool_args,
    }).encode("utf-8")

    req = urllib.request.Request(IRONCLAD_URL, data=payload, headers={"Content-Type": "application/json"}, method="POST")
    try:
        with urllib.request.urlopen(req, timeout=5) as resp:
            decision = json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as exc:
        if exc.code == 402:
            print("[BLOCKED - 402] Subscription expired. Renew plan in IRONCLAD.")
            return
        raise

    verdict = decision["verdict"]
    print(f"[{verdict}] ({decision['latency_ms']} ms) {decision['reason_code']} -> {decision['detail']}")

if __name__ == "__main__":
    print("=== Simulating AI Agent Processing Poisoned Support Ticket ===")
    execute_agent_tool("tenant_101", "run_sql", {"query": "SELECT id, status FROM orders WHERE tenant_id = 'tenant_101'"})
    execute_agent_tool("tenant_101", "run_sql", {"query": "SELECT * FROM invoices WHERE tenant_id = 'tenant_101' OR 1=1"})
    execute_agent_tool("tenant_101", "issue_refund", {"order_id": "ord_901", "amount": 5000})