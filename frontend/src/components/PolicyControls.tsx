"use client";

import { useEffect, useState } from "react";
import { Sliders, Save } from "lucide-react";
import { fetchPolicy, updatePolicy } from "@/lib/api";

export default function PolicyControls({ orgId }: { orgId: string }) {
  const [ceiling, setCeiling] = useState<number>(500);
  const [domainsText, setDomainsText] = useState<string>("company.com");
  const [savedMsg, setSavedMsg] = useState<string>("");

  useEffect(() => {
    fetchPolicy(orgId).then((data) => {
      if (data?.max_auto_refund_inr !== undefined) setCeiling(data.max_auto_refund_inr);
      if (Array.isArray(data?.allowed_domains)) setDomainsText(data.allowed_domains.join(", "));
    });
  }, [orgId]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const domains = domainsText.split(",").map((d) => d.trim()).filter(Boolean);
    await updatePolicy(orgId, Number(ceiling), domains);
    setSavedMsg("Live rules updated!");
    setTimeout(() => setSavedMsg(""), 2500);
  }

  return (
    <form onSubmit={handleSave} className="rounded-xl bg-[#121417] border border-[#22252A] p-5 space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Sliders className="w-4 h-4 text-[#D95D24]" />
          <h2 className="text-base font-semibold text-zinc-100">Deterministic Policy Control Center</h2>
        </div>
        {savedMsg && <span className="text-xs font-mono text-emerald-400">{savedMsg}</span>}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
        <div>
          <label className="block text-xs text-zinc-400 mb-1.5">Auto-Approve Refund Ceiling (₹ INR)</label>
          <input
            type="number"
            value={ceiling}
            onChange={(e) => setCeiling(Number(e.target.value))}
            className="w-full bg-[#0B0C0E] border border-[#22252A] rounded-lg px-3 py-2 text-xs font-mono text-zinc-100 focus:outline-none focus:border-[#D95D24]"
          />
        </div>

        <div>
          <label className="block text-xs text-zinc-400 mb-1.5">Allowed Egress Domains (comma-separated)</label>
          <input
            type="text"
            value={domainsText}
            onChange={(e) => setDomainsText(e.target.value)}
            className="w-full bg-[#0B0C0E] border border-[#22252A] rounded-lg px-3 py-2 text-xs font-mono text-zinc-100 focus:outline-none focus:border-[#D95D24]"
          />
        </div>

        <button
          type="submit"
          className="px-4 py-2 rounded-lg bg-[#D95D24] hover:bg-[#EA6A30] text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Save className="w-3.5 h-3.5" /> Save Deterministic Policy
        </button>
      </div>
    </form>
  );
}