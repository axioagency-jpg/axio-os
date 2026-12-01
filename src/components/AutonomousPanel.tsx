"use client";

import { useCallback, useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Power, Play, Activity, ShieldCheck, Gauge, Loader2 } from "lucide-react";
import { getJSON, postJSON } from "@/lib/client";
import { cn, relativeTime } from "@/lib/utils";

interface AutoStatus {
  autonomousMode: boolean;
  running: boolean;
  busy: boolean;
  runs: number;
  runCap: number;
  allowBuild: boolean;
  tickMs: number;
  log: { ts: number; text: string }[];
}

export function AutonomousPanel({ onChange }: { onChange?: () => void }) {
  const [s, setS] = useState<AutoStatus | null>(null);
  const [ticking, setTicking] = useState(false);

  const load = useCallback(() => {
    getJSON<AutoStatus>("/api/autonomous").then(setS).catch(() => {});
  }, []);

  useEffect(() => {
    load();
    const t = setInterval(load, 5000);
    return () => clearInterval(t);
  }, [load]);

  async function toggle() {
    const next = !s?.autonomousMode;
    await postJSON("/api/autonomous", { on: next }).catch(() => {});
    load();
    onChange?.();
  }

  async function runCycle() {
    setTicking(true);
    try {
      await postJSON("/api/autonomous/tick", {});
    } catch {
      /* ignore */
    } finally {
      setTicking(false);
      load();
      onChange?.();
    }
  }

  const on = s?.autonomousMode;

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass-card edge-light relative overflow-hidden p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span
            className={cn(
              "grid h-10 w-10 place-items-center rounded-xl transition",
              on ? "bg-emerald-glow/15 text-emerald-glow" : "bg-white/5 text-ink-faint",
            )}
            style={on ? { boxShadow: "0 0 28px -6px rgba(52,211,153,0.7)" } : undefined}
          >
            <Power size={18} />
          </span>
          <div>
            <div className="flex items-center gap-2 text-[15px] font-semibold text-ink">
              Autonomous Mode
              {on && (
                <span className="flex items-center gap-1.5 rounded-full bg-emerald-glow/10 px-2 py-0.5 text-[10px] font-medium text-emerald-glow">
                  <span className="status-dot bg-emerald-glow" /> {s?.busy ? "executing" : "live"}
                </span>
              )}
            </div>
            <div className="label-mono !text-[9px]">
              {on ? "brain is working the backlog independently" : "manual command · toggle to let the brain run"}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={runCycle}
            disabled={!on || ticking || s?.busy}
            className="flex items-center gap-1.5 rounded-xl border border-[var(--glass-border)] bg-white/[0.03] px-3.5 py-2 text-[12.5px] font-medium text-ink-soft transition hover:text-ink disabled:opacity-40"
          >
            {ticking || s?.busy ? <Loader2 size={14} className="animate-spin" /> : <Play size={14} />}
            Run cycle now
          </button>
          <button
            onClick={toggle}
            className={cn(
              "flex items-center gap-2 rounded-xl px-4 py-2 text-[12.5px] font-semibold transition",
              on
                ? "bg-emerald-glow/15 text-emerald-glow hover:bg-emerald-glow/25"
                : "bg-gradient-to-br from-axio-500 to-axio-700 text-white hover:brightness-110",
            )}
          >
            {on ? "Disengage" : "Engage Autonomy"}
          </button>
        </div>
      </div>

      {/* stats */}
      <div className="mt-4 grid grid-cols-3 gap-3">
        <Stat icon={<Gauge size={13} />} label="Cycles run" value={`${s?.runs ?? 0} / ${s?.runCap ?? 25}`} />
        <Stat icon={<Activity size={13} />} label="Cadence" value={`${Math.round((s?.tickMs ?? 60000) / 1000)}s`} />
        <Stat
          icon={<ShieldCheck size={13} />}
          label="Build agents"
          value={s?.allowBuild ? "allowed" : "guarded"}
          tone={s?.allowBuild ? "amber" : "emerald"}
        />
      </div>

      {/* activity log */}
      <div className="mt-4">
        <div className="label-mono mb-2">Autonomous Activity</div>
        <div className="no-scrollbar max-h-44 overflow-y-auto rounded-xl border border-[var(--glass-border)] bg-black/25 p-3 font-mono text-[11.5px] leading-relaxed">
          {!s?.log?.length ? (
            <div className="py-4 text-center text-ink-faint">
              {on ? "Standing by for the next cycle…" : "Engage autonomy to start the loop."}
            </div>
          ) : (
            s.log.map((l, i) => (
              <div key={i} className="flex gap-2 py-0.5">
                <span className="shrink-0 text-ink-faint">{relativeTime(l.ts)}</span>
                <span className="text-ink-soft">{l.text}</span>
              </div>
            ))
          )}
        </div>
      </div>

      {on && (
        <div className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-emerald-glow opacity-10 blur-3xl" />
      )}
    </motion.div>
  );
}

function Stat({
  icon,
  label,
  value,
  tone = "axio",
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  tone?: "axio" | "emerald" | "amber";
}) {
  const color = tone === "emerald" ? "#34d399" : tone === "amber" ? "#fbbf24" : "#a78bfa";
  return (
    <div className="rounded-xl border border-[var(--glass-border)] bg-white/[0.02] p-3">
      <div className="label-mono flex items-center gap-1.5">
        <span style={{ color }}>{icon}</span>
        {label}
      </div>
      <div className="mt-1 text-[15px] font-semibold text-ink">{value}</div>
    </div>
  );
}
