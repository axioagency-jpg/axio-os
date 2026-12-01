"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Twitter,
  ListOrdered,
  FileText,
  Instagram,
  Music2,
  Film,
  Youtube,
  Sparkles,
  ArrowUpRight,
  PenLine,
  Clapperboard,
  Megaphone,
  type LucideIcon,
} from "lucide-react";
import { AGENT_MAP } from "@/lib/agents";
import { accent, relativeTime } from "@/lib/utils";
import { getJSON } from "@/lib/client";
import type { AgentId, AgentRun, MemoryEntry } from "@/lib/types";

interface StateResp {
  metrics: { revenueMrr: number; activeMissions: number; agentsWorking: number; leadsInPipeline: number };
  runs: AgentRun[];
  memory: MemoryEntry[];
  autonomousMode: boolean;
  projectsCount: number;
  agentsTotal: number;
}

interface MemoryResp {
  memory: MemoryEntry[];
}

type FormatAgent = "content" | "video";

interface Format {
  name: string;
  desc: string;
  icon: LucideIcon;
  agent: FormatAgent;
}

const FORMATS: Format[] = [
  { name: "Tweet", desc: "One sharp post", icon: Twitter, agent: "content" },
  { name: "Thread", desc: "Numbered storyline", icon: ListOrdered, agent: "content" },
  { name: "Blog Post", desc: "SEO long-form", icon: FileText, agent: "content" },
  { name: "Instagram", desc: "Caption + hooks", icon: Instagram, agent: "content" },
  { name: "TikTok", desc: "Script + shotlist", icon: Music2, agent: "video" },
  { name: "Reel", desc: "Hook-first cut", icon: Film, agent: "video" },
  { name: "YouTube Short", desc: "Retention-tuned", icon: Youtube, agent: "video" },
];

function snippet(s: string, max = 200): string {
  const clean = s.trim().replace(/\s+/g, " ");
  return clean.length > max ? clean.slice(0, max - 1) + "…" : clean;
}

