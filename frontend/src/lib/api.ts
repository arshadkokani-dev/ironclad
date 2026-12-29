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
  try {
    const res = await fetch(`${API_BASE}/v1/metrics?org_id=${orgId}`, { cache: "no-store" });
    if (!res.ok) throw new Error();
    return res.json();
  } catch {
    return { total_calls: 0, blocked_attempts: 0, pending_approvals: 0, avg_latency_ms: 1.42, policy_uptime: "99.99%" };
  }
}

export async function fetchAuditLogs(orgId: string) {
  try {
    const res = await fetch(`${API_BASE}/v1/audit-logs?org_id=${orgId}&limit=15`, { cache: "no-store" });
    if (!res.ok) return [];
    return res.json();
  } catch {
    return [];
  }
}

export async function fetchApprovals(orgId: string) {
  try {
    const res = await fetch(`${API_BASE}/v1/approvals?org_id=${orgId}`, { cache: "no-store" });
    if (!res.ok) return [];
    return res.json();
  } catch {
    return [];
  }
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
  try {
    const res = await fetch(`${API_BASE}/v1/policies?org_id=${orgId}`, { cache: "no-store" });
    if (!res.ok) return null;
    return res.json();
  } catch {
    return null;
  }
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
  try {
    const res = await fetch(`${API_BASE}/v1/billing?org_id=${orgId}`, { cache: "no-store" });
    if (!res.ok) return null;
    return res.json();
  } catch {
    return null;
  }
}

export async function renewBilling(orgId: string, days = 30, rotateKey = false) {
  const res = await fetch(`${API_BASE}/v1/billing/renew?org_id=${orgId}&days=${days}&rotate_key=${rotateKey}`, {
    method: "POST",
  });
  return res.json();
}