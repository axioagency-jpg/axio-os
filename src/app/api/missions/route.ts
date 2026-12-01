import { NextResponse } from "next/server";
import { getState, updateMission } from "@/lib/store";
import type { MissionStatus } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({ missions: getState().missions });
}

export async function PATCH(req: Request) {
  const { id, status } = await req.json();
  if (!id) return NextResponse.json({ error: "missing id" }, { status: 400 });
  updateMission(id, { status: status as MissionStatus });
  return NextResponse.json({ ok: true });
}
