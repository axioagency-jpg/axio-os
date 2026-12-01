import { NextResponse } from "next/server";
import { listSessions, getSession, getLatestSession, createSession, deleteSession } from "@/lib/store";
import type { AgentId } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const sid = sp.get("id");
  const agentId = sp.get("agentId") as AgentId | null;

  if (sid) {
    const session = getSession(sid);
    if (!session) return NextResponse.json({ error: "not found" }, { status: 404 });
    return NextResponse.json({ session });
  }
  if (agentId && sp.get("latest") === "true") {
    return NextResponse.json({ session: getLatestSession(agentId) ?? null });
  }
  return NextResponse.json({ sessions: listSessions(agentId ?? undefined) });
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  return NextResponse.json({ session: createSession(undefined, body.agentId) });
}

export async function DELETE(req: Request) {
  const sid = new URL(req.url).searchParams.get("id");
  if (!sid) return NextResponse.json({ error: "missing id" }, { status: 400 });
  deleteSession(sid);
  return NextResponse.json({ ok: true });
}
