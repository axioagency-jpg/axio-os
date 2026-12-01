// ═══════════════════════════════════════════════════════════════
// AXIO OS — call orchestration. Places VAPI calls, polls them to
// completion, logs the outcome, and on agreement auto-emails the demo
// to the captured address. Stores records in AXIO (Google Sheets is a
// later add-on). Server-only.
//
// VAPI computes call analysis (summary + structuredData) ASYNCHRONOUSLY
// a few seconds AFTER the call status flips to "ended". So we do NOT
// treat "ended" as terminal until analysis has actually landed (or a
// grace window elapses) — otherwise the auto-send would never fire.
// ═══════════════════════════════════════════════════════════════

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { placeCall, getCall, vapiConfigured } from "@/lib/vapi";
import { getSite, deploySite, markSent, listBuiltSites } from "@/lib/work";
import { sendEmail } from "@/lib/integrations";

export { vapiConfigured };

const DATA_DIR = path.resolve(process.cwd(), process.env.AXIO_DATA_DIR || ".axio");
const CALLS_FILE = path.join(DATA_DIR, "calls.json");
const DEMOS_DIR = path.join(process.env.AXIO_PROJECTS_ROOT || os.homedir(), "axio-demos");

// How long after a call ends we keep polling for VAPI's async analysis.
const ANALYSIS_GRACE_MS = 90_000;
// Absolute cap from placement before we give up on a call (covers queue + dial + talk).
const MAX_CALL_MS = 60 * 60_000;
// Consecutive getCall() failures before we mark a call failed.
const MAX_POLL_ERRORS = 5;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// Transcribers/LLMs sometimes insert spaces or spell "dot"/"at" — normalize.
function cleanEmail(raw: string): string {
  return (raw || "")
    .replace(/\s*\(?at\)?\s*/gi, (m) => (/@/.test(m) ? m : "@"))
    .replace(/\s+/g, "")
    .toLowerCase();
}

export interface CallRecord {
  id: string;
  business: string;
  phone: string;
  city?: string;
  niche?: string;
  siteId?: string;
  demoLink?: string;
  status: string; // queued | ringing | in-progress | ended | failed
  analyzed?: boolean; // internal: VAPI analysis captured (or grace expired) → terminal
  outcome?: string;
  endedReason?: string;
  interested?: boolean;
  reachedDecisionMaker?: boolean;
  email?: string;
  leadEmail?: string; // email Lead Gen already found — fallback if the call email is unclear
  textNumber?: string; // confirmed cell to text the prospect for follow-up
  summary?: string;
  startedAt: number;
  endedAt?: number;
  sentDemo?: boolean;
  pollErrors?: number;
  error?: string;
}

function load(): Record<string, CallRecord> {
  try {
    return JSON.parse(fs.readFileSync(CALLS_FILE, "utf8"));
  } catch {
    return {};
  }
}
function saveAll(m: Record<string, CallRecord>) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(CALLS_FILE, JSON.stringify(m, null, 2), "utf8");
}
function upsert(rec: CallRecord) {
  const m = load();
  m[rec.id] = { ...m[rec.id], ...rec };
  saveAll(m);
}
export function listCalls(): CallRecord[] {
  return Object.values(load()).sort((a, b) => b.startedAt - a.startedAt);
}

function slugFor(business: string): string {
  return (
    "demo-" +
    (business || "")
      .toLowerCase()
      .replace(/&/g, "and")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 48)
  );
}

export interface CallLead {
  business: string;
  phone: string;
  email?: string;
  city?: string;
  niche?: string;
  website?: string;
  websiteStatus?: string;
}