export default function ContentStudio() {
  const [runs, setRuns] = useState<AgentRun[]>([]);
  const [brand, setBrand] = useState<MemoryEntry[]>([]);
  const [loaded, setLoaded] = useState(false);

  const load = useCallback(() => {
    getJSON<StateResp>("/api/state")
      .then((d) => {
        setRuns(d.runs ?? []);
        if (Array.isArray(d.memory)) {
          setBrand(d.memory.filter((m) => m.kind === "brand"));
        }
      })
      .catch(() => {})
      .finally(() => setLoaded(true));

    getJSON<MemoryResp>("/api/memory")
      .then((d) => setBrand((d.memory ?? []).filter((m) => m.kind === "brand")))
      .catch(() => {});
  }, []);

  useEffect(() => {
    load();
    const t = setInterval(load, 12000);
    return () => clearInterval(t);
  }, [load]);

  const pieces = runs
    .filter((r) => r.agentId === "content" || r.agentId === "video")
    .sort((a, b) => b.startedAt - a.startedAt);

  return (
    <div className="mx-auto max-w-[1400px] px-7 py-7">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="label-mono">Creator Surface</div>
          <h1 className="mt-1 text-[28px] font-semibold tracking-tight gradient-text">Content Studio</h1>
          <p className="mt-1 max-w-2xl text-[13.5px] text-ink-soft">
            Pick a format, and the right agent goes to work — on brand, hook-first, publish-ready.
          </p>
        </div>
        <Link
          href="/agents?focus=content"
          className="flex items-center gap-2 rounded-xl border border-[var(--glass-border)] bg-white/[0.03] px-4 py-2.5 text-[13px] font-medium text-ink-soft transition hover:border-[var(--glass-border-bright)] hover:text-ink"
        >
          <Sparkles size={15} className="text-axio-300" />
          Open Content Agent
          <ArrowUpRight size={14} />
        </Link>
      </div>

      {/* Format launchers */}
      <div className="mt-7">
        <div className="label-mono mb-2.5">Launch a format</div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7">
          {FORMATS.map((f, i) => {
            const agent = AGENT_MAP[f.agent as AgentId];
            const a = accent(agent.accent);
            const Icon = f.icon;
            return (
              <motion.div
                key={f.name}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.04, duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
              >
                <Link
                  href={`/agents?focus=${f.agent}`}
                  className="glass-card group relative flex h-full flex-col overflow-hidden p-4"
                >
                  <span
                    className="grid h-10 w-10 place-items-center rounded-xl transition-transform group-hover:scale-105"
                    style={{
                      background: `radial-gradient(circle at 30% 30%, rgba(${a.rgb},0.28), rgba(${a.rgb},0.06))`,
                      boxShadow: `inset 0 0 0 1px rgba(${a.rgb},0.35), 0 0 22px -6px rgba(${a.rgb},0.6)`,
                      color: a.hex,
                    }}
                  >
                    <Icon size={18} strokeWidth={1.8} />
                  </span>
                  <div className="mt-3 text-[13.5px] font-semibold tracking-tight text-ink">{f.name}</div>
                  <div className="mt-0.5 text-[11.5px] text-ink-faint">{f.desc}</div>
                  <div className="mt-3 flex items-center gap-1.5 text-[10.5px] text-ink-soft">
                    {f.agent === "video" ? (
                      <Clapperboard size={11} style={{ color: a.hex }} />
                    ) : (
                      <PenLine size={11} style={{ color: a.hex }} />
                    )}
                    <span className="font-mono uppercase tracking-wider" style={{ color: a.hex }}>
                      {agent.name}
                    </span>
                  </div>
                  <div
                    className="pointer-events-none absolute -right-8 -top-8 h-20 w-20 rounded-full opacity-0 blur-2xl transition-opacity group-hover:opacity-50"
                    style={{ background: a.hex }}
                  />
                </Link>
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* Main grid */}
      <div className="mt-8 grid grid-cols-1 gap-5 lg:grid-cols-[1fr_320px]">
        {/* Content Library */}
        <div>
          <div className="flex items-center justify-between">
            <div className="label-mono">Content Library</div>
            {pieces.length > 0 && (
              <span className="text-[11px] text-ink-faint">{pieces.length} piece{pieces.length === 1 ? "" : "s"}</span>
            )}
          </div>

          <div className="mt-3 space-y-3">
            {!loaded ? (
              <div className="glass-card edge-light p-5">
                <div className="shimmer h-4 w-1/3 rounded" />
                <div className="shimmer mt-3 h-3 w-full rounded" />
                <div className="shimmer mt-2 h-3 w-4/5 rounded" />
              </div>
            ) : pieces.length === 0 ? (
              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45 }}
                className="glass-card edge-light relative flex flex-col items-center justify-center overflow-hidden px-6 py-16 text-center"
              >
                <div className="grid-backdrop pointer-events-none absolute inset-0 opacity-60" />
                <span className="relative grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-axio-500 to-axio-700 glow-purple">
                  <PenLine size={22} className="text-white" />
                </span>
                <div className="relative mt-4 text-[15px] font-semibold text-ink">No content yet</div>
                <p className="relative mt-1.5 max-w-[340px] text-[12.5px] text-ink-soft">
                  Pick a format above to generate your first piece. Every draft the Content and Video agents produce lands here.
                </p>
                <Link
                  href="/agents?focus=content"
                  className="relative mt-5 flex items-center gap-2 rounded-xl bg-gradient-to-br from-axio-500 to-axio-700 px-4 py-2.5 text-[13px] font-medium text-white transition hover:opacity-90"
                >
                  <Sparkles size={15} /> Generate first piece
                </Link>
              </motion.div>
            ) : (
              pieces.map((run, i) => {
                const agent = AGENT_MAP[run.agentId];
                const a = accent(agent.accent);
                const body = snippet(run.output || "Generating…");
                return (
                  <motion.div
                    key={run.id}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.04, duration: 0.4 }}
                    className="glass-card group p-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <span
                          className="grid h-8 w-8 place-items-center rounded-xl"
                          style={{
                            background: `radial-gradient(circle at 30% 30%, rgba(${a.rgb},0.28), rgba(${a.rgb},0.06))`,
                            boxShadow: `inset 0 0 0 1px rgba(${a.rgb},0.35)`,
                            color: a.hex,
                          }}
                        >
                          {run.agentId === "video" ? (
                            <Clapperboard size={14} strokeWidth={1.8} />
                          ) : (
                            <PenLine size={14} strokeWidth={1.8} />
                          )}
                        </span>
                        <div>
                          <div className="text-[13px] font-semibold text-ink">{agent.name}</div>
                          <div className="label-mono !text-[9px]">{agent.role}</div>
                        </div>
                      </div>
                      <span className="shrink-0 text-[10.5px] text-ink-faint">{relativeTime(run.startedAt)}</span>
                    </div>

                    <p className="mt-3 text-[12px] text-ink-faint">
                      <span className="text-ink-soft">Prompt · </span>
                      {snippet(run.prompt, 140)}
                    </p>

                    <div
                      className="mt-2.5 rounded-xl border border-[var(--glass-border)] bg-white/[0.02] p-3 text-[12.5px] leading-relaxed text-ink-soft"
                    >
                      {body}
                    </div>

                    <div className="mt-3 flex items-center justify-between">
                      <span
                        className="flex items-center gap-1.5 rounded-md px-2 py-0.5 text-[10px] font-medium"
                        style={{
                          background: `rgba(${accent(run.status === "done" ? "emerald" : run.status === "error" ? "rose" : "amber").rgb},0.14)`,
                          color: accent(run.status === "done" ? "emerald" : run.status === "error" ? "rose" : "amber").hex,
                        }}
                      >
                        <span
                          className="h-1.5 w-1.5 rounded-full"
                          style={{ background: accent(run.status === "done" ? "emerald" : run.status === "error" ? "rose" : "amber").hex }}
                        />
                        {run.status}
                      </span>
                      <Link
                        href={`/agents?focus=${run.agentId}`}
                        className="flex items-center gap-1 text-[11px] text-axio-300 transition hover:text-axio-200"
                      >
                        regenerate <ArrowUpRight size={12} />
                      </Link>
                    </div>
                  </motion.div>
                );
              })
            )}
          </div>
        </div>

        {/* Right column — Brand voice */}
        <div className="flex flex-col gap-5">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1, duration: 0.45 }}
            className="glass-card edge-light relative overflow-hidden p-5"
          >
            <div className="flex items-center gap-2.5">
              <span className="grid h-8 w-8 place-items-center rounded-xl bg-gradient-to-br from-axio-500 to-axio-700 glow-purple">
                <Megaphone size={15} className="text-white" />
              </span>
              <div>
                <div className="text-[13.5px] font-semibold text-ink">Brand Voice</div>
                <div className="label-mono !text-[9px]">from memory</div>
              </div>
            </div>

            {brand.length === 0 ? (
              <div className="mt-4">
                <p className="text-[12.5px] text-ink-soft">
                  No brand voice set yet. Define your tone, vocabulary and POV once — every agent writes in it.
                </p>
                <Link
                  href="/knowledge"
                  className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-[var(--glass-border)] bg-white/[0.03] px-3 py-2 text-[12px] font-medium text-ink-soft transition hover:border-[var(--glass-border-bright)] hover:text-ink"
                >
                  <Sparkles size={13} className="text-axio-300" /> Set brand voice
                </Link>
              </div>
            ) : (
              <div className="mt-4 space-y-3">
                {brand.map((b) => (
                  <div key={b.id} className="rounded-xl border border-[var(--glass-border)] bg-white/[0.02] p-3.5">
                    <div className="text-[12.5px] font-semibold text-ink">{b.title}</div>
                    <p className="mt-1.5 text-[12px] leading-relaxed text-ink-soft">{snippet(b.body, 260)}</p>
                    {b.tags.length > 0 && (
                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {b.tags.slice(0, 5).map((t) => (
                          <span
                            key={t}
                            className="rounded-md bg-white/[0.05] px-1.5 py-0.5 font-mono text-[9.5px] uppercase tracking-wider text-ink-faint"
                          >
                            {t}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
                <Link
                  href="/knowledge"
                  className="flex items-center gap-1 text-[11px] text-axio-300 transition hover:text-axio-200"
                >
                  edit in knowledge <ArrowUpRight size={12} />
                </Link>
              </div>
            )}

            <div
              className="pointer-events-none absolute -bottom-10 -right-8 h-24 w-24 rounded-full opacity-25 blur-2xl"
              style={{ background: accent("axio").hex }}
            />
          </motion.div>

          {/* Auto-schedule note */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.18, duration: 0.45 }}
            className="glass-card p-4"
          >
            <div className="flex items-center gap-2">
              <Clapperboard size={14} className="text-axio-300" />
              <div className="text-[12.5px] font-semibold text-ink">Auto-publish</div>
              <span className="ml-auto rounded-md bg-amber-glow/12 px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-wider text-amber-glow">
                soon
              </span>
            </div>
            <p className="mt-2 text-[11.5px] leading-relaxed text-ink-faint">
              Scheduling drafts straight to X, Instagram, TikTok and YouTube is a connected integration. For now, every piece lands here publish-ready.
            </p>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
