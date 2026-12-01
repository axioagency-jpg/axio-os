"use client";

import { motion } from "framer-motion";
import {
  DollarSign,
  Target,
  Bot,
  Filter,
  FolderGit2,
  Trophy,
  type LucideIcon,
} from "lucide-react";
import { accent } from "@/lib/utils";

const ICONS: Record<string, LucideIcon> = {
  revenue: DollarSign,
  missions: Target,
  agents: Bot,
  leads: Filter,
  projects: FolderGit2,
  wins: Trophy,
};

export function MetricCard({
  icon,
  label,
  value,
  sub,
  accentToken = "axio",
  delay = 0,
}: {
  icon: keyof typeof ICONS;
  label: string;
  value: string;
  sub?: string;
  accentToken?: string;
  delay?: number;
}) {
  const Icon = ICONS[icon] || Target;
  const a = accent(accentToken);
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      className="glass-card edge-light relative overflow-hidden p-4"
    >
      <div className="flex items-start justify-between">
        <span className="label-mono">{label}</span>
        <span
          className="grid h-7 w-7 place-items-center rounded-lg"
          style={{ background: `rgba(${a.rgb},0.12)`, color: a.hex }}
        >
          <Icon size={14} strokeWidth={2} />
        </span>
      </div>
      <div className="mt-2 text-2xl font-semibold tracking-tight text-ink">{value}</div>
      {sub && <div className="mt-0.5 text-[11.5px] text-ink-faint">{sub}</div>}
      <div
        className="pointer-events-none absolute -bottom-8 -right-6 h-20 w-20 rounded-full opacity-30 blur-2xl"
        style={{ background: a.hex }}
      />
    </motion.div>
  );
}
