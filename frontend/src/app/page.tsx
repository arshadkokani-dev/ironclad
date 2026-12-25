"use client";

import { useCallback, useEffect, useState } from "react";
import Sidebar from "@/components/Sidebar";
import KpiRibbon from "@/components/KpiRibbon";
import AttackSimulator from "@/components/AttackSimulator";
import AuditAndApprovals from "@/components/AuditAndApprovals";
import PolicyControls from "@/components/PolicyControls";
import { fetchApprovals, fetchAuditLogs, fetchMetrics } from "@/lib/api";

const ORG_ID = "org_acme";

export default function IroncladControlPlane() {
  const [activeSection, setActiveSection] = useState("overview");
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

  function handleNavigate(sectionId: string) {
    setActiveSection(sectionId);
    const el = document.getElementById(sectionId);
    if (el) el.scrollIntoView({ behavior: "smooth" });
  }

  return (
    <div className="min-h-screen bg-[#0B0C0E] text-zinc-100 flex">
      <Sidebar
        activeSection={activeSection}
        onSelectSection={handleNavigate}
        pendingCount={approvals.length}
      />

      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="border-b border-[#22252A] bg-[#121417]/90 backdrop-blur sticky top-0 z-10 h-16 px-6 flex items-center justify-between">
          <div>
            <h1 className="text-sm font-semibold text-zinc-100">Zero-Trust AI Agent Control Plane</h1>
            <p className="text-[11px] text-zinc-500">Deterministic runtime firewall for tool-augmented LLMs</p>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs font-mono text-zinc-400 bg-[#0B0C0E] px-3 py-1.5 rounded-lg border border-[#22252A]">
              org: <strong className="text-zinc-200">{ORG_ID}</strong>
            </span>
            <span className="flex items-center gap-2 text-xs font-mono px-3 py-1.5 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              ONLINE
            </span>
          </div>
        </header>

        {/* Workspace Sections */}
        <main className="max-w-6xl w-full mx-auto px-6 py-6 space-y-6">
          <section id="overview">
            <KpiRibbon metrics={metrics} />
          </section>

          <section id="simulator">
            <AttackSimulator orgId={ORG_ID} onActionExecuted={refreshAll} />
          </section>

          <section id="audit">
            <div id="approvals">
              <AuditAndApprovals
                orgId={ORG_ID}
                logs={logs}
                approvals={approvals}
                onDecisionComplete={refreshAll}
              />
            </div>
          </section>

          <section id="policies">
            <PolicyControls orgId={ORG_ID} />
          </section>
        </main>
      </div>
    </div>
  );
}