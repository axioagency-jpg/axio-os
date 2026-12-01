import { NextResponse } from "next/server";
import { getState } from "@/lib/store";
import { listProjects } from "@/lib/projects";
import { ALL_AGENTS } from "@/lib/agents";
import { stripeMrr } from "@/lib/integrations";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const s = getState();
  const projects = listProjects();

  // Live revenue from Stripe when configured; otherwise a demo override;
  // otherwise the stored value.
  let revenueMrr = s.metrics.revenueMrr;
  let revenueLive = false;
  try {
    const stripe = await stripeMrr();
    if (stripe.configured) {
      revenueMrr = stripe.mrr;
      revenueLive = true;
    }
  } catch {
    /* fall back below */
  }
  if (!revenueLive && process.env.AXIO_DEMO_MRR) {
    revenueMrr = Number(process.env.AXIO_DEMO_MRR) || revenueMrr;
    revenueLive = true;
  }

  return NextResponse.json({
    metrics: { ...s.metrics, revenueMrr, openProjects: projects.length },
    revenueLive,
    missions: s.missions,
    chat: s.chat.slice(-60),
    memory: s.memory,
    runs: s.runs.slice(0, 30),
    goals: s.goals,
    autonomousMode: s.autonomousMode,
    agentsTotal: ALL_AGENTS.length - 1,
    projectsCount: projects.length,
  });
}
