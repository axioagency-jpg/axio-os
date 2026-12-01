// ═══════════════════════════════════════════════════════════════
// AXIO OS — Brain orchestration
// Context assembly + structured mission planning.
// ═══════════════════════════════════════════════════════════════

import { BRAIN, SPECIALISTS } from "./agents";
import { getState } from "./store";
import { listProjects } from "./projects";
import type { AgentId } from "./types";

const AGENT_IDS = SPECIALISTS.map((a) => a.id);

/** JSON schema the Brain fills when converting a goal into missions. */
export const MISSION_PLAN_SCHEMA = {
  type: "object",
  additionalProperties: false,
  properties: {
    reply: {
      type: "string",
      description: "The Brain's sharp operator briefing to the founder (2-5 sentences).",
    },
    missions: {
      type: "array",
      minItems: 3,
      maxItems: 6,
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          title: { type: "string" },
          summary: { type: "string", description: "1-2 sentence mission summary." },
          priority: { type: "integer", minimum: 1, maximum: 5 },
          roiScore: { type: "integer", minimum: 0, maximum: 100 },
          agents: {
            type: "array",
            items: { type: "string", enum: AGENT_IDS },
            minItems: 1,
          },
          expectedImpact: { type: "string" },
          steps: { type: "array", items: { type: "string" }, minItems: 2, maxItems: 6 },
        },
        required: [
          "title",
          "summary",
          "priority",
          "roiScore",
          "agents",
          "expectedImpact",
          "steps",
        ],
      },
    },
  },
  required: ["reply", "missions"],
} as const;

export interface PlannedMission {
  title: string;
  summary: string;
  priority: number;
  roiScore: number;
  agents: AgentId[];
  expectedImpact: string;
  steps: string[];
}

export interface MissionPlan {
  reply: string;
  missions: PlannedMission[];
}

/** Build the system context the Brain sees: roster, memory, projects, state. */
export function brainContext(): string {
  const s = getState();
  const projects = listProjects();

  const roster = SPECIALISTS.map(
    (a) => `- ${a.id} (${a.name}, ${a.role}, brain: ${a.model}) — ${a.tagline}`,
  ).join("\n");

  const memory =
    s.memory
      .slice(0, 12)
      .map((m) => `- [${m.kind}] ${m.title}: ${m.body}`)
      .join("\n") || "- (empty)";

  const openMissions =
    s.missions
      .filter((m) => m.status !== "done")
      .slice(0, 10)
      .map((m) => `- [${m.status}] ${m.title} (P${m.priority}, ROI ${m.roiScore})`)
      .join("\n") || "- (none)";

  const proj =
    projects
      .slice(0, 18)
      .map((p) => `- ${p.name} (${p.type}${p.stack.length ? ", " + p.stack.join("/") : ""})`)
      .join("\n") || "- (none discovered)";

  return `══════ AXIO SYSTEM CONTEXT ══════
You command this roster of specialist agents (delegate by id):
${roster}

LONG-TERM MEMORY (most recent):
${memory}

OPEN MISSIONS:
${openMissions}

DISCOVERED PROJECT WORKSPACES (agents can operate inside these folders):
${proj}

AUTONOMOUS MODE: ${s.autonomousMode ? "ON" : "OFF"}
══════════════════════════════════`;
}

/** Compose the Brain's persona + live context for a conversational turn. */
export function brainSystemPrompt(): string {
  return `${BRAIN.systemPrompt}\n\n${brainContext()}`;
}

/** Prompt for the structured mission-planning call. */
export function missionPlanPrompt(goal: string): string {
  return `${brainContext()}

The founder's goal:
"""${goal}"""

As the AXIO Brain, do two things:
1) Write a short, decisive operator briefing ("reply") — acknowledge the goal and state the plan of attack.
2) Produce 3-6 concrete MISSIONS that, executed in order, achieve this goal. For each: a sharp title, a 1-2 sentence summary, priority (1=highest), an ROI score 0-100, the specialist agent id(s) that own it, the expected impact, and 2-6 concrete steps.

Prioritize the highest-leverage missions first. Assign real agents from the roster by id. Be specific to THIS goal — no generic filler.`;
}
