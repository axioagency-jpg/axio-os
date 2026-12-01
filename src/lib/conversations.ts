// ═══════════════════════════════════════════════════════════════
// AXIO OS — Prospect conversations. One thread per prospect:
//   • outbound  = the outreach you sent (derived from sent records)
//                 + any replies you send from inside AXIO
//   • inbound   = the prospect's replies, pulled over IMAP (with body)
// Server-only.
// ═══════════════════════════════════════════════════════════════

import fs from "node:fs";
import path from "node:path";
import { execFile } from "node:child_process";
import { ImapFlow } from "imapflow";
import { simpleParser } from "mailparser";
import { listSent, getSite } from "@/lib/work";
import { sendEmail } from "@/lib/integrations";

const DATA_DIR = path.resolve(process.cwd(), process.env.AXIO_DATA_DIR || ".axio");
const THREADS_FILE = path.join(DATA_DIR, "threads.json");

export interface Msg {
  id: string;
  dir: "out" | "in";
  subject: string;
  text: string;
  date: number;
  from?: string;
  to?: string;
}
interface ThreadStore {
  readAt: number;
  business?: string;
  siteId?: string;
  extra: Msg[]; // inbound replies + your in-app replies (the original outreach is derived)
}
export interface Conversation {
  email: string;
  business: string;
  siteId?: string;
  messages: Msg[];
  lastAt: number;
  unread: number;
}

export function imapConfigured(): boolean {
  return !!(process.env.AXIO_IMAP_USER && process.env.AXIO_IMAP_PASSWORD);
}

function load(): Record<string, ThreadStore> {
  try {
    return JSON.parse(fs.readFileSync(THREADS_FILE, "utf8"));
  } catch {
    return {};
  }
}
function save(map: Record<string, ThreadStore>) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(THREADS_FILE, JSON.stringify(map, null, 2), "utf8");
}
function thread(map: Record<string, ThreadStore>, email: string): ThreadStore {
  const k = email.toLowerCase();
  if (!map[k]) map[k] = { readAt: 0, extra: [] };
  return map[k];
}
function toMs(d: unknown): number {
  if (d instanceof Date) return d.getTime();
  if (typeof d === "string") {
    const t = Date.parse(d);
    if (!Number.isNaN(t)) return t;
  }
  return Date.now();
}

/** Original outreach messages, derived from what AXIO has sent. */
function outreachMessages(): Map<string, Msg & { business: string; siteId: string }> {
  const out = new Map<string, Msg & { business: string; siteId: string }>();
  for (const s of listSent()) {
    if (!s.to) continue;
    const email = s.to.toLowerCase();
    const site = getSite(s.siteId);
    let text = site?.outreach?.body || s.subject || "";
    text = text.replace(/\[DEMO_LINK\]/g, site?.deployedUrl || "(your demo link)");
    out.set(email, {
      id: `out-${s.siteId}-${s.sentAt}`,
      dir: "out",
      subject: s.subject,
      text,
      date: s.sentAt,
      to: s.to,
      business: s.business,
      siteId: s.siteId,
    });
  }
  return out;
}

export function listConversations(): Conversation[] {
  const store = load();
  const outreach = outreachMessages();
  const emails = new Set<string>([...outreach.keys(), ...Object.keys(store)]);
  const convos: Conversation[] = [];

  for (const email of emails) {
    const o = outreach.get(email);
    const t = store[email];
    const messages: Msg[] = [];
    if (o) messages.push({ id: o.id, dir: o.dir, subject: o.subject, text: o.text, date: o.date, to: o.to });
    if (t?.extra) messages.push(...t.extra);
    messages.sort((a, b) => a.date - b.date);
    if (!messages.length) continue;

    const lastAt = messages[messages.length - 1].date;
    const readAt = t?.readAt || 0;
    const unread = messages.filter((m) => m.dir === "in" && m.date > readAt).length;
    convos.push({
      email,
      business: o?.business || t?.business || email,
      siteId: o?.siteId || t?.siteId,
      messages,
      lastAt,
      unread,
    });
  }
  return convos.sort((a, b) => b.lastAt - a.lastAt);
}

export function getConversation(email: string): Conversation | undefined {
  return listConversations().find((c) => c.email === email.toLowerCase());
}
export function unreadTotal(): number {
  return listConversations().reduce((n, c) => n + c.unread, 0);
}
export function repliedSiteIds(): string[] {
  return [...new Set(listConversations().filter((c) => c.messages.some((m) => m.dir === "in")).map((c) => c.siteId).filter(Boolean) as string[])];
}
export function markRead(email: string) {
  const map = load();
  thread(map, email).readAt = Date.now();
  save(map);
}
export function markAllRead() {
  const map = load();
  const now = Date.now();
  for (const k of Object.keys(map)) map[k].readAt = now;
  save(map);
}

/** Flat list of inbound messages with a seen flag — for the Outreach badge/banner. */
export function listInbound(): Array<Msg & { business: string; siteId?: string; seen: boolean }> {
  const store = load();
  const out: Array<Msg & { business: string; siteId?: string; seen: boolean }> = [];
  for (const c of listConversations()) {
    const readAt = store[c.email]?.readAt || 0;
    for (const m of c.messages) {
      if (m.dir === "in") out.push({ ...m, business: c.business, siteId: c.siteId, seen: m.date <= readAt });
    }
  }
  return out.sort((a, b) => b.date - a.date);
}

