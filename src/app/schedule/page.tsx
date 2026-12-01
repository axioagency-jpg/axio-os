"use client";

import { useCallback, useEffect, useState } from "react";
import { motion } from "framer-motion";
import Link from "next/link";
import { CalendarClock, Play, Loader2, Clock, Plus, X, Zap } from "lucide-react";
import { AGENT_MAP, ALL_AGENTS } from "@/lib/agents";
import { AgentIcon } from "@/components/AgentIcon";
import { getJSON, postJSON } from "@/lib/client";
import { cn, accent, relativeTime } from "@/lib/utils";
import type { AccentToken, AgentId, RoutineCadence } from "@/lib/types";

interface Routine {
  id: string;
  name: string;
  agentId: AgentId;
  task: string;
  cadence: RoutineCadence;
  hour: number;
  weekday?: number;
  accent: AccentToken;
  enabled: boolean;
  lastRun?: number;
  nextRun?: number | null;
}
interface Sched {
  routines: Routine[];
  running: boolean;
  busy: boolean;
  runs: number;
  runCap: number;
  log: { ts: number; text: string }[];
}

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const CADENCE_LABEL: Record<RoutineCadence, string> = {
  hourly: "Hourly",
  daily: "Daily",
  weekdays: "Weekdays",
  weekly: "Weekly",
};

function fmtHour(h: number) {
  const ampm = h < 12 ? "AM" : "PM";
  const hr = h % 12 === 0 ? 12 : h % 12;
  return `${hr}:00 ${ampm}`;
}
// DAYS index (Mon=0) -> JS weekday (Sun=0)
const dayCols = (r: Routine): number[] => {
  if (r.cadence === "daily" || r.cadence === "hourly") return [0, 1, 2, 3, 4, 5, 6];
  if (r.cadence === "weekdays") return [0, 1, 2, 3, 4];
  const js = r.weekday ?? 1; // Sun=0..Sat=6
  return [js === 0 ? 6 : js - 1];
};

