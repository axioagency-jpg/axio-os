// ═══════════════════════════════════════════════════════════════
// AXIO OS — persistent store (server-only)
// Simple JSON-file persistence under .axio/state.json. Holds the
// system's long-term memory: goals, missions, runs, chat, memory.
// ═══════════════════════════════════════════════════════════════

import fs from "node:fs";
import path from "node:path";
import type {
  AxioState,
  Goal,
  Mission,
  AgentRun,
  ChatMessage,
  MemoryEntry,
  Routine,
  BrainSession,
  AgentId,
} from "./types";

const DATA_DIR = path.resolve(process.cwd(), process.env.AXIO_DATA_DIR || ".axio");
const STATE_FILE = path.join(DATA_DIR, "state.json");

function ensureDir() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
}

function defaultRoutines(): Routine[] {
  const now = Date.now();
  const r = (
    id: string,
    name: string,
    agentId: Routine["agentId"],
    task: string,
    cadence: Routine["cadence"],
    hour: number,
    accent: Routine["accent"],
    weekday?: number,
  ): Routine => ({ id, name, agentId, task, cadence, hour, accent, weekday, enabled: false, createdAt: now });

  return [
    r("rt-standup", "Daily Brain Standup", "brain", "Review the current AXIO state, open missions and recent activity, then recommend the single highest-leverage action for today.", "daily", 9, "axio"),
    r("rt-leadsweep", "Lead Gen Sweep", "lead-gen", "Find 15 new high-fit leads in our target niche and rank them by ICP fit and reachability.", "weekdays", 10, "emerald"),
    r("rt-content", "Content Drop", "content", "Write today's social post in our brand voice — pick the format and topic with the best upside.", "daily", 12, "violet"),
    r("rt-pipeline", "Pipeline Hygiene", "crm", "Review the pipeline and produce today's prioritized follow-up list: who to contact and the exact next action.", "daily", 17, "emerald"),
    r("rt-competitor", "Competitor Watch", "research", "Check our top 3 competitors for any changes worth knowing and summarize what to do about it.", "weekly", 8, "cyan", 1),
  ];
}

function seed(): AxioState {
  return {
    goals: [],
    missions: [],
    runs: [],
    chat: [],
    sessions: [],
    routines: defaultRoutines(),
    memory: [
      {
        id: "seed-brand",
        kind: "brand",
        title: "AXIO — brand voice",
        body: "Confident, futuristic, founder-to-founder. No fluff. Speaks like an elite operator. Outcomes over activity.",
        tags: ["brand", "voice"],
        createdAt: Date.now(),
      },
    ],
    metrics: {
      revenueMrr: 0,
      revenueDelta: 0,
      activeMissions: 0,
      agentsWorking: 0,
      agentsTotal: 10,
      leadsInPipeline: 0,
      openProjects: 0,
      recentWins: [],
    },
    autonomousMode: false,
  };
}

// Single process-wide state object shared across ALL module instances.
// Next.js may instantiate this module more than once (separate per-route
// bundles); without a globalThis singleton each copy would keep its own
// cache and clobber the others' writes on persist. This guarantees one
// authoritative in-memory state for the whole server process.
const _g = globalThis as unknown as { __axioState?: AxioState };

// Backfill keys added in newer versions onto an existing state object so a
// long-running server (or a cached singleton) never crashes on a missing field.
function migrate(s: AxioState): AxioState {
  if (!s.routines) s.routines = defaultRoutines();
  if (!s.goals) s.goals = [];
  if (!s.missions) s.missions = [];
  if (!s.runs) s.runs = [];
  if (!s.chat) s.chat = [];
  if (!s.sessions) s.sessions = [];
  for (const ses of s.sessions) if (!ses.agentId) ses.agentId = "brain";
  if (!s.memory) s.memory = [];
  return s;
}

export function getState(): AxioState {
  if (_g.__axioState) return migrate(_g.__axioState);
  ensureDir();
  let s: AxioState;
  if (fs.existsSync(STATE_FILE)) {
    try {
      // merge any newly-added top-level keys onto the persisted state
      s = { ...seed(), ...(JSON.parse(fs.readFileSync(STATE_FILE, "utf8")) as AxioState) };
    } catch {
      s = seed();
    }
  } else {
    s = seed();
  }
  // Heal runs that were mid-flight when the process last stopped.
  for (const r of s.runs || []) {
    if (r.status === "working" || r.status === "thinking") {
      r.status = "error";
      r.endedAt = r.endedAt || Date.now();
    }
  }
  _g.__axioState = migrate(s);
  if (!fs.existsSync(STATE_FILE)) persist();
  return _g.__axioState;
}

