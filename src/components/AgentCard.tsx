"use client";

import { motion } from "framer-motion";
import { AgentIcon } from "./AgentIcon";
import { accent, cn } from "@/lib/utils";
import type { AgentDef, AgentStatus } from "@/lib/types";

const STATUS: Record<AgentStatus, { label: string; color: string }> = {
  idle: { label: "idle", color: "blue" },
  working: { label: "working", color: "emerald" },
  thinking: { label: "thinking", color: "amber" },
  blocked: { label: "blocked", color: "rose" },
  done: { label: "done", color: "emerald" },
  error: { label: "error", color: "rose" },
};

export function AgentCard({
  agent,
  status = "idle",
  selected = false,
  onClick,
  delay = 0,
}: {
  agent: AgentDef;
  status?: AgentStatus;
  selected?: boolean;
  onClick?: () => void;
  delay?: number;
}) {
  const st = STATUS[status];
  const stc = accent(st.color);
  const a = accent(agent.accent);
  return (
    <motion.button
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.4 }}
      onClick={onClick}
      className={cn(
        "glass-card group relative w-full overflow-hidden p-4 text-left",
        selected && "!border-[var(--glass-border-bright)]",
      )}
      style={selected ? { boxShadow: `0 0 0 1px rgba(${a.rgb},0.4), 0 14px 50px -18px rgba(${a.rgb},0.6)` } : undefined}
    >
      <div className="flex items-start justify-between">
        <AgentIcon icon={agent.icon} accentToken={agent.accent} size={18} />
        <span
          className="flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-medium"
          style={{ background: `rgba(${stc.rgb},0.14)`, color: stc.hex }}
        >
          <span className="status-dot" style={{ background: stc.hex }} />
          {st.label}
        </span>
      </div>
      <div className="mt-3 text-[14px] font-semibold tracking-tight text-ink">{agent.name}</div>
      <div className="label-mono mt-0.5">{agent.role}</div>
      <p className="mt-2 line-clamp-2 text-[12px] text-ink-soft">{agent.tagline}</p>
      <div className="mt-3 flex items-center gap-2">
        <span className="rounded-md bg-white/[0.05] px-1.5 py-0.5 font-mono text-[9.5px] uppercase tracking-wider text-ink-faint">
          claude {agent.model}
        </span>
        {agent.worksInProject && (
          <span className="rounded-md bg-white/[0.05] px-1.5 py-0.5 font-mono text-[9.5px] uppercase tracking-wider text-ink-faint">
            folder-aware
          </span>
        )}
      </div>
      <div
        className="pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full opacity-20 blur-2xl transition-opacity group-hover:opacity-40"
        style={{ background: a.hex }}
      />
    </motion.button>
  );
}
