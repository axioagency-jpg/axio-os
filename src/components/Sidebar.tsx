"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Bot,
  Target,
  FolderGit2,
  ListChecks,
  CalendarClock,
  Wrench,
  Filter,
  FileText,
  Database,
  Rocket,
  Send,
  PhoneCall,
  MessagesSquare,
  Menu,
  X,
  type LucideIcon,
} from "lucide-react";
import { ALL_AGENTS } from "@/lib/agents";
import { AgentIcon } from "./AgentIcon";
import { cn, accent } from "@/lib/utils";

const NAV: { href: string; label: string; icon: LucideIcon }[] = [
  { href: "/", label: "Command Center", icon: LayoutDashboard },
  { href: "/agents", label: "Agents", icon: Bot },
  { href: "/missions", label: "Missions", icon: Target },
  { href: "/projects", label: "Projects", icon: FolderGit2 },
  { href: "/done-work", label: "Done Work", icon: Rocket },
  { href: "/tasks", label: "Tasks", icon: ListChecks },
  { href: "/schedule", label: "Schedule", icon: CalendarClock },
  { href: "/tools", label: "Tools", icon: Wrench },
  { href: "/pipeline", label: "Lead Pipeline", icon: Filter },
  { href: "/outreach", label: "Outreach", icon: Send },
  { href: "/calls", label: "Cold Calls", icon: PhoneCall },
  { href: "/prospects", label: "Prospects", icon: MessagesSquare },
  { href: "/content", label: "Content", icon: FileText },
  { href: "/knowledge", label: "Knowledge Vault", icon: Database },
];

function Brand() {
  return (
    <div className="flex items-center gap-3">
      <div className="relative grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-axio-500 to-axio-700 glow-purple">
        <div className="h-3.5 w-3.5 rotate-45 rounded-[3px] bg-white/90" />
      </div>
      <div className="leading-tight">
        <div className="text-[15px] font-semibold tracking-tight gradient-text">AXIO OS</div>
        <div className="label-mono !text-[9px]">Autonomous Business OS</div>
      </div>
    </div>
  );
}

export function Sidebar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const specialists = ALL_AGENTS.filter((a) => a.id !== "brain");
  const close = () => setOpen(false);

  const [unread, setUnread] = useState(0);
  useEffect(() => {
    const fetchUnread = () =>
      fetch("/api/conversations", { cache: "no-store" })
        .then((r) => r.json())
        .then((d) => setUnread(d.unread || 0))
        .catch(() => {});
    fetchUnread();
    const t = setInterval(() => {
      if (typeof document !== "undefined" && document.hidden) return; // skip hidden tab
      fetchUnread();
    }, 15000);
    return () => clearInterval(t);
  }, []);

  return (
    <>
      {/* Mobile top bar */}
      <div className="glass-strong fixed inset-x-0 top-0 z-40 flex h-14 items-center justify-between border-b border-[var(--glass-border)] px-4 lg:hidden">
        <Brand />
        <button
          onClick={() => setOpen(true)}
          className="grid h-9 w-9 place-items-center rounded-lg text-ink-soft hover:bg-white/5"
          aria-label="Open menu"
        >
          <Menu size={20} />
        </button>
      </div>

      {/* Mobile backdrop */}
      {open && (
        <div className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden" onClick={close} />
      )}

      <aside
        className={cn(
          "glass-strong fixed left-0 top-0 z-50 flex h-screen w-[248px] flex-col border-r border-[var(--glass-border)] transition-transform duration-300 lg:translate-x-0",
          open ? "translate-x-0" : "-translate-x-full",
        )}
      >
        {/* Brand */}
        <div className="flex items-center justify-between px-5 py-5">
          <Brand />
          <button onClick={close} className="grid h-8 w-8 place-items-center rounded-lg text-ink-faint hover:bg-white/5 lg:hidden" aria-label="Close menu">
            <X size={16} />
          </button>
        </div>

        <div className="hairline mx-4" />

        {/* Nav */}
        <nav className="mt-3 flex flex-col gap-0.5 px-3">
          {NAV.map((item) => {
            const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={close}
                className={cn(
                  "group relative flex items-center gap-3 rounded-xl px-3 py-2 text-[13.5px] transition-all",
                  active ? "bg-white/[0.06] text-ink" : "text-ink-soft hover:bg-white/[0.03] hover:text-ink",
                )}
              >
                {active && (
                  <span className="absolute left-0 top-1/2 h-5 w-[2.5px] -translate-y-1/2 rounded-r bg-axio-400 shadow-[0_0_10px_2px_rgba(168,139,250,0.7)]" />
                )}
                <Icon
                  size={17}
                  strokeWidth={1.9}
                  className={active ? "text-axio-300" : "text-ink-faint group-hover:text-ink-soft"}
                />
                {item.label}
                {item.href === "/prospects" && unread > 0 && (
                  <span className="ml-auto grid h-5 min-w-[20px] place-items-center rounded-full bg-emerald-glow px-1.5 text-[10px] font-bold text-[#04140d]">
                    {unread}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* Agents */}
        <div className="mt-5 px-5">
          <div className="label-mono">Agents</div>
        </div>
        <div className="no-scrollbar mt-2 flex-1 space-y-1 overflow-y-auto px-3 pb-4">
          {specialists.map((a) => (
            <Link
              key={a.id}
              href={a.href ?? `/agents?focus=${a.id}`}
              onClick={close}
              className="glass group flex items-center gap-2.5 rounded-xl border-transparent px-2.5 py-2 transition-all hover:border-[var(--glass-border-bright)]"
            >
              <AgentIcon icon={a.icon} accentToken={a.accent} size={13} />
              <div className="min-w-0 flex-1 leading-tight">
                <div className="truncate text-[12.5px] font-medium text-ink">{a.name}</div>
                <div className="label-mono !text-[8.5px] truncate">{a.role}</div>
              </div>
              <span className="status-dot" style={{ background: accent("emerald").hex }} title="online" />
            </Link>
          ))}
        </div>

        <div className="hairline mx-4" />
        <div className="px-5 py-3">
          <div className="label-mono !text-[9px]">engine · claude code</div>
        </div>
      </aside>
    </>
  );
}
