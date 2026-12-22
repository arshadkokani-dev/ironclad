"use client";

import { Check, X, Lock, Terminal } from "lucide-react";
import { decideApproval } from "@/lib/api";

interface Props {
  orgId: string;
  logs: any[];
  approvals: any[];
  onDecisionComplete: () => void;
}

export default function AuditAndApprovals({ orgId, logs, approvals, onDecisionComplete }: Props) {
  async function handleDecision(token: string, decision: "APPROVED" | "REJECTED") {
    await decideApproval(orgId, token, decision);
    onDecisionComplete();
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      {/* Left 2 Columns: Real-Time Tool-Call Audit Stream */}
      <div className="lg:col-span-2 rounded-xl bg-[#121417] border border-[#22252A] p-5">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Terminal className="w-4 h-4 text-[#D95D24]" />
            <h2 className="text-base font-semibold text-zinc-100">Live Tool-Call Audit Stream</h2>
          </div>
          <span className="text-xs text-zinc-500 font-mono">PII & Secrets Auto-Redacted</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#22252A] text-zinc-400 uppercase tracking-wider">
                <th className="pb-2.5">Agent / Tool</th>
                <th className="pb-2.5">Tenant</th>
                <th className="pb-2.5">Verdict</th>
                <th className="pb-2.5">Reason Code</th>
                <th className="pb-2.5 text-right">Latency</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1C1F24] font-mono">
              {logs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-zinc-500 font-sans">
                    No tool calls intercepted yet. Click an attack button above to test IRONCLAD live!
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log.id} className="hover:bg-[#171A1F] transition-colors">
                    <td className="py-3 pr-2">
                      <div className="text-zinc-200 font-semibold">{log.tool_name}</div>
                      <div className="text-[11px] text-zinc-500">{log.agent_id}</div>
                    </td>
                    <td className="py-3 text-zinc-400">{log.tenant_id}</td>
                    <td className="py-3">
                      <span
                        className={`px-2 py-0.5 rounded text-[11px] font-semibold border ${
                          log.verdict === "ALLOW"
                            ? "text-emerald-400 bg-emerald-500/10 border-emerald-500/30"
                            : log.verdict === "DENY"
                            ? "text-rose-400 bg-rose-500/10 border-rose-500/30"
                            : "text-amber-400 bg-amber-500/10 border-amber-500/30"
                        }`}
                      >
                        {log.verdict}
                      </span>
                    </td>
                    <td className="py-3 text-zinc-300">{log.reason_code}</td>
                    <td className="py-3 text-right text-emerald-400">{log.latency_ms} ms</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Right Column: Human-in-the-Loop HMAC Approval Queue */}
      <div className="rounded-xl bg-[#121417] border border-[#22252A] p-5 flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Lock className="w-4 h-4 text-[#D95D24]" />
              <h2 className="text-base font-semibold text-zinc-100">Pending Approvals</h2>
            </div>
            <span className="px-2 py-0.5 text-xs font-mono rounded-full bg-[#D95D24]/15 text-[#D95D24] border border-[#D95D24]/30">
              {approvals.length}
            </span>
          </div>

          <div className="space-y-3">
            {approvals.length === 0 ? (
              <p className="text-xs text-zinc-500 py-8 text-center">
                No high-risk actions awaiting sign-off. Trigger the ₹5,000 refund simulation to test HMAC sign-off.
              </p>
            ) : (
              approvals.map((item) => (
                <div
                  key={item.id}
                  className="rounded-lg bg-[#0B0C0E] border border-[#22252A] p-3.5 space-y-2.5"
                >
                  <div className="flex items-center justify-between text-xs font-mono">
                    <span className="text-amber-400 font-semibold">{item.tool_name}</span>
                    <span className="text-zinc-500">{item.tenant_id}</span>
                  </div>
                  <pre className="text-[11px] font-mono text-zinc-300 bg-[#121417] p-2 rounded overflow-x-auto">
                    {JSON.stringify(item.redacted_args, null, 2)}
                  </pre>
                  <div className="flex gap-2 pt-1">
                    <button
                      onClick={() => handleDecision(item.approval_token, "APPROVED")}
                      className="flex-1 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" /> Approve
                    </button>
                    <button
                      onClick={() => handleDecision(item.approval_token, "REJECTED")}
                      className="flex-1 py-1.5 rounded bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" /> Reject
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}