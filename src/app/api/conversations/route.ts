import { NextResponse } from "next/server";
import {
  listConversations,
  getConversation,
  markRead,
  sendReply,
  syncInbox,
  unreadTotal,
  imapConfigured,
  ensureInboxPoller,
} from "@/lib/conversations";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(req: Request) {
  ensureInboxPoller();
  const email = new URL(req.url).searchParams.get("email");
  if (email) {
    return NextResponse.json({ configured: imapConfigured(), conversation: getConversation(email) || null });
  }
  const summaries = listConversations().map((c) => {
    const last = c.messages[c.messages.length - 1];
    return {
      email: c.email,
      business: c.business,
      siteId: c.siteId,
      lastAt: c.lastAt,
      unread: c.unread,
      hasReply: c.messages.some((m) => m.dir === "in"),
      preview: { dir: last.dir, text: last.text.slice(0, 120) },
    };
  });
  return NextResponse.json({ configured: imapConfigured(), unread: unreadTotal(), conversations: summaries });
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const { action, email, text } = body;
  if (action === "read" && email) {
    markRead(email);
    return NextResponse.json({ ok: true });
  }
  if (action === "sync") {
    const r = await syncInbox();
    return NextResponse.json(r);
  }
  if (action === "reply" && email && text?.trim()) {
    const r = await sendReply(email, text.trim());
    return NextResponse.json(r, { status: r.ok ? 200 : 502 });
  }
  return NextResponse.json({ error: "bad request" }, { status: 400 });
}
