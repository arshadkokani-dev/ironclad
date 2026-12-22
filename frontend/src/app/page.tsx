"use client";

import { useCallback, useEffect, useState } from "react";
import { Shield } from "lucide-react";
import KpiRibbon from "@/components/KpiRibbon";
import AttackSimulator from "@/components/AttackSimulator";
import AuditAndApprovals from "@/components/AuditAndApprovals";
import { fetchApprovals, fetchAuditLogs, fetchMetrics } from "@/lib/api";

const ORG_ID = "org_acme";

export default function IroncladControlPlane() {
  const [metrics, setMetrics] = useState({
    total_calls: 0,
    blocked_attempts: 0,
    pending_approvals: 0,
    avg_latency_ms: 1.42,
    policy_uptime: "99.99%",
  });
  const [logs, setLogs] = useState<any[]>([]);
  const [approvals, setApprovals] = useState<any[]>([]);

  const refreshAll = useCallback(async () => {
    try {
      const [m, l, a] = await Promise.all([
        fetchMetrics(ORG_ID),
        fetchAuditLogs(ORG_ID),
        fetchApprovals(ORG_ID),
      ]);
      setMetrics(m);
      setLogs(l);
      setApprovals(a);
    } catch (err) {
      console.error("Failed to fetch IRONCLAD telemetry:", err);
    }
  }, []);

  useEffect(() => {
    refreshAll();
  }, [refreshAll]);

  return (
    <div className="min-h-screen bg-[#0B0C0E] text-zinc-100">
      {/* Top Executive Navigation Bar */}
      <header className="border-b border-[#22252A] bg-[#121417]/90 backdrop-blur sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-[#D95D24]/15 border border-[#D95D24]/40 flex items-center justify-center">
              <Shield className="w-5 h-5 text-[#D95D24]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold tracking-wider text-base text-white">IRONCLAD</span>
                <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-[#1C1F24] text-zinc-400 border border-[#2A2E35]">
                  v0.3.0
                </span>
              </div>
              <p className="text-[11px] text-zinc-400">Security Before Execution</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs font-mono text-zinc-400 bg-[#0B0C0E] px-3 py-1.5 rounded-lg border border-[#22252A]">
              org: <strong className="text-zinc-200">{ORG_ID}</strong>
            </span>
            <span className="flex items-center gap-2 text-xs font-mono px-3 py-1.5 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              FIREWALL ACTIVE
            </span>
          </div>
        </div>
      </header>

      {/* Main Command Workspace */}
      <main className="max-w-7xl mx-auto px-6 py-6 space-y-6">
        <KpiRibbon metrics={metrics} />
        <AttackSimulator orgId={ORG_ID} onActionExecuted={refreshAll} />
        <AuditAndApprovals
          orgId={ORG_ID}
          logs={logs}
          approvals={approvals}
          onDecisionComplete={refreshAll}
        />
      </main>
    </div>
  );
}