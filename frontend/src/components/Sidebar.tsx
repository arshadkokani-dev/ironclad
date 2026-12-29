"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Shield, LayoutDashboard, Flame, Lock, Sliders, CreditCard, PanelLeftClose, PanelLeftOpen, Menu, X, UserCheck } from "lucide-react";

export default function Sidebar({ pendingCount = 0 }: { pendingCount?: number }) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = [
    { href: "/", label: "Overview & Telemetry", icon: LayoutDashboard },
    { href: "/simulator", label: "Red-Team Lab", icon: Flame },
    { href: "/approvals", label: "Approval Queue", icon: Lock, badge: pendingCount },
    { href: "/policies", label: "Policy Rules", icon: Sliders },
    { href: "/billing", label: "Billing & API Keys", icon: CreditCard },
  ];

  const NavContent = ({ isMobile = false }: { isMobile?: boolean }) => (
    <div className="flex flex-col justify-between h-full p-3">
      <div className="space-y-6">
        <div className="flex items-center justify-between px-1.5 pt-1">
          <div className="flex items-center gap-2.5 overflow-hidden">
            <div className="w-9 h-9 shrink-0 rounded-lg bg-[#D95D24]/15 border border-[#D95D24]/40 flex items-center justify-center">
              <Shield className="w-5 h-5 text-[#D95D24]" />
            </div>
            {(!collapsed || isMobile) && (
              <div className="truncate">
                <div className="font-bold tracking-wider text-sm text-white">IRONCLAD</div>
                <p className="text-[11px] text-zinc-400">Security Before Execution</p>
              </div>
            )}
          </div>

          {isMobile ? (
            <button onClick={() => setMobileOpen(false)} className="text-zinc-400 hover:text-white p-1">
              <X className="w-5 h-5" />
            </button>
          ) : (
            <button
              onClick={() => setCollapsed(!collapsed)}
              className="text-zinc-400 hover:text-white p-1.5 rounded-lg hover:bg-[#171A1F] cursor-pointer"
              title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            >
              {collapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
            </button>
          )}
        </div>

        <nav className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                title={collapsed && !isMobile ? item.label : undefined}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-xs font-medium transition-colors ${
                  isActive
                    ? "bg-[#D95D24]/15 text-[#D95D24] border border-[#D95D24]/30"
                    : "text-zinc-400 hover:text-zinc-100 hover:bg-[#171A1F]"
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="w-4 h-4 shrink-0" />
                  {(!collapsed || isMobile) && <span>{item.label}</span>}
                </span>
                {(!collapsed || isMobile) && item.badge !== undefined && item.badge > 0 && (
                  <span className="px-1.5 py-0.5 text-[10px] font-mono rounded-full bg-[#D95D24] text-white">
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Bottom Status + Admin Account Footer */}
      {(!collapsed || isMobile) && (
        <div className="space-y-2.5">
          <div className="rounded-lg bg-[#121417] border border-[#22252A] p-3 space-y-1">
            <div className="flex items-center gap-2 text-xs font-medium text-emerald-400">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              AST & HMAC Active
            </div>
            <p className="text-[11px] text-zinc-500 font-mono">Hot-path SLA: &lt; 5.0 ms</p>
          </div>

          <div className="rounded-lg bg-[#121417] border border-[#22252A] px-3 py-2.5 flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-full bg-[#D95D24]/20 border border-[#D95D24]/40 flex items-center justify-center shrink-0">
              <UserCheck className="w-3.5 h-3.5 text-[#D95D24]" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-zinc-200 truncate">Arshad Kokani</p>
              <p className="text-[10px] font-mono text-zinc-500 truncate">Security Admin • org_acme</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <>
      <button
        onClick={() => setMobileOpen(true)}
        className="md:hidden fixed bottom-5 right-5 z-40 p-3.5 rounded-full bg-[#D95D24] text-white shadow-lg"
      >
        <Menu className="w-5 h-5" />
      </button>

      {mobileOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex">
          <div className="fixed inset-0 bg-black/70" onClick={() => setMobileOpen(false)} />
          <aside className="relative w-64 bg-[#0E1013] border-r border-[#22252A] h-full z-10">
            <NavContent isMobile />
          </aside>
        </div>
      )}

      {/* sticky top-0 h-screen locks the sidebar so only the main workspace scrolls */}
      <aside
        className={`hidden md:flex md:flex-col sticky top-0 h-screen border-r border-[#22252A] bg-[#0E1013] transition-all duration-200 ${
          collapsed ? "md:w-16" : "md:w-60"
        }`}
      >
        <NavContent />
      </aside>
    </>
  );
}