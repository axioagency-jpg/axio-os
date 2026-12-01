// ═══════════════════════════════════════════════════════════════
// AXIO OS — automated follow-up sequences. Most cold sales happen on
// touch 2-4, not touch 1. This walks every emailed lead through a short,
// human, PLAIN-TEXT follow-up cadence — threaded onto the original email
// for deliverability — and STOPS the moment they reply. Role addresses
// (info@/contact@…) are skipped, and sends are throttled to protect the
// sending domain. Server-only.
// ═══════════════════════════════════════════════════════════════

import fs from "node:fs";
import path from "node:path";
import { sendEmail } from "@/lib/integrations";
import { getSite } from "@/lib/work";
import { repliedSiteIds } from "@/lib/conversations";

const DATA_DIR = path.resolve(process.cwd(), process.env.AXIO_DATA_DIR || ".axio");
const SENT_FILE = path.join(DATA_DIR, "sent.json");
const FOLLOWUPS_FILE = path.join(DATA_DIR, "followups.json");

// Deliverability throttle: cap automated follow-ups per day while the domain
// is warming. One touch per lead per run.
const DAILY_CAP = Number(process.env.AXIO_FOLLOWUP_DAILY_CAP || 40);
const PER_RUN = Number(process.env.AXIO_FOLLOWUP_PER_RUN || 10);
const DAY = 86_400_000;

// Role / shared inboxes that no human reads — never worth following up.
const ROLE_RE = /^(info|contact|sales|office|hello|hey|admin|support|team|mail|hi|booking|bookings|reception|service|enquir(y|ies)|general|webmaster|noreply|no-reply)@/i;
export function isRoleAddress(email: string): boolean {
  return ROLE_RE.test((email || "").trim());
}

interface SentRec { to: string; sentAt: number; business?: string; subject?: string }
interface Touch { n: number; at: number; id?: string }
interface FollowState { touches: Touch[]; done?: boolean; paused?: boolean; sentDays?: Record<string, number> }

function loadSent(): Record<string, SentRec> {
  try {
    return JSON.parse(fs.readFileSync(SENT_FILE, "utf8"));
  } catch {
    return {};
  }
}
function loadState(): Record<string, FollowState> {
  try {
    return JSON.parse(fs.readFileSync(FOLLOWUPS_FILE, "utf8"));
  } catch {
    return {};
  }
}
function saveState(s: Record<string, FollowState>) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(FOLLOWUPS_FILE, JSON.stringify(s, null, 2), "utf8");
}
const g = globalThis as unknown as { __axioFollow?: { paused?: boolean; sentToday: Record<string, number> }; __axioFollowPoller?: ReturnType<typeof setInterval> };
function ctl() {
  if (!g.__axioFollow) g.__axioFollow = { sentToday: {} };
  return g.__axioFollow;
}
function dayKey() {
  return new Date().toISOString().slice(0, 10);
}

// The cadence. Touch 1 = the original email (already sent). Plain text, human,
// short, threaded as a reply. Each returns just a body; subject is "Re: <orig>".
const SEQUENCE: { n: number; afterDays: number; body: (biz: string, url: string) => string }[] = [
  {
    n: 2,
    afterDays: 2,
    body: (biz, url) =>
      `Hi, just making sure this didn't get buried. I built ${biz} a new website and sent it over a couple days ago. Here it is again: ${url}\n\nTakes about 30 seconds to look. If you like it I can have it live today, and I'll change anything you want first.\n\nAlex`,
  },
  {
    n: 3,
    afterDays: 5,
    body: (biz, url) =>
      `Hey, still happy to get ${biz} set up with this. A few similar local spots have already updated theirs. The site's here whenever you have a sec: ${url}\n\nWant me to make it live?\n\nAlex`,
  },
  {
    n: 4,
    afterDays: 9,
    body: (biz, url) =>
      `Last note from me, I don't want to clutter your inbox. I'll leave ${biz}'s site up here for a bit in case you want it: ${url}\n\nIf now isn't the time, no worries at all. Just reply "later" and I'll check back down the road.\n\nAlex`,
  },
];