export default function SchedulePage() {
  const [s, setS] = useState<Sched | null>(null);
  const [running, setRunning] = useState<string | null>(null);
  const [todayCol, setTodayCol] = useState<number>(-1);
  const [showAdd, setShowAdd] = useState(false);

  const load = useCallback(() => {
    getJSON<Sched>("/api/schedule").then(setS).catch(() => {});
  }, []);

  useEffect(() => {
    load();
    const js = new Date().getDay();
    setTodayCol(js === 0 ? 6 : js - 1);
    const t = setInterval(load, 6000);
    return () => clearInterval(t);
  }, [load]);

  async function toggle(r: Routine) {
    setS((cur) =>
      cur ? { ...cur, routines: cur.routines.map((x) => (x.id === r.id ? { ...x, enabled: !x.enabled } : x)) } : cur,
    );
    await postJSON("/api/schedule", { action: "toggle", id: r.id, enabled: !r.enabled }).catch(() => {});
    load();
  }
  async function runNow(r: Routine) {
    setRunning(r.id);
    try {
      await postJSON("/api/schedule", { action: "run-now", id: r.id });
    } catch {
      /* ignore */
    } finally {
      setRunning(null);
      load();
    }
  }

  const routines = s?.routines ?? [];
  const enabled = routines.filter((r) => r.enabled);

  return (
    <div className="mx-auto max-w-[1400px] px-7 py-7">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="label-mono">Automation Cadence</div>
          <h1 className="mt-1 text-[28px] font-semibold tracking-tight gradient-text">Schedule</h1>
          <p className="mt-1 max-w-2xl text-[13.5px] text-ink-soft">
            Routines that fire on their own. Enable one and the scheduler dispatches the agent on schedule — even while you sleep.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="flex items-center gap-1.5 rounded-full bg-emerald-glow/10 px-3 py-1.5 text-[11px] font-medium text-emerald-glow">
            <span className="status-dot bg-emerald-glow" /> scheduler {s?.running ? "online" : "…"}
          </span>
          <button
            onClick={() => setShowAdd(true)}
            className="flex items-center gap-1.5 rounded-xl bg-gradient-to-br from-axio-500 to-axio-700 px-3.5 py-2 text-[12.5px] font-semibold text-white transition hover:brightness-110"
          >
            <Plus size={14} /> New routine
          </button>
        </div>
      </div>

      {/* Week grid */}
      <div className="glass-card edge-light mt-6 overflow-x-auto p-4">
        <div className="label-mono mb-3 flex items-center gap-1.5">
          <CalendarClock size={12} /> This week · {enabled.length} active
        </div>
        <div className="grid min-w-[760px] grid-cols-7 gap-2">
          {DAYS.map((d, col) => (
            <div key={d} className="flex flex-col gap-2">
              <div
                className={cn(
                  "rounded-lg py-1.5 text-center text-[11px] font-semibold uppercase tracking-wider",
                  col === todayCol ? "bg-axio-500/20 text-axio-200" : "text-ink-faint",
                )}
              >
                {d}
              </div>
              <div className="space-y-1.5">
                {enabled
                  .filter((r) => dayCols(r).includes(col))
                  .sort((a, b) => a.hour - b.hour)
                  .map((r) => {
                    const a = accent(r.accent);
                    return (
                      <div
                        key={r.id}
                        className="rounded-lg border px-2 py-1.5"
                        style={{ borderColor: `rgba(${a.rgb},0.3)`, background: `rgba(${a.rgb},0.08)` }}
                        title={`${r.name} · ${fmtHour(r.hour)}`}
                      >
                        <div className="flex items-center gap-1 text-[10px]" style={{ color: a.hex }}>
                          <Clock size={9} /> {r.cadence === "hourly" ? "hourly" : fmtHour(r.hour)}
                        </div>
                        <div className="mt-0.5 truncate text-[11px] font-medium text-ink">{r.name}</div>
                      </div>
                    );
                  })}
                {enabled.filter((r) => dayCols(r).includes(col)).length === 0 && (
                  <div className="rounded-lg border border-dashed border-white/5 py-3 text-center text-[10px] text-ink-faint/50">—</div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Routine list */}
      <div className="mt-6 grid grid-cols-1 gap-3 lg:grid-cols-2">
        {routines.map((r, i) => {
          const agent = AGENT_MAP[r.agentId];
          const a = accent(r.accent);
          return (
            <motion.div
              key={r.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.04 }}
              className="glass-card flex flex-col p-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  {agent && <AgentIcon icon={agent.icon} accentToken={r.accent} size={16} />}
                  <div>
                    <div className="text-[14px] font-semibold text-ink">{r.name}</div>
                    <div className="label-mono mt-0.5">
                      {agent?.name} · {CADENCE_LABEL[r.cadence]}
                      {r.cadence !== "hourly" && ` · ${fmtHour(r.hour)}`}
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => toggle(r)}
                  className={cn("h-5 w-9 shrink-0 rounded-full p-0.5 transition", r.enabled ? "" : "bg-white/10")}
                  style={r.enabled ? { background: `rgba(${a.rgb},0.5)` } : undefined}
                  aria-label="toggle routine"
                >
                  <span className={cn("block h-4 w-4 rounded-full bg-white transition-transform", r.enabled && "translate-x-4")} />
                </button>
              </div>

              <p className="mt-2.5 line-clamp-2 text-[12px] text-ink-soft">{r.task}</p>

              <div className="mt-3 flex items-center justify-between">
                <div className="label-mono !text-[9px]">
                  {r.lastRun ? `last ${relativeTime(r.lastRun)}` : "never run"}
                  {r.enabled && r.nextRun ? ` · next ${relativeTime(r.nextRun)}` : ""}
                </div>
                <div className="flex items-center gap-2">
                  {agent && agent.id !== "brain" && (
                    <Link href={`/agents?focus=${r.agentId}`} className="text-[11px] text-axio-300 hover:text-axio-200">
                      open agent
                    </Link>
                  )}
                  <button
                    onClick={() => runNow(r)}
                    disabled={running === r.id || s?.busy}
                    className="flex items-center gap-1.5 rounded-lg border border-[var(--glass-border)] bg-white/[0.03] px-2.5 py-1.5 text-[11.5px] font-medium text-ink-soft transition hover:text-ink disabled:opacity-40"
                  >
                    {running === r.id ? <Loader2 size={12} className="animate-spin" /> : <Play size={12} />}
                    Run now
                  </button>
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Scheduler activity */}
      <div className="glass-card edge-light mt-6 p-4">
        <div className="label-mono mb-2 flex items-center gap-1.5">
          <Zap size={12} /> Scheduler activity · {s?.runs ?? 0}/{s?.runCap ?? 50} runs
        </div>
        <div className="no-scrollbar max-h-40 overflow-y-auto rounded-xl border border-[var(--glass-border)] bg-black/25 p-3 font-mono text-[11.5px] leading-relaxed">
          {!s?.log?.length ? (
            <div className="py-3 text-center text-ink-faint">No routine activity yet. Enable a routine or hit “Run now”.</div>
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

      {showAdd && <AddRoutine onClose={() => setShowAdd(false)} onCreated={load} />}
    </div>
  );
}

function AddRoutine({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
  const agents = ALL_AGENTS;
  const [name, setName] = useState("");
  const [agentId, setAgentId] = useState<AgentId>("content");
  const [cadence, setCadence] = useState<RoutineCadence>("daily");
  const [hour, setHour] = useState(9);
  const [task, setTask] = useState("");
  const [saving, setSaving] = useState(false);

  async function save() {
    if (!name.trim() || !task.trim()) return;
    setSaving(true);
    const a = AGENT_MAP[agentId];
    await postJSON("/api/schedule", {
      action: "create",
      name,
      agentId,
      cadence,
      hour,
      task,
      accent: a?.accent || "axio",
      enabled: true,
    }).catch(() => {});
    setSaving(false);
    onCreated();
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/60 backdrop-blur-sm p-4" onClick={onClose}>
      <div className="glass-strong w-full max-w-md rounded-2xl border border-[var(--glass-border)] p-5" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <div className="text-[15px] font-semibold text-ink">New routine</div>
          <button onClick={onClose} className="grid h-8 w-8 place-items-center rounded-lg text-ink-faint hover:bg-white/5"><X size={16} /></button>
        </div>
        <div className="mt-4 space-y-3">
          <Field label="Name">
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Weekly Newsletter" className="axio-input" />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Agent">
              <select value={agentId} onChange={(e) => setAgentId(e.target.value as AgentId)} className="axio-input">
                {agents.map((a) => (
                  <option key={a.id} value={a.id} className="bg-surface">{a.name}</option>
                ))}
              </select>
            </Field>
            <Field label="Cadence">
              <select value={cadence} onChange={(e) => setCadence(e.target.value as RoutineCadence)} className="axio-input">
                {(["daily", "weekdays", "weekly", "hourly"] as RoutineCadence[]).map((c) => (
                  <option key={c} value={c} className="bg-surface">{CADENCE_LABEL[c]}</option>
                ))}
              </select>
            </Field>
          </div>
          {cadence !== "hourly" && (
            <Field label={`Time · ${fmtHour(hour)}`}>
              <input type="range" min={0} max={23} value={hour} onChange={(e) => setHour(Number(e.target.value))} className="w-full accent-axio-500" />
            </Field>
          )}
          <Field label="Task">
            <textarea value={task} onChange={(e) => setTask(e.target.value)} rows={3} placeholder="What should the agent do each run?" className="axio-input resize-none" />
          </Field>
        </div>
        <div className="mt-4 flex justify-end gap-2">
          <button onClick={onClose} className="rounded-xl px-4 py-2 text-[13px] text-ink-soft hover:text-ink">Cancel</button>
          <button
            onClick={save}
            disabled={saving || !name.trim() || !task.trim()}
            className="flex items-center gap-1.5 rounded-xl bg-gradient-to-br from-axio-500 to-axio-700 px-4 py-2 text-[13px] font-semibold text-white disabled:opacity-40"
          >
            {saving ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />} Create &amp; enable
          </button>
        </div>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <div className="label-mono mb-1.5">{label}</div>
      {children}
    </label>
  );
}
