"use client";

import { useCallback, useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  Rocket,
  ExternalLink,
  Copy,
  Check,
  Loader2,
  Globe,
  Play,
  FolderOpen,
  Hammer,
  Mail,
  Send,
  Search,
} from "lucide-react";
import { getJSON, postJSON } from "@/lib/client";
import { relativeTime, cn } from "@/lib/utils";

interface BuiltSite {
  id: string;
  name: string;
  dir: string;
  indexPath: string;
  rel: string;
  type: "html" | "next" | "site";
  mtime: number;
  deployedUrl?: string;
  outreach?: { business: string; to: string; subject: string; body: string };
  sentAt?: number;
  sentTo?: string;
}

interface BatchStatus {
  running: boolean;
  total: number;
  done: number;
  failed: number;
  building: string[];
  available: number;
}

export default function DoneWorkPage() {
  const [sites, setSites] = useState<BuiltSite[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [host, setHost] = useState<string>("none");
  const [batch, setBatch] = useState<BatchStatus | null>(null);
  const [query, setQuery] = useState("");
  const [visible, setVisible] = useState(30); // render in pages so 500+ demos don't all mount at once

  const load = useCallback(() => {
    getJSON<{ sites: BuiltSite[]; deploy: { active: string } }>("/api/work")
      .then((d) => {
        setSites(d.sites);
        setHost(d.deploy?.active || "none");
        setLoaded(true);
      })
      .catch(() => setLoaded(true));
    getJSON<BatchStatus>("/api/build-batch").then(setBatch).catch(() => {});
  }, []);

  useEffect(() => {
    load();
    const t = setInterval(load, 12000);
    return () => clearInterval(t);
  }, [load]);

  const [sendingAll, setSendingAll] = useState(false);
  const [sendAllMsg, setSendAllMsg] = useState<string | null>(null);
  const eligible = sites.filter((s) => (s.outreach?.to || "").includes("@") && !s.sentAt);

  async function sendAll() {
    if (sendingAll || eligible.length === 0) return;
    if (!confirm(`Send ${eligible.length} demo${eligible.length === 1 ? "" : "s"} to their clients now? This emails real prospects from your configured address.`)) return;
    setSendingAll(true);
    setSendAllMsg(null);
    try {
      const r = await postJSON<{ sent: number; failed: number; remaining: number }>("/api/work/send-all", {});
      setSendAllMsg(`Sent ${r.sent}${r.failed ? ` · ${r.failed} failed` : ""}${r.remaining ? ` · ${r.remaining} remaining (click Send All again)` : ""}.`);
      load();
    } catch (e) {
      setSendAllMsg((e as Error).message);
    } finally {
      setSendingAll(false);
    }
  }

  async function buildAll() {
    if (batch?.running) return;
    const n = batch?.available || 0;
    if (!confirm(`Build a full demo site for all ${n} fresh leads? They build in parallel (a few at a time) and appear here as each finishes. This runs many Opus builds and takes a while.`)) return;
    try {
      await postJSON("/api/build-batch", {});
      load();
    } catch (e) {
      alert((e as Error).message);
    }
  }

  // Poll faster while a batch is building so progress + new cards show live.
  useEffect(() => {
    if (!batch?.running) return;
    const t = setInterval(load, 4000);
    return () => clearInterval(t);
  }, [batch?.running, load]);

  return (
    <div className="mx-auto max-w-[1400px] px-7 py-7">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="label-mono">Shipped</div>
          <h1 className="mt-1 text-[28px] font-semibold tracking-tight gradient-text">Done Work</h1>
          <p className="mt-1 max-w-2xl text-[13.5px] text-ink-soft">
            Every site your agents have built. Launch one in a click, or deploy it to a public link you can drop straight into a cold email.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-xl border border-[var(--glass-border)] bg-white/[0.03] px-3.5 py-2 text-[12.5px] text-ink-soft">
            {sites.length} built · {sites.filter((s) => s.deployedUrl).length} live
          </span>
          <span
            className={cn(
              "rounded-xl border px-3 py-2 text-[12px]",
              host === "none"
                ? "border-amber-glow/30 bg-amber-glow/8 text-amber-glow"
                : "border-emerald-glow/30 bg-emerald-glow/8 text-emerald-glow",
            )}
            title={host === "none" ? "Run `npx surge login` once to enable free deploys" : `Deploying to ${host}`}
          >
            {host === "none" ? "host: connect one (npx surge login)" : `host: ${host}`}
          </span>
          {(batch?.available ?? 0) > 0 && (
            <button
              onClick={buildAll}
              disabled={batch?.running}
              title="Build a full demo site for every fresh lead, in parallel — all in one go"
              className={cn(
                "flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-[12.5px] font-semibold transition",
                batch?.running
                  ? "cursor-not-allowed border border-axio-400/30 bg-axio-500/10 text-axio-300"
                  : "bg-gradient-to-br from-axio-500 to-axio-700 text-white hover:brightness-110",
              )}
            >
              {batch?.running ? <Loader2 size={14} className="animate-spin" /> : <Hammer size={14} />}
              {batch?.running ? `Building ${batch.done}/${batch.total}` : `Build All (${batch?.available})`}
            </button>
          )}
          <button
            onClick={sendAll}
            disabled={sendingAll || eligible.length === 0}
            title={
              eligible.length === 0
                ? "Every demo that has a client email has already been sent"
                : "Deploy + email every demo that has a client address and hasn't been sent yet"
            }
            className={cn(
              "flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-[12.5px] font-semibold transition",
              sendingAll && "opacity-60",
              eligible.length === 0
                ? "cursor-not-allowed border border-[var(--glass-border)] bg-white/[0.03] text-ink-faint"
                : "bg-gradient-to-br from-rose-glow to-rose-600 text-[#1a0508] hover:brightness-110",
            )}
          >
            {sendingAll ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
            {sendingAll ? "Sending…" : eligible.length === 0 ? "All sent" : `Send All (${eligible.length})`}
          </button>
        </div>
      </div>
      {sendAllMsg && (
        <div className="mt-3 rounded-xl border border-emerald-glow/25 bg-emerald-glow/[0.06] px-4 py-2 text-[12.5px] text-emerald-glow">{sendAllMsg}</div>
      )}
      {batch?.running && (
        <div className="mt-3 rounded-xl border border-axio-400/25 bg-axio-500/[0.06] px-4 py-2.5 text-[12.5px] text-axio-200">
          Building {batch.done}/{batch.total} demos in parallel{batch.failed ? ` · ${batch.failed} failed` : ""}
          {batch.building.length > 0 && (
            <span className="text-ink-soft">
              {" "}· now: {batch.building.slice(0, 4).join(", ")}
              {batch.building.length > 4 ? ` +${batch.building.length - 4}` : ""}
            </span>
          )}
        </div>
      )}

      {loaded && sites.length === 0 ? (
        <div className="glass-card edge-light mt-6 flex flex-col items-center justify-center gap-3 px-6 py-16 text-center">
          <span className="grid h-14 w-14 place-items-center rounded-2xl bg-axio-500/12 text-axio-300">
            <Hammer size={24} />
          </span>
          <div className="text-[16px] font-semibold text-ink">Nothing built yet</div>
          <p className="max-w-[420px] text-[13px] text-ink-soft">
            Send the Website Builder some leads and the demo sites it ships will show up here, ready to launch and deploy.
          </p>
          <a href="/agents?focus=website" className="mt-1 rounded-xl bg-gradient-to-br from-axio-500 to-axio-700 px-4 py-2 text-[13px] font-semibold text-white">
            Open Website Builder
          </a>
        </div>
      ) : (
        (() => {
          const q = query.trim().toLowerCase();
          const filtered = q
            ? sites.filter((s) => `${s.name} ${s.outreach?.business || ""} ${s.outreach?.to || ""} ${s.id}`.toLowerCase().includes(q))
            : sites;
          const shown = filtered.slice(0, visible);
          return (
            <>
              <div className="mt-5 flex flex-wrap items-center gap-2">
                <div className="relative flex-1 min-w-[220px]">
                  <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-faint" />
                  <input
                    value={query}
                    onChange={(e) => {
                      setQuery(e.target.value);
                      setVisible(30);
                    }}
                    placeholder={`Search ${sites.length} demos by business, email…`}
                    className="w-full rounded-xl border border-[var(--glass-border)] bg-black/30 py-2 pl-9 pr-3 text-[13px] text-ink placeholder:text-ink-faint/70 focus:border-axio-400/50 focus:outline-none"
                  />
                </div>
                <span className="text-[12px] text-ink-faint">
                  showing {shown.length} of {filtered.length}
                  {q ? ` (filtered from ${sites.length})` : ""}
                </span>
              </div>
              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {shown.map((s, i) => (
                  <SiteCard key={s.id} site={s} delay={Math.min(i, 8) * 0.04} onChange={load} />
                ))}
              </div>
              {filtered.length > visible && (
                <div className="mt-6 flex justify-center">
                  <button
                    onClick={() => setVisible((v) => v + 30)}
                    className="rounded-xl border border-[var(--glass-border)] bg-white/[0.04] px-5 py-2.5 text-[13px] font-medium text-ink-soft transition hover:bg-white/[0.07] hover:text-ink"
                  >
                    Show more ({filtered.length - visible} left)
                  </button>
                </div>
              )}
            </>
          );
        })()
      )}
    </div>
  );
}

function SiteCard({ site, delay, onChange }: { site: BuiltSite; delay: number; onChange: () => void }) {
  const [launching, setLaunching] = useState(false);
  const [deploying, setDeploying] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [to, setTo] = useState(site.outreach?.to || "");
  const [sending, setSending] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [sentOk, setSentOk] = useState<string | null>(site.sentAt ? `Sent to ${site.sentTo}` : null);

  // When the list refreshes (e.g. after Send All), reflect the server's sent state on this card.
  useEffect(() => {
    if (site.sentAt) {
      setSentOk(`Sent to ${site.sentTo || site.outreach?.to || "client"}`);
      setConfirming(false);
    }
  }, [site.sentAt, site.sentTo, site.outreach?.to]);

  async function sendToClient() {
    if (!to.includes("@") || sending) return;
    setSending(true);
    setError(null);
    try {
      const r = await postJSON<{ ok?: boolean; error?: string }>("/api/work/send", { id: site.id, to });
      if (r.ok) {
        setSentOk(`Sent to ${to}`);
        onChange();
      } else setError(r.error || "Send failed");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSending(false);
    }
  }

  async function launch() {
    setLaunching(true);
    try {
      await postJSON("/api/work/launch", { id: site.id });
    } catch {
      /* ignore */
    } finally {
      setTimeout(() => setLaunching(false), 800);
    }
  }

  async function deploy() {
    setDeploying(true);
    setError(null);
    try {
      const r = await postJSON<{ ok?: boolean; url?: string; error?: string }>("/api/work/deploy", { id: site.id });
      if (r.url) onChange();
      else setError(r.error || "Deploy failed");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setDeploying(false);
    }
  }

  function copyLink() {
    if (!site.deployedUrl) return;
    navigator.clipboard?.writeText(site.deployedUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      className="glass-card group flex flex-col overflow-hidden"
    >
      {/* live preview */}
      <button onClick={launch} className="relative block h-[190px] w-full overflow-hidden border-b border-[var(--glass-border)] bg-black/40 text-left">
        {site.type === "html" ? (
          <iframe
            src={`/api/work/serve?id=${encodeURIComponent(site.id)}`}
            title={site.name}
            loading="lazy"
            className="pointer-events-none h-[380px] w-[200%] origin-top-left scale-50 border-0"
          />
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-2 text-ink-faint">
            <FolderOpen size={22} />
            <span className="text-[11.5px]">Next.js project · run it locally</span>
          </div>
        )}
        <div className="absolute inset-0 flex items-center justify-center bg-black/0 opacity-0 transition group-hover:bg-black/40 group-hover:opacity-100">
          <span className="flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 text-[12px] font-medium text-white backdrop-blur">
            {launching ? <Loader2 size={13} className="animate-spin" /> : <Play size={13} />} Launch
          </span>
        </div>
        {site.deployedUrl && (
          <span className="absolute right-2 top-2 flex items-center gap-1 rounded-full bg-emerald-glow/90 px-2 py-0.5 text-[10px] font-semibold text-[#04140d]">
            <Globe size={10} /> live
          </span>
        )}
      </button>

      {/* meta + actions */}
      <div className="flex flex-1 flex-col p-3.5">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="truncate text-[13.5px] font-semibold text-ink">{site.name}</div>
            <div className="label-mono mt-0.5 !text-[8.5px] truncate">{site.rel}</div>
          </div>
          <span className="shrink-0 rounded bg-white/[0.05] px-1.5 py-0.5 text-[9px] uppercase tracking-wider text-ink-faint">{site.type}</span>
        </div>
        <div className="mt-1 text-[10.5px] text-ink-faint">built {relativeTime(site.mtime)}</div>

        {site.deployedUrl ? (
          <div className="mt-3 flex items-center gap-1.5">
            <a href={site.deployedUrl} target="_blank" rel="noreferrer" className="flex min-w-0 flex-1 items-center gap-1.5 rounded-lg border border-emerald-glow/30 bg-emerald-glow/8 px-2.5 py-1.5 text-[11.5px] text-emerald-glow">
              <ExternalLink size={12} className="shrink-0" />
              <span className="truncate">{site.deployedUrl.replace("https://", "")}</span>
            </a>
            <button onClick={copyLink} title="Copy link for the email" className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-[var(--glass-border)] text-ink-soft hover:text-ink">
              {copied ? <Check size={13} className="text-emerald-glow" /> : <Copy size={13} />}
            </button>
          </div>
        ) : (
          <div className="mt-3 flex items-center gap-2">
            <button onClick={launch} className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-[var(--glass-border)] bg-white/[0.03] py-1.5 text-[12px] text-ink-soft transition hover:text-ink">
              {launching ? <Loader2 size={13} className="animate-spin" /> : <Play size={13} />} Launch
            </button>
            <button
              onClick={deploy}
              disabled={deploying}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-gradient-to-br from-axio-500 to-axio-700 py-1.5 text-[12px] font-semibold text-white transition hover:brightness-110 disabled:opacity-50"
            >
              {deploying ? <Loader2 size={13} className="animate-spin" /> : <Rocket size={13} />}
              {deploying ? "Deploying…" : "Deploy"}
            </button>
          </div>
        )}

        {/* Outreach: send the attached email to the client */}
        {site.outreach ? (
          sentOk ? (
            <div className="mt-2.5 flex items-center gap-1.5 rounded-lg bg-emerald-glow/10 px-2.5 py-2 text-[11.5px] text-emerald-glow">
              <Check size={13} /> {sentOk}
            </div>
          ) : confirming ? (
            <div className="mt-2.5 rounded-lg border border-rose-glow/30 bg-rose-glow/[0.06] p-2.5">
              <div className="text-[10.5px] uppercase tracking-wider text-ink-faint">Email this demo to the client</div>
              <div className="mt-0.5 truncate text-[13px] font-semibold text-ink">{to}</div>
              <div className="mt-2 flex items-center gap-2">
                <button
                  onClick={() => setConfirming(false)}
                  disabled={sending}
                  className="flex-1 rounded-lg border border-[var(--glass-border)] bg-white/[0.03] py-1.5 text-[12px] text-ink-soft transition hover:text-ink"
                >
                  Cancel
                </button>
                <button
                  onClick={sendToClient}
                  disabled={sending}
                  className="flex flex-[1.4] items-center justify-center gap-1.5 rounded-lg bg-gradient-to-br from-rose-glow to-rose-600 py-1.5 text-[12px] font-semibold text-[#1a0508] transition hover:brightness-110 disabled:opacity-50"
                >
                  {sending ? <Loader2 size={13} className="animate-spin" /> : <Send size={13} />}
                  {sending ? "Sending…" : "Confirm send"}
                </button>
              </div>
            </div>
          ) : (
            <div className="mt-2.5 flex items-center gap-1.5">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-white/[0.04] text-ink-faint">
                <Mail size={13} />
              </span>
              <input
                value={to}
                onChange={(e) => setTo(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && to.includes("@") && setConfirming(true)}
                placeholder="client@email.com"
                className="min-w-0 flex-1 rounded-lg border border-[var(--glass-border)] bg-white/[0.03] px-2.5 py-1.5 text-[12px] text-ink outline-none placeholder:text-ink-faint focus:border-[var(--glass-border-bright)]"
              />
              <button
                onClick={() => setConfirming(true)}
                disabled={!to.includes("@")}
                title="Review the recipient, then send this demo to the client"
                className="flex shrink-0 items-center gap-1.5 rounded-lg bg-gradient-to-br from-rose-glow to-rose-600 px-3 py-1.5 text-[12px] font-semibold text-[#1a0508] transition hover:brightness-110 disabled:opacity-40"
              >
                <Send size={13} /> Send
              </button>
            </div>
          )
        ) : (
          <div className="mt-2.5 text-[10.5px] text-ink-faint">
            No email attached. Rebuild via the Website Builder to attach one.
          </div>
        )}

        {error && <div className="mt-2 rounded-lg bg-amber-glow/10 px-2.5 py-1.5 text-[11px] text-amber-glow">{error}</div>}
      </div>
    </motion.div>
  );
}