// ── Ready to Call: every BUILT demo joined to its lead's phone ──────────────
// A built website becomes callable automatically: we match each demo folder
// (by slug) against the leads AXIO knows (the lead JSON files in axio-demos),
// pull the phone + email, and surface it in the Cold Calls tab with a Call
// button. No pasting required.
interface LeadInfo {
  business: string;
  phone: string;
  email?: string;
  city?: string;
  niche?: string;
  website?: string;
  websiteStatus?: string;
}
let _leadIdx: { at: number; map: Map<string, LeadInfo> } | null = null;
function leadsIndex(): Map<string, LeadInfo> {
  if (_leadIdx && Date.now() - _leadIdx.at < 30000) return _leadIdx.map;
  const map = new Map<string, LeadInfo>();
  try {
    for (const f of fs.readdirSync(DEMOS_DIR)) {
      if (!f.endsWith(".json")) continue;
      try {
        const arr = JSON.parse(fs.readFileSync(path.join(DEMOS_DIR, f), "utf8"));
        if (!Array.isArray(arr)) continue;
        for (const l of arr) {
          if (!l || typeof l.business !== "string" || !l.phone) continue;
          const key = slugFor(l.business);
          const prev = map.get(key);
          // keep the richest record (prefer one that has an email)
          if (!prev || (!prev.email && l.email)) {
            map.set(key, {
              business: l.business,
              phone: String(l.phone),
              email: l.email || prev?.email,
              city: l.city,
              niche: l.niche,
              website: l.website || l.site || prev?.website,
              websiteStatus: l.website_status || l.websiteStatus || prev?.websiteStatus,
            });
          }
        }
      } catch {
        /* skip non-lead json */
      }
    }
  } catch {
    /* no demos dir */
  }
  _leadIdx = { at: Date.now(), map };
  return map;
}

export interface ReadyLead {
  id: string; // demo slug
  business: string;
  phone: string;
  email?: string;
  city?: string;
  niche?: string;
  website?: string;
  websiteStatus?: string;
  demoLink?: string;
  called: boolean;
  sent: boolean;
}

// Authoritative per-demo contact card the builder assigns (phone + email).
function readLeadJson(siteId: string): LeadInfo | null {
  try {
    const j = JSON.parse(fs.readFileSync(path.join(DEMOS_DIR, siteId, "lead.json"), "utf8"));
    if (j && j.phone)
      return {
        business: j.business || siteId,
        phone: String(j.phone),
        email: j.email || "",
        city: j.city || "",
        niche: j.niche || "",
        website: j.website || "",
        websiteStatus: j.websiteStatus || j.website_status || "",
      };
  } catch {
    /* none */
  }
  return null;
}

/** Every built demo that has an assigned phone, ready to be called from the tab.
 *  Reads the demo's own lead.json first (written at build time), falling back to
 *  the merged lead index. A lead only surfaces here once its website is built. */
export function readyToCall(): ReadyLead[] {
  const idx = leadsIndex();
  const sites = listBuiltSites();
  const byBiz = new Map(listCalls().map((c) => [c.business.toLowerCase(), c]));
  const out: ReadyLead[] = [];
  for (const site of sites) {
    const lead = readLeadJson(site.id) || idx.get(site.id);
    if (!lead || !lead.phone) continue;
    const call = byBiz.get(lead.business.toLowerCase());
    out.push({
      id: site.id,
      business: lead.business,
      phone: lead.phone,
      email: lead.email || site.outreach?.to,
      city: lead.city,
      niche: lead.niche,
      website: lead.website,
      websiteStatus: lead.websiteStatus,
      demoLink: site.deployedUrl,
      called: !!call,
      sent: !!site.sentAt || !!call?.sentDemo,
    });
  }
  // uncalled first, then alphabetical
  return out.sort((a, b) => Number(a.called) - Number(b.called) || a.business.localeCompare(b.business));
}

export async function placeAndTrack(lead: CallLead): Promise<{ id: string }> {
  const site = getSite(slugFor(lead.business));
  const demoLink = site?.deployedUrl;
  const { id } = await placeCall({ business: lead.business, number: lead.phone, city: lead.city, niche: lead.niche, demoLink, website: lead.website, websiteStatus: lead.websiteStatus });
  upsert({
    id,
    business: lead.business,
    phone: lead.phone,
    leadEmail: lead.email,
    city: lead.city,
    niche: lead.niche,
    siteId: site?.id,
    demoLink,
    status: "queued",
    startedAt: Date.now(),
  });
  ensureCallPoller();
  return { id };
}

