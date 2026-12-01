// ═══════════════════════════════════════════════════════════════
// AXIO OS — Scheduler (server-only)
// Fires routines on a real cadence. A globalThis-singleton interval
// checks every minute which enabled routines are due and dispatches
// the owning agent. Survives Next.js HMR; runs once per process.
// ═══════════════════════════════════════════════════════════════

import { getState, addRun, updateRun, updateRoutine, addChat, id } from "./store";
import { runAgentText } from "./claude-engine";
import { getAgent } from "./agents";
import type { AgentRun, Routine } from "./types";

const CHECK_MS = Number(process.env.AXIO_SCHEDULER_CHECK_MS || 60_000);
const RUN_CAP = Number(process.env.AXIO_SCHEDULER_RUN_CAP || 50);
const ALLOW_BUILD = process.env.AXIO_AUTONOMOUS_ALLOW_BUILD === "true";

interface SchedState {
  interval: ReturnType<typeof setInterval> | null;
  busy: boolean;
  runs: number;
  log: { ts: number; text: string }[];
}

const g = globalThis as unknown as { __axioSched?: SchedState };
function st(): SchedState {
  if (!g.__axioSched) g.__axioSched = { interval: null, busy: false, runs: 0, log: [] };
  return g.__axioSched;
}
function logLine(text: string) {
  const s = st();
  s.log.unshift({ ts: Date.now(), text });
  if (s.log.length > 50) s.log.length = 50;
}

function sameDay(a: Date | null, b: Date): boolean {
  return (
    !!a &&
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export function isDue(r: Routine, now: number): boolean {
  if (!r.enabled) return false;
  const d = new Date(now);
  const hour = d.getHours();
  const day = d.getDay();
  const last = r.lastRun ? new Date(r.lastRun) : null;
  switch (r.cadence) {
    case "hourly":
      return !r.lastRun || now - r.lastRun >= 55 * 60_000;
    case "daily":
      return hour >= r.hour && !sameDay(last, d);
    case "weekdays":
      return day >= 1 && day <= 5 && hour >= r.hour && !sameDay(last, d);
    case "weekly":
      return day === (r.weekday ?? 1) && hour >= r.hour && !sameDay(last, d);
    default:
      return false;
  }
}

/** Next fire time (timestamp) for display. */
export function nextRunAt(r: Routine, now = Date.now()): number {
  const base = new Date(now);
  const mk = (daysAhead: number, hour: number) => {
    const d = new Date(base);
    d.setDate(d.getDate() + daysAhead);
    d.setHours(hour, 0, 0, 0);
    return d.getTime();
  };
  if (r.cadence === "hourly") {
    const d = new Date(now);
    d.setHours(d.getHours() + 1, 0, 0, 0);
    return d.getTime();
  }
  for (let i = 0; i < 14; i++) {
    const cand = new Date(mk(i, r.hour));
    const day = cand.getDay();
    if (cand.getTime() <= now) continue;
    if (r.cadence === "weekdays" && (day === 0 || day === 6)) continue;
    if (r.cadence === "weekly" && day !== (r.weekday ?? 1)) continue;
    return cand.getTime();
  }
  return mk(1, r.hour);
}

async function runRoutine(r: Routine, manual = false): Promise<{ ok: boolean; note: string }> {
  const s = st();
  const agent = getAgent(r.agentId);
  if (!agent) return { ok: false, note: "unknown agent" };
  if (s.runs >= RUN_CAP) return { ok: false, note: "run cap reached" };

  s.busy = true;
  s.runs += 1;
  const runId = id("run_");
  const run: AgentRun = {
    id: runId,
    agentId: r.agentId,
    prompt: r.task,
    status: "working",
    output: "",
    events: [],
    startedAt: Date.now(),
  };
  addRun(run);
  logLine(`${manual ? "▶(manual)" : "▶"} ${r.name} · ${agent.name}`);

  try {
    const { text, costUsd } = await runAgentText({
      prompt: `Scheduled routine: "${r.name}".\n\n${r.task}\n\nProduce the concrete, ready-to-use deliverable now.`,
      systemPrompt: agent.systemPrompt,
      model: agent.model,
      allowedTools: agent.allowedTools,
      autonomous: agent.worksInProject && ALLOW_BUILD,
      timeoutMs: 300_000,
    });
    updateRun(runId, { status: "done", output: text, endedAt: Date.now(), costUsd });
    updateRoutine(r.id, { lastRun: Date.now(), lastRunId: runId });
    addChat({
      id: id("msg_"),
      role: "agent",
      agentId: r.agentId,
      content: `[routine · ${r.name}]\n\n${text}`,
      ts: Date.now(),
    });
    logLine(`✓ ${r.name} completed`);
    return { ok: true, note: "done" };
  } catch (e) {
    updateRun(runId, { status: "error", endedAt: Date.now() });
    updateRoutine(r.id, { lastRun: Date.now(), lastRunId: runId });
    logLine(`✗ ${r.name} failed: ${(e as Error).message}`);
    return { ok: false, note: (e as Error).message };
  } finally {
    s.busy = false;
  }
}

export async function tick(): Promise<{ ran: boolean; note: string }> {
  const s = st();
  if (s.busy) return { ran: false, note: "busy" };
  const now = Date.now();
  const due = getState().routines.filter((r) => isDue(r, now));
  if (!due.length) return { ran: false, note: "nothing due" };
  // one routine per tick to bound spend
  const r = due[0];
  const res = await runRoutine(r);
  return { ran: res.ok, note: res.note };
}

export async function runRoutineNow(routineId: string): Promise<{ ok: boolean; note: string }> {
  const r = getState().routines.find((x) => x.id === routineId);
  if (!r) return { ok: false, note: "not found" };
  if (st().busy) return { ok: false, note: "scheduler busy" };
  return runRoutine(r, true);
}

export function ensureScheduler() {
  const s = st();
  if (s.interval) return;
  s.interval = setInterval(() => void tick(), CHECK_MS);
  logLine("Scheduler online — watching routines.");
}

export function stopScheduler() {
  const s = st();
  if (s.interval) {
    clearInterval(s.interval);
    s.interval = null;
  }
}

export function schedulerStatus() {
  const s = st();
  return {
    running: Boolean(s.interval),
    busy: s.busy,
    runs: s.runs,
    runCap: RUN_CAP,
    checkMs: CHECK_MS,
    log: s.log.slice(0, 20),
  };
}
