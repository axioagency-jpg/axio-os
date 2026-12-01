import { NextResponse } from "next/server";
import { followupStatus, runFollowupsOnce, pauseFollowups, ensureFollowupPoller } from "@/lib/followups";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  ensureFollowupPoller();
  return NextResponse.json(followupStatus());
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  if (body?.action === "pause") {
    pauseFollowups(true);
    return NextResponse.json({ ok: true, paused: true });
  }
  if (body?.action === "resume") {
    pauseFollowups(false);
    return NextResponse.json({ ok: true, paused: false });
  }
  if (body?.action === "run") {
    const r = await runFollowupsOnce();
    return NextResponse.json({ ok: true, ...r });
  }
  return NextResponse.json({ error: "unknown action" }, { status: 400 });
}
