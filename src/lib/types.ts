// ═══════════════════════════════════════════════════════════════
// AXIO OS — shared domain types
// ═══════════════════════════════════════════════════════════════

export type ModelAlias = "opus" | "sonnet" | "haiku";

export type AgentId =
  | "brain"
  | "app-builder"
  | "website"
  | "lead-gen"
  | "sales"
  | "email"
  | "video"
  | "content"
  | "research"
  | "crm"
  | "automation"
  | "cold-caller";

export type AgentStatus = "idle" | "working" | "thinking" | "blocked" | "done" | "error";

export interface AgentCapability {
  label: string;
  /** Whether this capability is fully live or simulated/stubbed in v1. */
  live: boolean;
}

export interface AgentDef {
  id: AgentId;
  name: string;
  role: string;            // short uppercase role label, e.g. "BUILD SYSTEM"
  tagline: string;         // one-line description
  description: string;     // longer description for the agent profile
  model: ModelAlias;
  /** tailwind-ish accent token used for glow/icon, e.g. "axio" | "cyan" | "emerald" */
  accent: AccentToken;
  icon: string;            // lucide-react icon name
  capabilities: AgentCapability[];
  /** Tools the agent is allowed to use when run via Claude Code. */
  allowedTools: string[];
  /** Whether this agent operates inside a chosen project folder. */
  worksInProject: boolean;
  systemPrompt: string;
  /** If set, this agent's card routes to a dedicated page (e.g. the voice
   *  Cold Calls panel) instead of opening the Claude chat runner. */
  href?: string;
}

export type AccentToken =
  | "axio"
  | "cyan"
  | "emerald"
  | "amber"
  | "rose"
  | "blue"
  | "violet";

export type MissionStatus =
  | "proposed"
  | "queued"
  | "active"
  | "blocked"
  | "review"
  | "done";

export interface Mission {
  id: string;
  goalId: string;
  title: string;
  summary: string;
  priority: 1 | 2 | 3 | 4 | 5; // 1 = highest
  roiScore: number;            // 0-100
  status: MissionStatus;
  agents: AgentId[];
  expectedImpact: string;
  steps: string[];
  createdAt: number;
  updatedAt: number;
}

export interface Goal {
  id: string;
  text: string;
  createdAt: number;
  missionIds: string[];
}

export interface ProjectInfo {
  id: string;
  name: string;
  path: string;
  type: string;              // "Next.js" | "Node" | "Python" | "Git repo" | "Folder" ...
  stack: string[];           // detected tech badges
  lastModified: number;
  gitBranch?: string;
  hasGit: boolean;
  fileCount?: number;
  description?: string;
}

export type RunPhase = "init" | "streaming" | "tool" | "done" | "error";

export interface AgentRunEvent {
  type:
    | "status"
    | "text"
    | "tool"
    | "result"
    | "error"
    | "init"
    | "thinking";
  agentId?: AgentId;
  data: string;
  ts: number;
}

export interface AgentRun {
  id: string;
  agentId: AgentId;
  missionId?: string;
  projectPath?: string;
  prompt: string;
  status: AgentStatus;
  output: string;
  events: AgentRunEvent[];
  startedAt: number;
  endedAt?: number;
  costUsd?: number;
}

export interface ChatMessage {
  id: string;
  role: "user" | "brain" | "agent";
  agentId?: AgentId;
  content: string;
  ts: number;
  /** structured side-effects the brain decided on this turn */
  missionsCreated?: string[];
  delegatedTo?: AgentId[];
}

export interface BrainSession {
  id: string;
  agentId: AgentId; // which agent this conversation belongs to ("brain" for the Brain)
  title: string;
  createdAt: number;
  updatedAt: number;
  messages: ChatMessage[];
}

export interface MemoryEntry {
  id: string;
  kind:
    | "goal"
    | "client"
    | "offer"
    | "campaign"
    | "brand"
    | "product"
    | "win"
    | "lesson"
    | "note";
  title: string;
  body: string;
  tags: string[];
  createdAt: number;
}

export type RoutineCadence = "hourly" | "daily" | "weekdays" | "weekly";

export interface Routine {
  id: string;
  name: string;
  agentId: AgentId;
  task: string; // the prompt handed to the agent each run
  cadence: RoutineCadence;
  hour: number; // 0-23 local hour to fire (ignored for hourly)
  weekday?: number; // 0=Sun..6=Sat, for weekly
  accent: AccentToken;
  enabled: boolean;
  lastRun?: number;
  lastRunId?: string;
  createdAt: number;
}

export interface DashboardMetrics {
  revenueMrr: number;
  revenueDelta: number;
  activeMissions: number;
  agentsWorking: number;
  agentsTotal: number;
  leadsInPipeline: number;
  openProjects: number;
  recentWins: string[];
}

export interface AxioState {
  goals: Goal[];
  missions: Mission[];
  runs: AgentRun[];
  chat: ChatMessage[];
  sessions: BrainSession[];
  memory: MemoryEntry[];
  routines: Routine[];
  metrics: DashboardMetrics;
  autonomousMode: boolean;
}