function toHtml(body: string): string {
  const esc = body.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const linked = esc.replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" style="color:#7c3aed">$1</a>');
  return `<div style="font-family:-apple-system,Segoe UI,Roboto,sans-serif;font-size:15px;line-height:1.6;color:#1a1a1a;white-space:pre-wrap">${linked}</div>`;
}

// On agreement, deliver the demo to the email the prospect gave on the call.
// Returns false (and records an error) if we cannot produce a REAL demo link —
// we never send a "(link coming)" placeholder to a prospect we just promised.
async function deliverDemo(rec: CallRecord, email: string): Promise<boolean> {
  try {
    const site = (rec.siteId ? getSite(rec.siteId) : undefined) || getSite(slugFor(rec.business));
    let url = rec.demoLink || site?.deployedUrl;
    let deployErr: string | undefined;
    if (!url && site) {
      try {
        url = await deploySite(site);
      } catch (e) {
        deployErr = (e as Error).message;
      }
    }
    if (!url) {
      upsert({
        ...rec,
        error: site ? `deploy failed: ${deployErr || "no deployed URL"} for ${rec.business}` : `no demo site built for ${rec.business} — build it, then resend`,
      });
      return false;
    }
    const subject = site?.outreach?.subject || `Your website demo — ${rec.business}`;
    const bodyTemplate =
      site?.outreach?.body ||
      `Hi, great talking just now. As promised, here is the website demo we built for ${rec.business}: [DEMO_LINK]\n\nIf you like it, it's a flat $499 to get fully set up and live, no monthly fees. Happy to tweak anything you want.\n\nBest,\nAXIO`;
    const body = bodyTemplate.replace(/\[DEMO_LINK\]/g, url).trim();
    const r = await sendEmail({ to: email, subject, html: toHtml(body), text: body });
    if (site) markSent(site.id, email, r.id, rec.business, subject);
    return true;
  } catch (e) {
    upsert({ ...rec, error: `demo email failed: ${(e as Error).message}` });
    return false;
  }
}

// Manually (re)send the demo for one call — used by the "Send" button on an
// interested call. Prefers the email captured on the call, falls back to the
// email Lead Gen found. Deploys the demo if needed.
export async function sendDemoForCall(id: string): Promise<{ ok: boolean; error?: string; email?: string }> {
  const rec = load()[id];
  if (!rec) return { ok: false, error: "call not found" };
  const captured = rec.email && EMAIL_RE.test(rec.email) ? rec.email : "";
  const fallback = rec.leadEmail && EMAIL_RE.test(rec.leadEmail) ? rec.leadEmail : "";
  const email = captured || fallback;
  if (!email) return { ok: false, error: "no valid email on this call — add one first" };
  const ok = await deliverDemo(rec, email);
  upsert({ ...rec, sentDemo: ok || rec.sentDemo, email });
  if (!ok) return { ok: false, error: load()[id]?.error || "send failed (is the demo built yet?)", email };
  return { ok: true, email };
}

