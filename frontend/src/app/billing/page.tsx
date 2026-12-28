"use client";
import { useCallback, useEffect, useState } from "react";
import { CreditCard, KeyRound, RefreshCw, ShieldOff } from "lucide-react";
import Sidebar from "@/components/Sidebar";
import { fetchBilling, renewBilling } from "@/lib/api";

export default function BillingPage() {
  const [billing, setBilling] = useState<any>(null);

  const load = useCallback(async () => {
    const data = await fetchBilling("org_acme");
    setBilling(data);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function handleAction(days: number, rotateKey = false) {
    await renewBilling("org_acme", days, rotateKey);
    load();
  }

  return (
    <div className="min-h-screen bg-[#0B0C0E] text-zinc-100 flex">
      <Sidebar />
      <main className="flex-1 max-w-5xl mx-auto px-6 py-6 space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-lg font-semibold">Subscription, Quota & API Keys</h1>
          {billing && (
            <span
              className={`text-xs font-mono px-3 py-1 rounded-full border ${
                billing.is_active
                  ? "text-emerald-400 bg-emerald-500/10 border-emerald-500/30"
                  : "text-rose-400 bg-rose-500/10 border-rose-500/30"
              }`}
            >
              {billing.is_active ? "SUBSCRIPTION ACTIVE" : "402 EXPIRED — FIREWALL LOCKED"}
            </span>
          )}
        </div>

        {billing && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-xl bg-[#121417] border border-[#22252A] p-5 space-y-4">
              <div className="flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-[#D95D24]" />
                <h2 className="text-sm font-semibold">Organization Gateway Key</h2>
              </div>
              <div className="bg-[#0B0C0E] border border-[#22252A] rounded-lg p-3 font-mono text-xs text-zinc-200 break-all">
                {billing.api_key}
              </div>
              <button
                onClick={() => handleAction(30, true)}
                className="px-4 py-2 rounded-lg bg-[#1A1D22] hover:bg-[#D95D24] text-xs font-semibold flex items-center gap-1.5 border border-[#2A2E35] transition-colors cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Rotate API Key
              </button>
            </div>

            <div className="rounded-xl bg-[#121417] border border-[#22252A] p-5 space-y-4">
              <div className="flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-[#D95D24]" />
                <h2 className="text-sm font-semibold">Plan: {billing.plan_tier}</h2>
              </div>
              <p className="text-xs font-mono text-zinc-400">
                Usage: <strong className="text-zinc-100">{billing.used_calls}</strong> / {billing.monthly_quota.toLocaleString()} calls
              </p>
              <p className="text-xs font-mono text-zinc-400">
                Expires: {new Date(billing.plan_expires_at).toLocaleDateString()}
              </p>
              <div className="flex gap-2 pt-1">
                <button
                  onClick={() => handleAction(30, false)}
                  className="px-4 py-2 rounded-lg bg-[#D95D24] hover:bg-[#EA6A30] text-white text-xs font-semibold cursor-pointer"
                >
                  Renew +30 Days (₹4,999/mo)
                </button>
                <button
                  onClick={() => handleAction(-1, false)}
                  className="px-3 py-2 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <ShieldOff className="w-3.5 h-3.5" /> Simulate Expiry
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}