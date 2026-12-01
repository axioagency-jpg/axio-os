"use client";

import { useCallback, useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Phone, PhoneCall, PhoneOff, Loader2, CheckCircle2, MailCheck, AlertCircle, Voicemail, MessageCircle, ClipboardList, ChevronDown, Send, Rocket, Globe } from "lucide-react";
import { getJSON, postJSON } from "@/lib/client";
import { relativeTime, cn } from "@/lib/utils";

interface CallRecord {
  id: string;
  business: string;
  phone: string;
  city?: string;
  status: string;
  analyzed?: boolean;
  outcome?: string;
  interested?: boolean;
  reachedDecisionMaker?: boolean;
  email?: string;
  textNumber?: string;
  demoLink?: string;
  summary?: string;
  startedAt: number;
  sentDemo?: boolean;
}

interface ReadyLead {
  id: string;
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

// Build an SMS deep-link (opens Messages) prefilled for a successful prospect.
function smsHref(c: CallRecord): string {
  const raw = (c.textNumber || c.phone || "").replace(/[^\d]/g, "");
  const e164 = raw.length === 10 ? `+1${raw}` : raw.length === 11 ? `+${raw}` : raw;
  const link = c.demoLink ? ` Here's your site: ${c.demoLink}.` : "";
  const body = `Hi ${c.business}, it's Alex from AXIO — great talking with you!${link} Just text me any changes you'd like and I'll get them fixed up. Flat $499, no monthly. — Alex`;
  return `sms:${e164}&body=${encodeURIComponent(body)}`;
}

interface PastedLead {
  business: string;
  phone: string;
  email?: string;
  city?: string;
  niche?: string;
}

// Parse a pasted block of leads into callable {business, phone, email, city, niche}.
// Lenient: accepts pipe / comma / tab / dash separators, finds the phone + email
// by pattern wherever they sit, skips any line without a real phone.
function parseCallLeads(text: string): PastedLead[] {
  const phoneRe = /(\+?1[\s.\-]?)?\(?\d{3}\)?[\s.\-]?\d{3}[\s.\-]?\d{4}/;
  const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const seen = new Set<string>();
  const out: PastedLead[] = [];
  for (const rawLine of (text || "").split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || /no\s*phone/i.test(line)) continue;
    const m = line.match(phoneRe);
    if (!m) continue;
    const phone = m[0].trim();
    const rest = line.replace(phone, "").replace(/^[\s|,\-–—:]+|[\s|,\-–—:]+$/g, "");
    const allParts = rest
      .split(/\s*[|,\t]\s*|\s{2,}|\s+[–—]\s+/)
      .map((s) => s.trim())
      .filter((s) => s && !/^(callable|no\s*phone|email only)$/i.test(s));
    const email = allParts.find((p) => emailRe.test(p));
    const parts = allParts.filter((p) => p !== email);
    const business = (parts[0] || rest || "Lead").replace(/\s*\b(callable)\b\s*/i, "").trim();
    if (!business) continue;
    const digits = phone.replace(/[^\d]/g, "");
    const key = `${business.toLowerCase()}|${digits}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ business, phone, email, city: parts[1] || undefined, niche: parts[2] || undefined });
  }
  return out;
}

const STATUS: Record<string, { label: string; cls: string }> = {
  queued: { label: "Queued", cls: "border-[var(--glass-border)] bg-white/[0.04] text-ink-soft" },
  ringing: { label: "Ringing", cls: "border-amber-glow/30 bg-amber-glow/10 text-amber-glow" },
  "in-progress": { label: "On call", cls: "border-axio-400/40 bg-axio-500/16 text-axio-200" },
  ended: { label: "Done", cls: "border-[var(--glass-border)] bg-white/[0.04] text-ink-faint" },
  failed: { label: "Failed", cls: "border-rose-glow/30 bg-rose-glow/10 text-rose-glow" },
};

function outcomeBadge(o?: string, interested?: boolean) {
  if (interested) return { label: "Interested ✓", cls: "border-emerald-glow/40 bg-emerald-glow/14 text-emerald-glow" };
  switch (o) {
    case "not_interested":
      return { label: "Not interested", cls: "border-[var(--glass-border)] bg-white/[0.04] text-ink-soft" };
    case "callback":
      return { label: "Callback", cls: "border-amber-glow/30 bg-amber-glow/10 text-amber-glow" };
    case "voicemail":
      return { label: "Voicemail", cls: "border-[var(--glass-border)] bg-white/[0.04] text-ink-faint" };
    case "no_answer":
      return { label: "No answer", cls: "border-[var(--glass-border)] bg-white/[0.04] text-ink-faint" };
    case "gatekeeper":
      return { label: "Gatekeeper", cls: "border-amber-glow/30 bg-amber-glow/10 text-amber-glow" };
    case "wrong_number":
      return { label: "Wrong #", cls: "border-rose-glow/30 bg-rose-glow/10 text-rose-glow" };
    default:
      return null;
  }
}

export default function CallsPage() {
  const [calls, setCalls] = useState<CallRecord[]>([]);
  const [configured, setConfigured] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [calling, setCalling] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [pasteOpen, setPasteOpen] = useState(false);
  const [pasteText, setPasteText] = useState("");
  const [pasting, setPasting] = useState(false);
  const [sendingId, setSendingId] = useState<string | null>(null);
  const [ready, setReady] = useState<ReadyLead[]>([]);
  const [callingId, setCallingId] = useState<string | null>(null);
  const [readyOpen, setReadyOpen] = useState(true);
  const parsed = parseCallLeads(pasteText);

  const load = useCallback(() => {
    getJSON<{ configured: boolean; calls: CallRecord[]; ready: ReadyLead[] }>("/api/calls")
      .then((d) => {
        setConfigured(d.configured);
        setCalls(d.calls);
        setReady(d.ready || []);
        setLoaded(true);
      })
      .catch(() => setLoaded(true));
  }, []);

  useEffect(() => {
    load();
    const t = setInterval(() => {
      if (typeof document !== "undefined" && document.hidden) return; // don't poll a hidden tab
      load();
    }, 8000);
    return () => clearInterval(t);
  }, [load]);

  async function callAll() {
    if (calling) return;
    if (!confirm("Start cold-calling your leads? The AI agent dials each one, asks for the owner/manager, and on agreement says the website will be emailed shortly.")) return;
    setCalling(true);
    setMsg(null);
    try {
      const r = await postJSON<{ placed: number; eligible: number; remaining: number; error?: string }>("/api/calls", { action: "call-all" });
      setMsg(`Placed ${r.placed} call${r.placed === 1 ? "" : "s"}${r.remaining ? ` · ${r.remaining} more queued (run again)` : ""}.`);
      load();
    } catch (e) {
      setMsg((e as Error).message);
    } finally {
      setCalling(false);
    }
  }

  async function callPasted() {
    if (pasting) return;
    const leads = parseCallLeads(pasteText);
    if (!leads.length) {
      setMsg("No callable leads found in the pasted text. Each line needs a phone number.");
      return;
    }
    if (!confirm(`Cold-call ${leads.length} pasted lead${leads.length === 1 ? "" : "s"}? The AI agent dials each, asks for the owner/manager, and on agreement promises the website by email.`)) return;
    setPasting(true);
    setMsg(null);
    try {
      const r = await postJSON<{ placed: number; eligible: number; remaining: number; error?: string }>("/api/calls", { action: "call-all", leads });
      setMsg(`Placed ${r.placed} call${r.placed === 1 ? "" : "s"} from your list${r.remaining ? ` · ${r.remaining} more queued (click again)` : ""}.`);
      if (!r.remaining) {
        setPasteText("");
        setPasteOpen(false);
      }
      load();
    } catch (e) {
      setMsg((e as Error).message);
    } finally {
      setPasting(false);
    }
  }

  async function callAllReady() {
    if (calling) return;
    const leads = ready.filter((r) => !r.called).map((r) => ({ business: r.business, phone: r.phone, email: r.email, city: r.city, niche: r.niche, website: r.website, websiteStatus: r.websiteStatus }));
    if (!leads.length) return;
    if (!confirm(`Call ${leads.length} ready lead${leads.length === 1 ? "" : "s"}? AXIO places up to 8 per click and auto-sends each demo on a yes.`)) return;
    setCalling(true);
    setMsg(null);
    try {
      const r = await postJSON<{ placed: number; remaining: number }>("/api/calls", { action: "call-all", leads });
      setMsg(`Placed ${r.placed} call${r.placed === 1 ? "" : "s"}${r.remaining ? ` · ${r.remaining} more ready (click again)` : ""}.`);
      load();
    } catch (e) {
      setMsg((e as Error).message);
    } finally {
      setCalling(false);
    }
  }

  async function callOne(r: ReadyLead) {
    if (callingId) return;
    setCallingId(r.id);
    setMsg(null);
    try {
      await postJSON("/api/calls", { action: "call", business: r.business, phone: r.phone, email: r.email, city: r.city, niche: r.niche, website: r.website, websiteStatus: r.websiteStatus });
      setMsg(`Calling ${r.business}…`);
      load();
    } catch (e) {
      setMsg((e as Error).message);
    } finally {
      setCallingId(null);
    }
  }

  async function sendDemo(c: CallRecord) {
    if (sendingId) return;
    setSendingId(c.id);
    setMsg(null);
    try {
      const r = await postJSON<{ email?: string }>("/api/calls", { action: "send-demo", id: c.id });
      setMsg(`Website sent to ${r.email || c.email || c.business}.`);
      load();
    } catch (e) {
      setMsg((e as Error).message);
    } finally {
      setSendingId(null);
    }
  }

  const interested = calls.filter((c) => c.interested).length;
  const live = calls.filter((c) => ["ringing", "in-progress", "queued"].includes(c.status)).length;

  return (
    <div className="mx-auto max-w-[1200px] px-7 py-7">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="label-mono">Voice agent</div>
          <h1 className="mt-1 text-[28px] font-semibold tracking-tight gradient-text">Cold Calls</h1>
          <p className="mt-1 max-w-2xl text-[13.5px] text-ink-soft">
            The AI calls each lead, reaches the owner or manager, and on agreement promises the website by email — then AXIO sends it automatically.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-xl border border-[var(--glass-border)] bg-white/[0.03] px-3.5 py-2 text-[12.5px] text-ink-soft">
            {calls.length} called · {interested} interested{live ? ` · ${live} live` : ""}
          </span>
          <button
            onClick={() => setPasteOpen((v) => !v)}
            disabled={!configured}
            title="Paste your own leads and call them"
            className={cn(
              "flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-[12.5px] font-semibold transition",
              pasteOpen ? "border-axio-400/40 bg-axio-500/16 text-axio-200" : "border-[var(--glass-border)] bg-white/[0.03] text-ink-soft hover:text-ink",
              !configured && "cursor-not-allowed opacity-50",
            )}
          >
            <ClipboardList size={14} /> Paste leads
            <ChevronDown size={13} className={cn("transition", pasteOpen && "rotate-180")} />
          </button>
          <button
            onClick={callAll}
            disabled={calling || !configured}
            title={configured ? "Cold-call your leads with the AI agent" : "Add VAPI keys to enable calling"}
            className={cn(
              "flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-[12.5px] font-semibold transition",
              !configured
                ? "cursor-not-allowed border border-[var(--glass-border)] bg-white/[0.03] text-ink-faint"
                : "bg-gradient-to-br from-emerald-glow to-emerald-600 text-[#04140d] hover:brightness-110 disabled:opacity-50",
            )}
          >
            {calling ? <Loader2 size={14} className="animate-spin" /> : <PhoneCall size={14} />}
            {calling ? "Dialing…" : "Call All"}
          </button>
        </div>
      </div>

      {!configured && (
        <div className="glass-card mt-6 flex items-start gap-2 px-5 py-3 text-[12.5px] text-amber-glow">
          <AlertCircle size={15} className="mt-0.5 shrink-0" />
          <span>
            Add your VAPI keys to <span className="text-ink">.env.local</span> to enable calling:{" "}
            <span className="font-mono text-ink">VAPI_API_KEY</span> and <span className="font-mono text-ink">VAPI_PHONE_NUMBER_ID</span>.
          </span>
        </div>
      )}

      {msg && <div className="mt-3 rounded-xl border border-emerald-glow/25 bg-emerald-glow/[0.06] px-4 py-2 text-[12.5px] text-emerald-glow">{msg}</div>}

      {pasteOpen && (
        <div className="glass-card mt-4 p-4">
          <div className="flex items-center justify-between gap-3">
            <div className="text-[13px] font-semibold text-ink">Paste leads to call</div>
            <div className="text-[11.5px] text-ink-faint">
              one per line · <span className="text-emerald-glow">{parsed.length} callable</span> detected
            </div>
          </div>
          <p className="mt-1 text-[11.5px] text-ink-soft">
            Paste straight from Lead Gen&apos;s 📞 CALL LIST. Any format works — it grabs the phone and email automatically. Lines with no phone are ignored. Example:{" "}
            <span className="font-mono text-ink-faint">Doll&apos;d Up Nails | (305) 555-1234 | hi@dolld.com | Coral Springs | nail salon</span>
          </p>
          <textarea
            value={pasteText}
            onChange={(e) => setPasteText(e.target.value)}
            rows={6}
            placeholder={"Doll'd Up Nails | (305) 555-1234 | hi@dolld.com | Coral Springs | nail salon\nQuality Tattooing | (727) 623-9466 | hello@qualitytattooing.com | St. Petersburg | tattoo\nSome Biz | no phone   ← skipped automatically"}
            className="mt-2 w-full resize-y rounded-xl border border-[var(--glass-border)] bg-black/30 px-3.5 py-2.5 font-mono text-[12px] text-ink placeholder:text-ink-faint/60 focus:border-axio-400/50 focus:outline-none"
          />
          <div className="mt-2.5 flex items-center justify-between gap-3">
            <button onClick={() => setPasteText("")} className="text-[11.5px] text-ink-faint hover:text-ink-soft">
              Clear
            </button>
            <button
              onClick={callPasted}
              disabled={pasting || !parsed.length || !configured}
              className={cn(
                "flex items-center gap-1.5 rounded-xl px-4 py-2 text-[12.5px] font-semibold transition",
                !parsed.length || !configured
                  ? "cursor-not-allowed border border-[var(--glass-border)] bg-white/[0.03] text-ink-faint"
                  : "bg-gradient-to-br from-emerald-glow to-emerald-600 text-[#04140d] hover:brightness-110 disabled:opacity-50",
              )}
            >
              {pasting ? <Loader2 size={14} className="animate-spin" /> : <PhoneCall size={14} />}
              {pasting ? "Dialing…" : `Call ${parsed.length || ""} lead${parsed.length === 1 ? "" : "s"}`.trim()}
            </button>
          </div>
        </div>
      )}

      {ready.length > 0 && (
        <div className="glass-card mt-5 overflow-hidden">
          <div className="flex items-center justify-between gap-3 px-5 py-3.5">
            <button onClick={() => setReadyOpen((v) => !v)} className="flex items-center gap-2.5 text-left">
              <span className="grid h-8 w-8 place-items-center rounded-xl bg-emerald-glow/14 text-emerald-glow">
                <Rocket size={15} />
              </span>
              <div>
                <div className="text-[14px] font-semibold text-ink">Ready to Call</div>
                <div className="text-[11.5px] text-ink-faint">
                  {ready.filter((r) => !r.called).length} built website{ready.filter((r) => !r.called).length === 1 ? "" : "s"} not yet called · {ready.length} total
                </div>
              </div>
              <ChevronDown size={16} className={cn("ml-1 text-ink-faint transition", readyOpen && "rotate-180")} />
            </button>
            <button
              onClick={callAllReady}
              disabled={calling || !configured || ready.every((r) => r.called)}
              title="Call all ready leads that haven't been called"
              className={cn(
                "flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-[12.5px] font-semibold transition disabled:opacity-50",
                "bg-gradient-to-br from-emerald-glow to-emerald-600 text-[#04140d] hover:brightness-110",
              )}
            >
              {calling ? <Loader2 size={14} className="animate-spin" /> : <PhoneCall size={14} />}
              Call all ready
            </button>
          </div>
          {readyOpen && (
            <div className="no-scrollbar max-h-[400px] overflow-y-auto border-t border-[var(--glass-border)]/60">
              {ready.map((r) => (
                <div key={r.id} className="flex items-center justify-between gap-3 border-b border-[var(--glass-border)]/40 px-5 py-2.5 last:border-0 hover:bg-white/[0.02]">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate text-[13px] font-medium text-ink">{r.business}</span>
                      {r.demoLink && (
                        <a href={r.demoLink} target="_blank" rel="noreferrer" title="Open the built demo" className="shrink-0 text-axio-300 hover:text-axio-200">
                          <Globe size={12} />
                        </a>
                      )}
                      {r.sent && <span className="shrink-0 text-[10px] text-emerald-glow">sent</span>}
                    </div>
                    <div className="truncate text-[11px] text-ink-faint">
                      {r.phone}
                      {r.niche ? ` · ${r.niche}` : ""}
                      {r.city ? ` · ${r.city}` : ""}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    {r.called && <span className="rounded-full border border-[var(--glass-border)] bg-white/[0.04] px-2 py-0.5 text-[10.5px] text-ink-soft">called</span>}
                    <button
                      onClick={() => callOne(r)}
                      disabled={callingId === r.id || !configured}
                      title={configured ? (r.called ? "Call again" : "Call this lead now") : "Add VAPI keys to call"}
                      className={cn(
                        "flex items-center gap-1 rounded-lg px-3 py-1.5 text-[12px] font-semibold transition disabled:opacity-50",
                        r.called
                          ? "border border-[var(--glass-border)] bg-white/[0.03] text-ink-soft hover:text-ink"
                          : "bg-gradient-to-br from-emerald-glow to-emerald-600 text-[#04140d] hover:brightness-110",
                      )}
                    >
                      {callingId === r.id ? <Loader2 size={12} className="animate-spin" /> : <PhoneCall size={12} />}
                      {r.called ? "Recall" : "Call"}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {loaded && calls.length === 0 && ready.length === 0 ? (
        <div className="glass-card edge-light mt-6 flex flex-col items-center justify-center gap-3 px-6 py-16 text-center">
          <span className="grid h-14 w-14 place-items-center rounded-2xl bg-emerald-glow/12 text-emerald-glow">
            <Phone size={24} />
          </span>
          <div className="text-[16px] font-semibold text-ink">No calls yet</div>
          <p className="max-w-[420px] text-[13px] text-ink-soft">Hit “Call All” to have the AI agent start working your leads.</p>
        </div>
      ) : calls.length > 0 ? (
        <div className="glass-card mt-6 overflow-hidden">
          {calls.map((c, i) => {
            const wrapping = c.status === "ended" && !c.analyzed;
            const s = wrapping
              ? { label: "Wrapping up", cls: "border-axio-400/40 bg-axio-500/16 text-axio-200" }
              : STATUS[c.status] || STATUS.queued;
            const ob = wrapping ? null : outcomeBadge(c.outcome, c.interested);
            return (
              <motion.div
                key={c.id}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: Math.min(i * 0.03, 0.4) }}
                className="border-b border-[var(--glass-border)]/60 px-5 py-3.5 last:border-0 hover:bg-white/[0.02]"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="truncate text-[13.5px] font-medium text-ink">{c.business}</div>
                    <div className="text-[11.5px] text-ink-faint">
                      {c.phone}
                      {c.city ? ` · ${c.city}` : ""} · {relativeTime(c.startedAt)}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    {c.interested && (
                      <button
                        onClick={() => sendDemo(c)}
                        disabled={sendingId === c.id}
                        title={c.sentDemo ? "Resend the website email" : "Send the website to this lead"}
                        className={cn(
                          "flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition disabled:opacity-60",
                          c.sentDemo
                            ? "border-[var(--glass-border)] bg-white/[0.04] text-ink-soft hover:text-ink"
                            : "border-emerald-glow/45 bg-emerald-glow/16 text-emerald-glow hover:bg-emerald-glow/26",
                        )}
                      >
                        {sendingId === c.id ? <Loader2 size={11} className="animate-spin" /> : <Send size={11} />}
                        {c.sentDemo ? "Resend" : "Send website"}
                      </button>
                    )}
                    {c.interested && (
                      <a
                        href={smsHref(c)}
                        title={`Text ${c.textNumber || c.phone}`}
                        className="flex items-center gap-1 rounded-full border border-axio-400/40 bg-axio-500/16 px-2.5 py-0.5 text-[11px] font-medium text-axio-200 transition hover:bg-axio-500/28"
                      >
                        <MessageCircle size={11} /> Text
                      </a>
                    )}
                    {c.sentDemo && (
                      <span className="flex items-center gap-1 rounded-full border border-emerald-glow/40 bg-emerald-glow/12 px-2 py-0.5 text-[10.5px] text-emerald-glow">
                        <MailCheck size={11} /> demo sent
                      </span>
                    )}
                    {ob && <span className={cn("rounded-full border px-2.5 py-0.5 text-[11px] font-medium", ob.cls)}>{ob.label}</span>}
                    <span className={cn("flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px]", s.cls)}>
                      {wrapping ? <Loader2 size={11} className="animate-spin" /> : c.status === "in-progress" ? <PhoneCall size={11} /> : c.status === "failed" ? <PhoneOff size={11} /> : c.status === "ended" ? <CheckCircle2 size={11} /> : c.status === "ringing" ? <Voicemail size={11} /> : null}
                      {s.label}
                    </span>
                  </div>
                </div>
                {(c.email || c.textNumber || c.summary) && (
                  <div className="mt-1.5 text-[11.5px] text-ink-soft">
                    {c.email && <span className="text-axio-300">{c.email}</span>}
                    {c.textNumber && <span className="text-emerald-glow">{c.email ? " · " : ""}📱 {c.textNumber}</span>}
                    {(c.email || c.textNumber) && c.summary ? " · " : ""}
                    {c.summary}
                  </div>
                )}
              </motion.div>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
