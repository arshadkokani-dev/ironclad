"use client";

import { ShieldCheck, ShieldAlert, Clock, Activity } from "lucide-react";

interface MetricsData {
  total_calls: number;
  blocked_attempts: number;
  pending_approvals: number;
  avg_latency_ms: number;
  policy_uptime: string;
}

export default function KpiRibbon({ metrics }: { metrics: MetricsData }) {
  const cards = [
    {
      label: "Protected Tool Calls",
      value: metrics.total_calls.toLocaleString(),
      subtext: `${metrics.pending_approvals} pending human sign-off`,
      icon: ShieldCheck,
      accent: "text-[#D95D24] bg-[#D95D24]/10 border-[#D95D24]/30",
    },
    {
      label: "Blocked Attempts",
      value: metrics.blocked_attempts.toLocaleString(),
      subtext: "Indirect injections & leaks stopped",
      icon: ShieldAlert,
      accent: "text-rose-400 bg-rose-500/10 border-rose-500/30",
    },
    {
      label: "Avg Decision Time",
      value: `${metrics.avg_latency_ms} ms`,
      subtext: metrics.avg_latency_ms < 5 ? "✓ Within <5ms SLA target" : "⚠ Above 5ms target",
      icon: Clock,
      accent: "text-emerald-400 bg-emerald-500/10 border-emerald-500/30",
    },
    {
      label: "Policy Engine Uptime",
      value: metrics.policy_uptime,
      subtext: "Deterministic AST & HMAC active",
      icon: Activity,
      accent: "text-[#D95D24] bg-[#D95D24]/10 border-[#D95D24]/30",
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.label}
            className="rounded-xl bg-[#121417] border border-[#22252A] p-5 flex items-start justify-between hover:border-[#D95D24]/50 transition-colors"
          >
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-zinc-400">{card.label}</p>
              <p className="mt-2 text-2xl font-bold text-zinc-100 font-mono">{card.value}</p>
              <p className="mt-1 text-xs text-zinc-500">{card.subtext}</p>
            </div>
            <div className={`p-2.5 rounded-lg border ${card.accent}`}>
              <Icon className="w-5 h-5" />
            </div>
          </div>
        );
      })}
    </div>
  );
}