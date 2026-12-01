// ═══════════════════════════════════════════════════════════════
// AXIO OS — reply adapter. Thin layer over conversations.ts so the
// Outreach tab's "Replied" badge + banner keep working off the same
// single inbox poller. The full threads live in conversations.ts.
// ═══════════════════════════════════════════════════════════════

import { imapConfigured, listInbound, unreadTotal, markAllRead, syncInbox, ensureInboxPoller, repliedSiteIds } from "@/lib/conversations";

export { imapConfigured, repliedSiteIds, ensureInboxPoller as ensureReplyPoller };

export interface ReplyRecord {
  id: string;
  from: string;
  fromName: string;
  subject: string;
  date: number;
  siteId?: string;
  business?: string;
  seen: boolean;
}

export function listReplies(): ReplyRecord[] {
  return listInbound().map((m) => ({
    id: m.id,
    from: m.from || "",
    fromName: m.from || m.business,
    subject: m.subject,
    date: m.date,
    siteId: m.siteId,
    business: m.business,
    seen: m.seen,
  }));
}

export function unseenReplyCount(): number {
  return unreadTotal();
}
export function markRepliesSeen() {
  markAllRead();
}
export async function checkRepliesNow(): Promise<{ ok: boolean; new: number; total: number; error?: string }> {
  const r = await syncInbox();
  return { ...r, total: listInbound().length };
}
