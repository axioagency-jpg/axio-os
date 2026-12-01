import { NextResponse } from "next/server";
import { runAgentJson } from "@/lib/claude-engine";
import { MISSION_PLAN_SCHEMA, missionPlanPrompt, type MissionPlan } from "@/lib/brain";
import { addGoal, addMissions, addChat, id } from "@/lib/store";
import type { Mission } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 600;

const MODEL = (process.env.AXIO_BRAIN_MODEL as "opus" | "sonnet" | "haiku") || "opus";

export async function POST(req: Request) {
  const { goal } = await req.json();
  if (!goal || typeof goal !== "string") {
    return NextResponse.json({ error: "missing goal" }, { status: 400 });
  }

  const g = addGoal(goal);

  try {
    const plan = await runAgentJson<MissionPlan>({
      prompt: missionPlanPrompt(goal),
      schema: MISSION_PLAN_SCHEMA,
      model: MODEL,
      timeoutMs: 240_000,
    });

    const now = Date.now();
    const missions: Mission[] = plan.missions.map((m, i) => ({
      id: id("mis_"),
      goalId: g.id,
      title: m.title,
      summary: m.summary,
      priority: Math.min(5, Math.max(1, m.priority)) as Mission["priority"],
      roiScore: Math.min(100, Math.max(0, m.roiScore)),
      status: i === 0 ? "active" : "queued",
      agents: m.agents,
      expectedImpact: m.expectedImpact,
      steps: m.steps,
      createdAt: now + i,
      updatedAt: now + i,
    }));

    addMissions(missions);
    addChat({
      id: id("msg_"),
      role: "brain",
      agentId: "brain",
      content: plan.reply,
      ts: now,
      missionsCreated: missions.map((m) => m.id),
    });

    return NextResponse.json({ goal: g, reply: plan.reply, missions });
  } catch (e) {
    return NextResponse.json(
      { error: (e as Error).message, goal: g },
      { status: 500 },
    );
  }
}
