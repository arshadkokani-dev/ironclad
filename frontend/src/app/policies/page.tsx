"use client";
import Sidebar from "@/components/Sidebar";
import PolicyControls from "@/components/PolicyControls";

export default function PoliciesPage() {
  return (
    <div className="min-h-screen bg-[#0B0C0E] text-zinc-100 flex">
      <Sidebar />
      <main className="flex-1 max-w-6xl mx-auto px-6 py-6 space-y-6">
        <h1 className="text-lg font-semibold">Deterministic Policy Configuration</h1>
        <PolicyControls orgId="org_acme" />
      </main>
    </div>
  );
}