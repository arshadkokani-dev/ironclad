"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Shield, LayoutDashboard, Flame, Lock, Sliders, Menu, X } from "lucide-react";

export default function Sidebar({ pendingCount = 0 }: { pendingCount?: number }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = [
    { href: "/", label: "Overview & Telemetry", icon: LayoutDashboard },
    { href: "/simulator", label: "Red-Team Lab", icon: Flame },
    { href: "/approvals", label: "Approval Queue", icon: Lock, badge: pendingCount },
    { href: "/policies", label: "Policy Rules", icon: Sliders },
  ];

  const NavContent = () => (
    <div className="flex flex-col justify-between h-full p-4">
      <div className="space-y-6">
        <div className="flex items-center justify-between px-2 pt-1">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-[#D95D24]/15 border border-[#D95D24]/40 flex items-center justify-center">
              <Shield className="w-5 h-5 text-[#D95D24]" />
            </div>
            <div>
              <div className="font-bold tracking-wider text-sm text-white">IRONCLAD</div>
              <p className="text-[11px] text-zinc-400">Security Before Execution</p>
            </div>
          </div>
          <button
            onClick={() => setMobileOpen(false)}
            className="md:hidden text-zinc-400 hover:text-white p-1"
            aria-label="Close menu"
          >
            <X className="w-5 h-5" />
          </button>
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
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-xs font-medium transition-colors ${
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
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="rounded-lg bg-[#121417] border border-[#22252A] p-3 space-y-1">
        <div className="flex items-center gap-2 text-xs font-medium text-emerald-400">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          AST & HMAC Active
        </div>
        <p className="text-[11px] text-zinc-500 font-mono">Hot-path SLA: &lt; 5.0 ms</p>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile Hamburger Trigger */}
      <button
        onClick={() => setMobileOpen(true)}
        className="md:hidden fixed bottom-5 right-5 z-40 p-3.5 rounded-full bg-[#D95D24] text-white shadow-lg"
        aria-label="Open navigation"
      >
        <Menu className="w-5 h-5" />
      </button>

      {/* Mobile Slide-Over Drawer */}
      {mobileOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex">
          <div className="fixed inset-0 bg-black/70" onClick={() => setMobileOpen(false)} />
          <aside className="relative w-64 bg-[#0E1013] border-r border-[#22252A] h-full z-10">
            <NavContent />
          </aside>
        </div>
      )}

      {/* Desktop Fixed Rail */}
      <aside className="hidden md:flex md:w-60 md:flex-col border-r border-[#22252A] bg-[#0E1013] min-h-screen">
        <NavContent />
      </aside>
    </>
  );
}