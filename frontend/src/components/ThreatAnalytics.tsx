"use client";

import { BarChart3 } from "lucide-react";

export default function ThreatAnalytics({ logs }: { logs: any[] }) {
  const total = logs.length || 1;
  const allowCount = logs.filter((l) => l.verdict === "ALLOW").length;
  const denyCount = logs.filter((l) => l.verdict === "DENY").length;
  const pendingCount = logs.filter((l) => l.verdict === "PENDING_HUMAN_APPROVAL").length;

  const bars = [
    { label: "Allowed Actions", count: allowCount, pct: Math.round((allowCount / total) * 100), color: "bg-emerald-500" },
    { label: "Blocked Injections", count: denyCount, pct: Math.round((denyCount / total) * 100), color: "bg-rose-500" },
    { label: "Pending Sign-Off", count: pendingCount, pct: Math.round((pendingCount / total) * 100), color: "bg-amber-500" },
  ];

  // Count attacks per tool
  const toolCounts: Record<string, number> = {};
  logs.forEach((l) => {
    toolCounts[l.tool_name] = (toolCounts[l.tool_name] || 0) + 1;
  });

  return (
    <div className="rounded-xl bg-[#121417] border border-[#22252A] p-5 space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <BarChart3 className="w-4 h-4 text-[#D95D24]" />
          <h2 className="text-base font-semibold text-zinc-100">Threat & Verdict Telemetry</h2>
        </div>
        <span className="text-xs font-mono text-zinc-500">Live Window ({logs.length} events)</span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Verdict Distribution Bars */}
        <div className="space-y-3">
          {bars.map((b) => (
            <div key={b.label} className="space-y-1">
              <div className="flex justify-between text-xs font-mono">
                <span className="text-zinc-300">{b.label}</span>
                <span className="text-zinc-400">
                  {b.count} ({logs.length === 0 ? 0 : b.pct}%)
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-[#0B0C0E] overflow-hidden border border-[#22252A]">
                <div
                  className={`h-full ${b.color} transition-all duration-300`}
                  style={{ width: `${logs.length === 0 ? 0 : b.pct}%` }}
                />
              </div>
            </div>
          ))}
        </div>

        {/* Tool Interception Breakdown */}
        <div className="rounded-lg bg-[#0B0C0E] border border-[#22252A] p-3.5 space-y-2">
          <p className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">Intercepted Tools</p>
          {Object.keys(toolCounts).length === 0 ? (
            <p className="text-xs text-zinc-500 pt-2">Run an attack simulation to populate tool telemetry.</p>
          ) : (
            <div className="space-y-1.5 font-mono text-xs">
              {Object.entries(toolCounts).map(([tool, count]) => (
                <div key={tool} className="flex items-center justify-between text-zinc-300">
                  <span>{tool}</span>
                  <span className="px-2 py-0.5 rounded bg-[#121417] text-[#D95D24] border border-[#22252A]">
                    {count} calls
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}