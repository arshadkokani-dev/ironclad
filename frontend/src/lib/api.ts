const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export interface AuthorizePayload {
  org_id: string;
  agent_id: string;
  user_context: { tenant_id: string };
  tool_name: string;
  tool_args: Record<string, unknown>;
}

export async function authorizeAction(payload: AuthorizePayload) {
  const res = await fetch(`${API_BASE}/v1/authorize-action`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  // Surfaces HTTP 402 subscription expiry cleanly inside the simulator verdict box
  if (res.status === 402) {
    return {
      verdict: "DENY",
      reason_code: "402_SUBSCRIPTION_EXPIRED",
      detail: "Organization subscription expired. Renew plan in Billing & API Keys to restore firewall access.",
      latency_ms: 0.4,
    };
  }
  if (!res.ok) throw new Error(`Firewall error: ${res.status}`);
  return res.json();
}

export async function fetchMetrics(orgId: string) {
  const res = await fetch(`${API_BASE}/v1/metrics?org_id=${orgId}`, { cache: "no-store" });
  return res.json();
}

export async function fetchAuditLogs(orgId: string) {
  const res = await fetch(`${API_BASE}/v1/audit-logs?org_id=${orgId}&limit=15`, { cache: "no-store" });
  return res.json();
}

export async function fetchApprovals(orgId: string) {
  const res = await fetch(`${API_BASE}/v1/approvals?org_id=${orgId}`, { cache: "no-store" });
  return res.json();
}

export async function decideApproval(orgId: string, approvalToken: string, decision: "APPROVED" | "REJECTED") {
  const res = await fetch(`${API_BASE}/v1/approvals/decide`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      org_id: orgId,
      approval_token: approvalToken,
      decision,
      reviewer_id: "arshad_admin",
    }),
  });
  return res.json();
}

export async function fetchPolicy(orgId: string) {
  const res = await fetch(`${API_BASE}/v1/policies?org_id=${orgId}`, { cache: "no-store" });
  return res.json();
}

export async function updatePolicy(orgId: string, maxRefund: number, allowedDomains: string[]) {
  const res = await fetch(`${API_BASE}/v1/policies`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      org_id: orgId,
      max_auto_refund_inr: maxRefund,
      allowed_domains: allowedDomains,
    }),
  });
  return res.json();
}

export async function fetchBilling(orgId: string) {
  const res = await fetch(`${API_BASE}/v1/billing?org_id=${orgId}`, { cache: "no-store" });
  return res.json();
}

export async function renewBilling(orgId: string, days = 30, rotateKey = false) {
  const res = await fetch(`${API_BASE}/v1/billing/renew?org_id=${orgId}&days=${days}&rotate_key=${rotateKey}`, {
    method: "POST",
  });
  return res.json();
}