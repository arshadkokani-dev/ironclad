"use client";
import { useCallback, useEffect, useState } from "react";
import Sidebar from "@/components/Sidebar";
import AttackSimulator from "@/components/AttackSimulator";
import AuditAndApprovals from "@/components/AuditAndApprovals";
import { fetchApprovals, fetchAuditLogs } from "@/lib/api";

export default function SimulatorPage() {
  const [logs, setLogs] = useState<any[]>([]);
  const [approvals, setApprovals] = useState<any[]>([]);
  const refresh = useCallback(async () => {
    const [l, a] = await Promise.all([fetchAuditLogs("org_acme"), fetchApprovals("org_acme")]);
    setLogs(l);
    setApprovals(a);
  }, []);
  useEffect(() => { refresh(); }, [refresh]);

  return (
    <div className="min-h-screen bg-[#0B0C0E] text-zinc-100 flex">
      <Sidebar pendingCount={approvals.length} />
      <main className="flex-1 max-w-6xl mx-auto px-6 py-6 space-y-6">
        <h1 className="text-lg font-semibold">Red-Team Indirect Prompt-Injection Lab</h1>
        <AttackSimulator orgId="org_acme" onActionExecuted={refresh} />
        <AuditAndApprovals orgId="org_acme" logs={logs} approvals={approvals} onDecisionComplete={refresh} />
      </main>
    </div>
  );
}