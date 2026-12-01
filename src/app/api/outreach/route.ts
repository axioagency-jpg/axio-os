import { NextResponse } from "next/server";
import { listSent } from "@/lib/work";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Cache Resend status per message so polling doesn't hammer their API.
// Terminal statuses never change, so they're cached forever.
const statusCache = new Map<string, { status: string; at: number }>();
const TERMINAL = new Set(["delivered", "opened", "clicked", "bounced", "complained"]);
const TTL = 60_000;

async function statusFor(messageId: string, key: string): Promise<string> {
  const c = statusCache.get(messageId);
  if (c && (TERMINAL.has(c.status) || Date.now() - c.at < TTL)) return c.status;
  try {
    const r = await fetch(`https://api.resend.com/emails/${messageId}`, { headers: { Authorization: `Bearer ${key}` } });
    if (!r.ok) {
      const s = c?.status || "sent";
      statusCache.set(messageId, { status: s, at: Date.now() });
      return s;
    }
    const d = await r.json();
    const s = (d.last_event as string) || "sent";
    statusCache.set(messageId, { status: s, at: Date.now() });
    return s;
  } catch {
    return c?.status || "sent";
  }
}

// List everything AXIO has emailed, enriched with live (cached) status from Resend.
export async function GET() {
  const entries = listSent().slice(0, 80);
  const key = process.env.RESEND_API_KEY;
  const enriched = await Promise.all(
    entries.map(async (e) => {
      if (!key || !e.messageId) return { ...e, status: "sent" };
      return { ...e, status: await statusFor(e.messageId, key) };
    }),
  );
  return NextResponse.json({ sent: enriched, configured: !!key });
}