function appendInbound(map: Record<string, ThreadStore>, email: string, msg: Msg, business?: string, siteId?: string) {
  const t = thread(map, email);
  if (t.extra.some((m) => m.id === msg.id)) return false;
  if (business) t.business = business;
  if (siteId) t.siteId = siteId;
  t.extra.push(msg);
  return true;
}

function matchProspect(from: string, subject: string): { email: string; business: string; siteId: string } | null {
  const sent = listSent();
  const f = from.toLowerCase();
  let m = sent.find((s) => s.to.toLowerCase() === f);
  if (!m) {
    const dom = f.split("@")[1];
    m = sent.find((s) => s.to.split("@")[1]?.toLowerCase() === dom);
  }
  if (!m) {
    const sl = subject.toLowerCase();
    if (sl.startsWith("re:") || sl.startsWith("re "))
      m = sent.find((s) => s.subject && sl.includes(s.subject.toLowerCase()));
  }
  return m ? { email: m.to.toLowerCase(), business: m.business, siteId: m.siteId } : null;
}

function stripQuoted(t: string): string {
  const seps = [/\nOn .+wrote:/, /\n-----Original Message-----/i, /\n_{5,}/, /\n>?\s*From:\s/];
  let idx = t.length;
  for (const re of seps) {
    const m = t.match(re);
    if (m && m.index !== undefined && m.index < idx) idx = m.index;
  }
  let body = t.slice(0, idx);
  body = body
    .split("\n")
    .filter((l) => !l.trim().startsWith(">"))
    .join("\n")
    .trim();
  return body || t.trim();
}

function notify(business: string, text: string) {
  const esc = (s: string) => (s || "").replace(/["\\]/g, " ").slice(0, 120);
  execFile(
    "osascript",
    ["-e", `display notification "${esc(text)}" with title "AXIO · New reply 🎉" subtitle "${esc(business)}" sound name "Glass"`],
    () => {},
  );
}

/** Pull replies from the inbox over IMAP, append inbound, notify new ones. */
export async function syncInbox(): Promise<{ ok: boolean; new: number; error?: string }> {
  if (!imapConfigured()) return { ok: false, new: 0, error: "IMAP not configured" };
  const client = new ImapFlow({
    host: process.env.AXIO_IMAP_HOST || "imap.gmail.com",
    port: Number(process.env.AXIO_IMAP_PORT || 993),
    secure: true,
    auth: { user: process.env.AXIO_IMAP_USER!, pass: process.env.AXIO_IMAP_PASSWORD! },
    logger: false,
  });
  const map = load();
  let added = 0;
  try {
    await client.connect();
    const lock = await client.getMailboxLock("INBOX");
    try {
      const since = new Date(Date.now() - 30 * 86400 * 1000);
      const uids = (await client.search({ since }, { uid: true })) || [];
      for (const uid of uids.slice(-100)) {
        const msg = await client.fetchOne(uid, { envelope: true, internalDate: true, source: true }, { uid: true });
        if (!msg || !msg.envelope) continue;
        const from = (msg.envelope.from?.[0]?.address || "").toLowerCase();
        const subject = msg.envelope.subject || "";
        if (!from) continue;
        const match = matchProspect(from, subject);
        if (!match) continue;
        const id = (msg.envelope.messageId || `${from}|${subject}|${toMs(msg.internalDate)}`).slice(0, 200);
        const t = thread(map, match.email);
        if (t.extra.some((m) => m.id === id)) continue;
        let text = "";
        try {
          const parsed = await simpleParser(msg.source as Buffer);
          text = stripQuoted((parsed.text || "").trim());
        } catch {
          text = "(could not read message body)";
        }
        const ok = appendInbound(map, match.email, { id, dir: "in", subject, text, date: toMs(msg.internalDate), from }, match.business, match.siteId);
        if (ok) {
          added++;
          notify(match.business, text || subject);
        }
      }
    } finally {
      lock.release();
    }
    await client.logout();
  } catch (e) {
    try {
      await client.close();
    } catch {
      /* ignore */
    }
    return { ok: false, new: 0, error: (e as Error).message };
  }
  if (added) save(map);
  return { ok: true, new: added };
}

/** Send your reply to a prospect (from your verified domain) and log it in the thread. */
export async function sendReply(email: string, text: string): Promise<{ ok: boolean; error?: string }> {
  const convo = getConversation(email);
  const lastSubj = convo?.messages.slice().reverse().find((m) => m.subject)?.subject || "Following up";
  const subject = /^re:/i.test(lastSubj) ? lastSubj : `Re: ${lastSubj}`;
  const html = `<div style="font-family:-apple-system,Segoe UI,Roboto,sans-serif;font-size:15px;line-height:1.6;color:#1a1a1a;white-space:pre-wrap">${text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")}</div>`;
  try {
    const r = await sendEmail({ to: email, subject, html, text });
    const map = load();
    const t = thread(map, email);
    t.extra.push({ id: `me-${r.id}`, dir: "out", subject, text, date: Date.now(), to: email });
    t.readAt = Date.now();
    save(map);
    return { ok: true };
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
}

// ── background poller (singleton, lazy) ──
const g = globalThis as unknown as { __axioInboxPoller?: ReturnType<typeof setInterval> };
export function ensureInboxPoller() {
  if (g.__axioInboxPoller || !imapConfigured()) return;
  setTimeout(() => syncInbox().catch(() => {}), 5000);
  g.__axioInboxPoller = setInterval(() => syncInbox().catch(() => {}), 180_000);
}