export interface FollowRow {
  siteId: string;
  business: string;
  to: string;
  sentAt: number;
  touchesSent: number;
  nextTouch: number | null;
  nextDueAt: number | null;
  status: "active" | "replied" | "role-skipped" | "paused" | "done";
}

export function followupStatus(): { paused: boolean; sentToday: number; dailyCap: number; rows: FollowRow[] } {
  const sent = loadSent();
  const state = loadState();
  const replied = new Set(repliedSiteIds());
  const rows: FollowRow[] = [];
  for (const [siteId, rec] of Object.entries(sent)) {
    const st = state[siteId] || { touches: [] };
    const touchesSent = st.touches.length;
    let status: FollowRow["status"] = "active";
    if (replied.has(siteId)) status = "replied";
    else if (isRoleAddress(rec.to)) status = "role-skipped";
    else if (st.paused) status = "paused";
    else if (st.done || touchesSent >= SEQUENCE.length) status = "done";
    const sentNs = st.touches.map((t) => t.n);
    const next = SEQUENCE.find((s) => !sentNs.includes(s.n));
    rows.push({
      siteId,
      business: rec.business || siteId.replace(/^demo-/, "").replace(/-/g, " "),
      to: rec.to,
      sentAt: rec.sentAt,
      touchesSent,
      nextTouch: status === "active" && next ? next.n : null,
      nextDueAt: status === "active" && next ? rec.sentAt + next.afterDays * DAY : null,
      status,
    });
  }
  rows.sort((a, b) => (a.nextDueAt || Infinity) - (b.nextDueAt || Infinity));
  return { paused: !!ctl().paused, sentToday: ctl().sentToday[dayKey()] || 0, dailyCap: DAILY_CAP, rows };
}

/** Send any follow-ups that are due (throttled). Returns how many it sent. */
export async function runFollowupsOnce(): Promise<{ sent: number }> {
  const c = ctl();
  if (c.paused) return { sent: 0 };
  const today = dayKey();
  c.sentToday[today] = c.sentToday[today] || 0;
  if (c.sentToday[today] >= DAILY_CAP) return { sent: 0 };

  const sent = loadSent();
  const state = loadState();
  const replied = new Set(repliedSiteIds());
  const now = Date.now();
  let count = 0;

  for (const [siteId, rec] of Object.entries(sent)) {
    if (count >= PER_RUN || c.sentToday[today] >= DAILY_CAP) break;
    if (replied.has(siteId) || isRoleAddress(rec.to) || !rec.to.includes("@")) continue;
    const st = state[siteId] || { touches: [] };
    if (st.done || st.paused || st.touches.length >= SEQUENCE.length) continue;
    const sentNs = st.touches.map((t) => t.n);
    const due = SEQUENCE.find((s) => !sentNs.includes(s.n) && now >= rec.sentAt + s.afterDays * DAY);
    if (!due) continue;

    const site = getSite(siteId);
    const url = site?.deployedUrl || "";
    if (!url) continue; // nothing to point them at yet
    const biz = rec.business || siteId.replace(/^demo-/, "").replace(/-/g, " ");
    const subject = `Re: ${(rec.subject || `Your website, ${biz}`).replace(/^Re:\s*/i, "")}`;
    const text = due.body(biz, url);
    try {
      const r = await sendEmail({ to: rec.to, subject, text }); // text-only = plain, best deliverability
      st.touches.push({ n: due.n, at: now, id: r.id });
      if (st.touches.length >= SEQUENCE.length) st.done = true;
      state[siteId] = st;
      saveState(state);
      c.sentToday[today] = (c.sentToday[today] || 0) + 1;
      count++;
    } catch {
      /* try again next run */
    }
  }
  return { sent: count };
}

export function pauseFollowups(p: boolean) {
  ctl().paused = p;
}

export function ensureFollowupPoller() {
  if (g.__axioFollowPoller) return;
  setTimeout(() => runFollowupsOnce().catch(() => {}), 8000);
  g.__axioFollowPoller = setInterval(() => runFollowupsOnce().catch(() => {}), 30 * 60_000); // every 30 min
}