function persist() {
  ensureDir();
  if (_g.__axioState) {
    fs.writeFileSync(STATE_FILE, JSON.stringify(_g.__axioState, null, 2), "utf8");
  }
}

export function saveState(mutator: (s: AxioState) => void): AxioState {
  const s = getState();
  mutator(s);
  recomputeMetrics(s);
  persist();
  return s;
}

function recomputeMetrics(s: AxioState) {
  s.metrics.activeMissions = s.missions.filter(
    (m) => m.status === "active" || m.status === "queued",
  ).length;
  s.metrics.agentsWorking = new Set(
    s.runs.filter((r) => r.status === "working").map((r) => r.agentId),
  ).size;
}

// ── id helper (no external dep) ──
export function id(prefix = ""): string {
  const rnd = Math.floor(performance.now() * 1000).toString(36);
  const tail = Math.abs((Date.now() ^ (performance.now() | 0)) % 0xffffff).toString(36);
  return `${prefix}${rnd}${tail}`;
}

// ── mutations ──
export function addGoal(text: string): Goal {
  const g: Goal = { id: id("goal_"), text, createdAt: Date.now(), missionIds: [] };
  saveState((s) => s.goals.unshift(g));
  return g;
}

export function addMissions(missions: Mission[]) {
  saveState((s) => {
    s.missions.unshift(...missions);
    const goal = s.goals.find((g) => g.id === missions[0]?.goalId);
    if (goal) goal.missionIds.push(...missions.map((m) => m.id));
  });
}

export function updateMission(missionId: string, patch: Partial<Mission>) {
  saveState((s) => {
    const m = s.missions.find((x) => x.id === missionId);
    if (m) Object.assign(m, patch, { updatedAt: Date.now() });
  });
}

export function addRun(run: AgentRun) {
  saveState((s) => {
    s.runs.unshift(run);
    if (s.runs.length > 200) s.runs.length = 200;
  });
}

export function updateRun(runId: string, patch: Partial<AgentRun>) {
  saveState((s) => {
    const r = s.runs.find((x) => x.id === runId);
    if (r) Object.assign(r, patch);
  });
}

export function addChat(msg: ChatMessage) {
  saveState((s) => {
    s.chat.push(msg);
    if (s.chat.length > 500) s.chat.splice(0, s.chat.length - 500);
  });
}

export function addMemory(entry: MemoryEntry) {
  saveState((s) => s.memory.unshift(entry));
}

export function setAutonomous(on: boolean) {
  saveState((s) => (s.autonomousMode = on));
}

// ── routines ──
export function addRoutine(routine: Routine) {
  saveState((s) => s.routines.unshift(routine));
}

export function updateRoutine(routineId: string, patch: Partial<Routine>) {
  saveState((s) => {
    const r = s.routines.find((x) => x.id === routineId);
    if (r) Object.assign(r, patch);
  });
}

export function deleteRoutine(routineId: string) {
  saveState((s) => {
    s.routines = s.routines.filter((r) => r.id !== routineId);
  });
}

// ── sessions (per agent; "brain" for the Brain) ──
export function createSession(firstMessage?: string, agentId: AgentId = "brain"): BrainSession {
  const title = (firstMessage || "").trim().slice(0, 60) || "New session";
  const session: BrainSession = {
    id: id("ses_"),
    agentId,
    title,
    createdAt: Date.now(),
    updatedAt: Date.now(),
    messages: [],
  };
  saveState((s) => s.sessions.unshift(session));
  return session;
}

export function getSession(sessionId: string): BrainSession | undefined {
  return getState().sessions.find((x) => x.id === sessionId);
}

export function getLatestSession(agentId: AgentId): BrainSession | undefined {
  return getState()
    .sessions.filter((s) => s.agentId === agentId)
    .sort((a, b) => b.updatedAt - a.updatedAt)[0];
}

export function appendToSession(sessionId: string, msg: ChatMessage) {
  saveState((s) => {
    const session = s.sessions.find((x) => x.id === sessionId);
    if (!session) return;
    session.messages.push(msg);
    session.updatedAt = Date.now();
    if (session.title === "New session" && msg.role === "user") {
      session.title = msg.content.trim().slice(0, 60);
    }
  });
}

export function listSessions(agentId?: AgentId) {
  return getState()
    .sessions.filter((s) => !agentId || s.agentId === agentId)
    .map((s) => ({
      id: s.id,
      agentId: s.agentId,
      title: s.title,
      createdAt: s.createdAt,
      updatedAt: s.updatedAt,
      count: s.messages.length,
      preview: s.messages[s.messages.length - 1]?.content.slice(0, 90) || "",
    }));
}

export function deleteSession(sessionId: string) {
  saveState((s) => {
    s.sessions = s.sessions.filter((x) => x.id !== sessionId);
  });
}
