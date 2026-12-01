import { NextResponse } from "next/server";
import { listReplies, unseenReplyCount, markRepliesSeen, checkRepliesNow, imapConfigured, ensureReplyPoller } from "@/lib/replies";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET() {
  ensureReplyPoller();
  return NextResponse.json({
    configured: imapConfigured(),
    replies: listReplies(),
    unseen: unseenReplyCount(),
  });
}

export async function POST(req: Request) {
  const { action } = await req.json().catch(() => ({}));
  if (action === "seen") {
    markRepliesSeen();
    return NextResponse.json({ ok: true });
  }
  // default: check now
  const r = await checkRepliesNow();
  return NextResponse.json(r);
}
