"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  Cpu,
  Github,
  Telescope,
  CreditCard,
  Mail,
  Clapperboard,
  Triangle,
  MapPin,
  Users,
  Workflow,
  Check,
  Plus,
  type LucideIcon,
} from "lucide-react";
import { getJSON } from "@/lib/client";

interface Integration {
  id: string;
  name: string;
  category: string;
  description: string;
  icon: string;
  configured: boolean;
  native?: boolean;
  envKey?: string;
}

const ICONS: Record<string, LucideIcon> = {
  Cpu, Github, Telescope, CreditCard, Mail, Clapperboard, Triangle, MapPin, Users, Workflow,
};

const CATEGORY_ORDER = ["engine", "build", "payments", "email", "media", "leads", "crm", "research", "automation"];
const CATEGORY_LABEL: Record<string, string> = {
  engine: "Engine", build: "Build & Deploy", payments: "Payments", email: "Email",
  media: "Media", leads: "Leads", crm: "CRM", research: "Research", automation: "Automation",
};

export default function ToolsPage() {
  const [data, setData] = useState<{ integrations: Integration[]; connected: number; total: number } | null>(null);
  const [hint, setHint] = useState<string | null>(null);

  useEffect(() => {
    getJSON<{ integrations: Integration[]; connected: number; total: number }>("/api/integrations")
      .then(setData)
      .catch(() => {});
  }, []);

  const integrations = data?.integrations ?? [];
  const engine = integrations.find((i) => i.id === "claude-code");
  const rest = integrations.filter((i) => i.id !== "claude-code");
  const byCat = CATEGORY_ORDER.filter((c) => c !== "engine")
    .map((cat) => ({ cat, items: rest.filter((i) => i.category === cat) }))
    .filter((g) => g.items.length);

  return (
    <div className="mx-auto max-w-[1400px] px-7 py-7">
      <div className="label-mono">Connections</div>
      <h1 className="mt-1 text-[28px] font-semibold tracking-tight gradient-text">Tools &amp; Integrations</h1>
      <p className="mt-1 max-w-2xl text-[13.5px] text-ink-soft">
        Plug AXIO into the systems your business already runs on. GitHub and web research are live today through the
        Claude Code engine — the rest go live the instant you add a key.
      </p>

      {engine && (
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-card edge-light relative mt-6 overflow-hidden p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-axio-500 to-axio-700 glow-purple">
                <Cpu size={22} className="text-white" />
              </span>
              <div className="max-w-xl">
                <div className="flex items-center gap-2 text-[16px] font-semibold text-ink">
                  AXIO Engine
                  <span className="flex items-center gap-1.5 rounded-full bg-emerald-glow/10 px-2 py-0.5 text-[10px] font-medium text-emerald-glow">
                    <span className="status-dot bg-emerald-glow" /> online
                  </span>
                </div>
                <p className="mt-1 text-[12.5px] text-ink-soft">
                  Powered by <span className="text-ink">Claude Code</span> — running on your subscription. Every agent
                  shares one secure runtime with native file, shell &amp; web access. No extra keys, no per-token billing.
                </p>
              </div>
            </div>
            <div className="flex gap-3">
              <HeroStat label="Connected" value={String(data?.connected ?? 0)} />
              <HeroStat label="Available" value={String(data?.total ?? 0)} />
            </div>
          </div>
        </motion.div>
      )}

      <div className="mt-8 space-y-8">
        {byCat.map(({ cat, items }) => {
          const live = items.filter((i) => i.configured).length;
          return (
            <div key={cat}>
              <div className="mb-3 flex items-center justify-between">
                <div className="label-mono">{CATEGORY_LABEL[cat] || cat}</div>
                <div className="label-mono !text-[9px]">{live}/{items.length} live</div>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {items.map((it, i) => {
                  const Icon = ICONS[it.icon] || Workflow;
                  return (
                    <motion.div
                      key={it.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.03 }}
                      className="glass-card flex flex-col p-4"
                    >
                      <div className="flex items-start justify-between">
                        <span className="grid h-9 w-9 place-items-center rounded-xl bg-white/[0.05] text-ink-soft">
                          <Icon size={17} />
                        </span>
                        {it.configured ? (
                          <span className="flex items-center gap-1 rounded-full bg-emerald-glow/12 px-2 py-0.5 text-[10.5px] font-medium text-emerald-glow">
                            <Check size={11} /> Connected
                          </span>
                        ) : (
                          <button
                            onClick={() => setHint(it.envKey || it.name)}
                            className="flex items-center gap-1 rounded-full border border-[var(--glass-border)] px-2 py-0.5 text-[10.5px] font-medium text-ink-soft transition hover:border-[var(--glass-border-bright)] hover:text-ink"
                          >
                            <Plus size={11} /> Connect
                          </button>
                        )}
                      </div>
                      <div className="mt-3 text-[13.5px] font-semibold text-ink">{it.name}</div>
                      <p className="mt-1 flex-1 text-[12px] text-ink-soft">{it.description}</p>
                      <div className="mt-3 label-mono !text-[8.5px]">
                        {it.native ? "via claude code" : it.configured ? "configured" : `set ${it.envKey} in .env.local`}
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {hint && (
        <div
          className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 cursor-pointer rounded-xl border border-[var(--glass-border-bright)] bg-surface px-4 py-3 text-[12.5px] text-ink-soft shadow-2xl"
          onClick={() => setHint(null)}
        >
          Add <span className="font-mono text-axio-300">{hint}</span> to your{" "}
          <span className="font-mono text-ink">.env.local</span> and restart — it goes live instantly. (tap to dismiss)
        </div>
      )}
    </div>
  );
}

function HeroStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-[var(--glass-border)] bg-white/[0.02] px-4 py-2.5 text-center">
      <div className="text-xl font-semibold text-ink">{value}</div>
      <div className="label-mono !text-[8.5px]">{label}</div>
    </div>
  );
}