let polling = false;
async function pollOnce() {
  if (polling) return; // never let two ticks overlap
  polling = true;
  try {
    // Poll anything that isn't already terminal: not failed, and not ended-AND-analyzed.
    const open = listCalls().filter((c) => c.status !== "failed" && c.analyzed !== true);
    for (const c of open) {
      // Absolute timeout guard — never poll a dead call forever.
      if (Date.now() - c.startedAt > MAX_CALL_MS) {
        upsert({ ...c, status: "failed", analyzed: true, endedAt: c.endedAt || Date.now(), error: "timeout: call never reached a final analyzed state" });
        continue;
      }

      let v;
      try {
        v = await getCall(c.id);
      } catch {
        const errs = (c.pollErrors || 0) + 1;
        if (errs >= MAX_POLL_ERRORS) {
          upsert({ ...c, status: "failed", analyzed: true, endedAt: Date.now(), error: "VAPI getCall failed repeatedly" });
        } else {
          upsert({ ...c, pollErrors: errs });
        }
        continue;
      }

      const status = v.status || c.status;
      if (status !== "ended") {
        if (status !== c.status || c.pollErrors) upsert({ ...c, status, pollErrors: 0 });
        continue;
      }

      // Call hung up. VAPI computes analysis asynchronously — wait for it.
      const endedAt = c.endedAt || Date.now();
      const hasAnalysis = !!(v.analysis && (v.analysis.structuredData || v.analysis.summary));
      const graceExpired = Date.now() - endedAt > ANALYSIS_GRACE_MS;
      if (!hasAnalysis && !graceExpired) {
        upsert({ ...c, status: "ended", endedAt, endedReason: v.endedReason || c.endedReason, analyzed: false, pollErrors: 0 });
        continue;
      }

      // Analysis present (or we waited long enough) — finalize exactly once.
      const sd = (v.analysis?.structuredData || {}) as Record<string, unknown>;
      const interested = sd.interested === true;
      const rawEmail = typeof sd.email === "string" ? sd.email.trim() : "";
      const email = cleanEmail(rawEmail);
      const emailValid = EMAIL_RE.test(email);
      const rawText = typeof sd.textNumber === "string" ? sd.textNumber.replace(/[^\d+]/g, "") : "";
      const textNumber = rawText.replace(/[^\d]/g, "").length >= 10 ? rawText : "";
      // Prefer the email confirmed on the call; fall back to the email Lead Gen already found.
      const leadEmailValid = !!c.leadEmail && EMAIL_RE.test(c.leadEmail);
      const sendTo = emailValid ? email : leadEmailValid ? c.leadEmail! : "";
      let summary = v.analysis?.summary || c.summary;
      if (interested && !emailValid && !leadEmailValid) summary = `${summary || ""}  ⚠️ email unclear on call — needs manual send`.trim();
      else if (interested && !emailValid && leadEmailValid) summary = `${summary || ""}  (call email unclear — sent to known email ${c.leadEmail})`.trim();

      // If the model didn't label the outcome, infer a RETRYABLE one from VAPI's
      // endedReason so no-answers/voicemails get re-dialed on the next "Call All".
      const reason = (v.endedReason || c.endedReason || "").toLowerCase();
      const reasonOutcome =
        /no-?answer|did-not-answer|no-?response/.test(reason) ? "no_answer" : /voicemail/.test(reason) ? "voicemail" : /busy/.test(reason) ? "no_answer" : "";

      const rec: CallRecord = {
        ...c,
        status: "ended",
        analyzed: true,
        endedAt,
        endedReason: v.endedReason || c.endedReason,
        outcome: (sd.outcome as string) || (interested ? "interested" : reasonOutcome || "not_interested"),
        interested,
        reachedDecisionMaker: sd.reachedDecisionMaker === true,
        email: emailValid ? email : c.email,
        textNumber: textNumber || c.textNumber,
        summary,
        pollErrors: 0,
      };
      upsert(rec);

      if (interested && sendTo && !rec.sentDemo) {
        const ok = await deliverDemo(rec, sendTo);
        upsert({ ...rec, sentDemo: ok });
      }
    }
  } finally {
    polling = false;
  }
}

const g = globalThis as unknown as { __axioCallPoller?: ReturnType<typeof setInterval> };
export function ensureCallPoller() {
  if (g.__axioCallPoller || !vapiConfigured()) return;
  setTimeout(() => pollOnce().catch(() => {}), 4000);
  g.__axioCallPoller = setInterval(() => pollOnce().catch(() => {}), 12000);
}
