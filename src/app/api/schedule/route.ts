import { NextResponse } from "next/server";
import { getState, addRoutine, updateRoutine, deleteRoutine, id } from "@/lib/store";
import {
  ensureScheduler,
  schedulerStatus,
  nextRunAt,
  runRoutineNow,
} from "@/lib/scheduler";
import type { Routine } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 600;

function withMeta() {
  const now = Date.now();
  return getState().routines.map((r) => ({
    ...r,
    nextRun: r.enabled ? nextRunAt(r, now) : null,
  }));
}

export async function GET() {
  ensureScheduler();
  return NextResponse.json({ routines: withMeta(), ...schedulerStatus() });
}

export async function POST(req: Request) {
  ensureScheduler();
  const body = await req.json();

  switch (body.action) {
    case "toggle":
      updateRoutine(body.id, { enabled: Boolean(body.enabled) });
      break;
    case "update":
      updateRoutine(body.id, body.patch || {});
      break;
    case "delete":
      deleteRoutine(body.id);
      break;
    case "create": {
      const r: Routine = {
        id: id("rt_"),
        name: body.name || "New Routine",
        agentId: body.agentId,
        task: body.task || "",
        cadence: body.cadence || "daily",
        hour: typeof body.hour === "number" ? body.hour : 9,
        weekday: body.weekday,
        accent: body.accent || "axio",
        enabled: body.enabled ?? false,
        createdAt: Date.now(),
      };
      addRoutine(r);
      return NextResponse.json({ ok: true, routine: r, routines: withMeta(), ...schedulerStatus() });
    }
    case "run-now": {
      const res = await runRoutineNow(body.id);
      return NextResponse.json({ ...res, routines: withMeta(), ...schedulerStatus() });
    }
    default:
      return NextResponse.json({ error: "unknown action" }, { status: 400 });
  }

  return NextResponse.json({ ok: true, routines: withMeta(), ...schedulerStatus() });
}
