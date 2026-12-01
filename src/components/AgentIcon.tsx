"use client";

import {
  Brain,
  Code2,
  Globe,
  Radar,
  TrendingUp,
  Mail,
  Clapperboard,
  PenLine,
  Telescope,
  Users,
  Workflow,
  Cpu,
  PhoneCall,
  type LucideIcon,
} from "lucide-react";
import { accent } from "@/lib/utils";

const ICONS: Record<string, LucideIcon> = {
  Brain,
  Code2,
  Globe,
  Radar,
  TrendingUp,
  Mail,
  Clapperboard,
  PenLine,
  Telescope,
  Users,
  Workflow,
  Cpu,
  PhoneCall,
};

export function AgentIcon({
  icon,
  accentToken,
  size = 18,
  className = "",
}: {
  icon: string;
  accentToken: string;
  size?: number;
  className?: string;
}) {
  const Ico = ICONS[icon] || Cpu;
  const a = accent(accentToken);
  return (
    <span
      className={`grid place-items-center rounded-xl ${className}`}
      style={{
        background: `radial-gradient(circle at 30% 30%, rgba(${a.rgb},0.28), rgba(${a.rgb},0.06))`,
        boxShadow: `inset 0 0 0 1px rgba(${a.rgb},0.35), 0 0 22px -6px rgba(${a.rgb},0.6)`,
        color: a.hex,
        width: size + 18,
        height: size + 18,
      }}
    >
      <Ico size={size} strokeWidth={1.8} />
    </span>
  );
}
