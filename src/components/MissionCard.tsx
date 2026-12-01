"use client";

import { motion } from "framer-motion";
import { ChevronRight } from "lucide-react";
import { AGENT_MAP } from "@/lib/agents";
import { AgentIcon } from "./AgentIcon";
import { cn, accent } from "@/lib/utils";
import type { Mission, MissionStatus } from "@/lib/types";

const STATUS_STYLE: Record<MissionStatus, { label: string; color: string }> = {
  proposed: { label: "Proposed", color: "blue" },
  queued: { label: "Queued", color: "amber" },
  active: { label: "Active", color: "emerald" },
  blocked: { label: "Blocked", color: "rose" },
  review: { label: "Review", color: "violet" },
  done: { label: "Done", color: "emerald" },
};

export function MissionCard({
  mission,
  delay = 0,
  onClick,
}: {
  mission: Mission;
  delay?: number;
  onClick?: () => void;
}) {
  const st = STATUS_STYLE[mission.status];
  const stColor = accent(st.color);
  return (
    <motion.button
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.4 }}
      onClick={onClick}
      className="glass-card group w-full p-4 text-left"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span
            className="rounded-md px-1.5 py-0.5 font-mono text-[10px] font-semibold"
            style={{ background: "rgba(255,255,255,0.06)", color: "#c4b5fd" }}
          >
            P{mission.priority}
          </span>
          <span
            className="flex items-center gap-1.5 rounded-md px-2 py-0.5 text-[10.5px] font-medium"
            style={{ background: `rgba(${stColor.rgb},0.14)`, color: stColor.hex }}
          >
            <span className="h-1.5 w-1.5 rounded-full" style={{ background: stColor.hex }} />
            {st.label}
          </span>
        </div>
        <ChevronRight size={15} className="text-ink-faint transition group-hover:translate-x-0.5 group-hover:text-ink-soft" />
      </div>

      <h3 className="mt-2.5 text-[14.5px] font-semibold tracking-tight text-ink">{mission.title}</h3>
      <p className="mt-1 line-clamp-2 text-[12.5px] text-ink-soft">{mission.summary}</p>

      <div className="mt-3 flex items-center justify-between">
        <div className="flex -space-x-1.5">
          {mission.agents.slice(0, 4).map((aid) => {
            const a = AGENT_MAP[aid];
            if (!a) return null;
            return (
              <span key={aid} className="ring-2 ring-[#0c0c16] rounded-xl">
                <AgentIcon icon={a.icon} accentToken={a.accent} size={11} />
              </span>
            );
          })}
        </div>
        <div className="flex items-center gap-2">
          <span className="label-mono !text-[9px]">ROI</span>
          <div className="h-1.5 w-16 overflow-hidden rounded-full bg-white/5">
            <div
              className="h-full rounded-full"
              style={{
                width: `${mission.roiScore}%`,
                background: "linear-gradient(90deg,#8b5cf6,#22d3ee)",
              }}
            />
          </div>
          <span className="text-[11px] font-semibold text-ink">{mission.roiScore}</span>
        </div>
      </div>
    </motion.button>
  );
}
