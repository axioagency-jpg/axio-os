// ═══════════════════════════════════════════════════════════════
// AXIO OS — Autonomous Orchestrator (server-only)
// When Autonomous Mode is ON, the Brain works the mission backlog on
// a cadence: pick the highest-leverage mission, dispatch the owning
// agent, capture the deliverable, advance the mission. Safety rails:
//   • file-writing agents are skipped unless AXIO_AUTONOMOUS_ALLOW_BUILD=true
//   • a per-process run cap prevents runaway subscription usage
// A singleton on globalThis survives Next.js HMR.
// ═══════════════════════════════════════════════════════════════

import { getState, addRun, updateRun, updateMission, addChat, id } from "./store";
import { runAgentText } from "./claude-engine";
import { getAgent } from "./agents";
import type { AgentId, AgentRun, Mission } from "./types";

const TICK_MS = Number(process.env.AXIO_AUTONOMOUS_TICK_MS || 60_000);
const RUN_CAP = Number(process.env.AXIO_AUTONOMOUS_RUN_CAP || 25);
const ALLOW_BUILD = process.env.AXIO_AUTONOMOUS_ALLOW_BUILD === "true";

interface AutoState {
  interval: ReturnType<typeof setInterval> | null;
  busy: boolean;
  runs: number;
  log: { ts: number; text: string }[];
}

const g = globalThis as unknown as { __axioAuto?: AutoState };
function st(): AutoState {
  if (!g.__axioAuto) g.__axioAuto = { interval: null, busy: false, runs: 0, log: [] };
  return g.__axioAuto;
}

function logLine(text: string) {
  const s = st();
  s.log.unshift({ ts: Date.now(), text });
  if (s.log.length > 50) s.log.length = 50;
}

function agentAllowed(agentId: AgentId): boolean {
  const a = getAgent(agentId);
  if (!a) return false;
  if (a.worksInProject && !ALLOW_BUILD) return false; // skip file-writers unless opted in
  return true;
}

function pickMission(missions: Mission[]): { mission: Mission; agentId: AgentId } | null {
  const candidates = missions
    .filter((m) => m.status === "active" || m.status === "queued")
    .sort((a, b) => a.priority - b.priority || b.roiScore - a.roiScore);
  for (const m of candidates) {
    const agentId = m.agents.find(agentAllowed);
    if (agentId) return { mission: m, agentId };
  }
  return null;
}

function missionPrompt(m: Mission): string {
  return `Autonomous execution mode. You are working a live mission for the founder.

MISSION: "${m.title}"
${m.summary}
Expected impact: ${m.expectedImpact}
Steps:
${m.steps.map((s, i) => `${i + 1}. ${s}`).join("\n")}

Execute YOUR part of this mission right now and produce the concrete, ready-to-use deliverable (copy, list, plan, code, or analysis) — not a description of what you would do. Be specific and complete.`;
}

export async function tick(): Promise<{ ran: boolean; note: string }> {
  const s = st();
  const state = getState();
  if (!state.autonomousMode) {
    stopAutonomous();
    return { ran: false, note: "autonomous off" };
  }
  if (s.busy) return { ran: false, note: "busy" };
  if (s.runs >= RUN_CAP) {
    logLine(`Run cap (${RUN_CAP}) reached — pausing autonomous execution.`);
    return { ran: false, note: "run cap reached" };
  }

  const pick = pickMission(state.missions);
  if (!pick) {
    logLine("No actionable missions in the backlog. Standing by.");
    return { ran: false, note: "no actionable missions" };
  }

  const { mission, agentId } = pick;
  const agent = getAgent(agentId)!;
  s.busy = true;
  s.runs += 1;

  const runId = id("run_");
  const run: AgentRun = {
    id: runId,
    agentId,
    missionId: mission.id,
    prompt: missionPrompt(mission),
    status: "working",
    output: "",
    events: [],
    startedAt: Date.now(),
  };
  addRun(run);
  updateMission(mission.id, { status: "active" });
  logLine(`▶ ${agent.name} → "${mission.title}"`);

  try {
    const { text, costUsd } = await runAgentText({
      prompt: run.prompt,
      systemPrompt: agent.systemPrompt,
      model: agent.model,
      allowedTools: agent.allowedTools,
      timeoutMs: 300_000,
    });
    updateRun(runId, { status: "done", output: text, endedAt: Date.now(), costUsd });
    updateMission(mission.id, { status: "review" });
    addChat({
      id: id("msg_"),
      role: "agent",
      agentId,
      content: `[autonomous · ${mission.title}]\n\n${text}`,
      ts: Date.now(),
    });
    logLine(`✓ ${agent.name} completed "${mission.title}" → review`);
    return { ran: true, note: `ran ${agent.name} on ${mission.title}` };
  } catch (e) {
    updateRun(runId, { status: "error", endedAt: Date.now() });
    updateMission(mission.id, { status: "blocked" });
    logLine(`✗ ${agent.name} failed on "${mission.title}": ${(e as Error).message}`);
    return { ran: false, note: `error: ${(e as Error).message}` };
  } finally {
    s.busy = false;
  }
}

export function startAutonomous() {
  const s = st();
  if (s.interval) return;
  logLine("Autonomous mode engaged — Brain is now operating independently.");
  // first tick soon, then on cadence
  setTimeout(() => void tick(), 2_500);
  s.interval = setInterval(() => void tick(), TICK_MS);
}

export function stopAutonomous() {
  const s = st();
  if (s.interval) {
    clearInterval(s.interval);
    s.interval = null;
    logLine("Autonomous mode disengaged.");
  }
}

export function autonomousStatus() {
  const s = st();
  return {
    running: Boolean(s.interval),
    busy: s.busy,
    runs: s.runs,
    runCap: RUN_CAP,
    allowBuild: ALLOW_BUILD,
    tickMs: TICK_MS,
    log: s.log.slice(0, 20),
  };
}

export function resetAutonomousCounter() {
  st().runs = 0;
}
