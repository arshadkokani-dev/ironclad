"use client";

import { Shield, LayoutDashboard, Flame, Terminal, Lock, Sliders } from "lucide-react";

interface SidebarProps {
  activeSection: string;
  onSelectSection: (id: string) => void;
  pendingCount: number;
}

export default function Sidebar({ activeSection, onSelectSection, pendingCount }: SidebarProps) {
  const navItems = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "simulator", label: "Red-Team Lab", icon: Flame },
    { id: "audit", label: "Audit Logs", icon: Terminal },
    { id: "approvals", label: "Approvals", icon: Lock, badge: pendingCount },
    { id: "policies", label: "Policies", icon: Sliders },
  ];

  return (
    <aside className="hidden md:flex md:w-60 md:flex-col border-r border-[#22252A] bg-[#0E1013] min-h-screen p-4 justify-between">
      <div className="space-y-6">
        {/* Brand Identity */}
        <div className="flex items-center gap-3 px-2 pt-1">
          <div className="w-9 h-9 rounded-lg bg-[#D95D24]/15 border border-[#D95D24]/40 flex items-center justify-center">
            <Shield className="w-5 h-5 text-[#D95D24]" />
          </div>
          <div>
            <div className="font-bold tracking-wider text-sm text-white">IRONCLAD</div>
            <p className="text-[11px] text-zinc-400">Security Before Execution</p>
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onSelectSection(item.id)}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                  isActive
                    ? "bg-[#D95D24]/15 text-[#D95D24] border border-[#D95D24]/30"
                    : "text-zinc-400 hover:text-zinc-100 hover:bg-[#171A1F]"
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="w-4 h-4" />
                  {item.label}
                </span>
                {item.badge !== undefined && item.badge > 0 && (
                  <span className="px-1.5 py-0.5 text-[10px] font-mono rounded-full bg-[#D95D24] text-white">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* System Health Status Footer */}
      <div className="rounded-lg bg-[#121417] border border-[#22252A] p-3 space-y-1">
        <div className="flex items-center gap-2 text-xs font-medium text-emerald-400">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          AST & HMAC Active
        </div>
        <p className="text-[11px] text-zinc-500 font-mono">Hot-path SLA: &lt; 5.0 ms</p>
      </div>
    </aside>
  );
}