"use client";

import { useCallback, useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Inbox, RefreshCw, CheckCheck, MailX, Eye, MousePointerClick, Clock, Send, MessageSquareText, Reply as ReplyIcon, Repeat, Loader2 } from "lucide-react";
import { getJSON, postJSON } from "@/lib/client";
import { relativeTime, cn } from "@/lib/utils";

interface SentRow {
  siteId: string;
  business: string;
  to: string;
  subject: string;
  sentAt: number;
  messageId?: string;
  status: string;
}

interface ReplyRow {
  id: string;
  from: string;
  fromName: string;
  subject: string;
  date: number;
  siteId?: string;
  business?: string;
  seen: boolean;
}

interface FollowRow {
  siteId: string;
  business: string;
  to: string;
  sentAt: number;
  touchesSent: number;
  nextTouch: number | null;
  nextDueAt: number | null;
  status: "active" | "replied" | "role-skipped" | "paused" | "done";
}
interface FollowStatus {
  paused: boolean;
  sentToday: number;
  dailyCap: number;
  rows: FollowRow[];
}

const STATUS: Record<string, { label: string; cls: string; icon: typeof CheckCheck }> = {
  delivered: { label: "Delivered", cls: "border-emerald-glow/30 bg-emerald-glow/10 text-emerald-glow", icon: CheckCheck },
  opened: { label: "Opened", cls: "border-axio-400/30 bg-axio-500/12 text-axio-300", icon: Eye },
  clicked: { label: "Clicked", cls: "border-axio-400/40 bg-axio-500/16 text-axio-200", icon: MousePointerClick },
  bounced: { label: "Bounced", cls: "border-rose-glow/30 bg-rose-glow/10 text-rose-glow", icon: MailX },
  complained: { label: "Marked spam", cls: "border-rose-glow/30 bg-rose-glow/10 text-rose-glow", icon: MailX },
  delivery_delayed: { label: "Delayed", cls: "border-amber-glow/30 bg-amber-glow/10 text-amber-glow", icon: Clock },
  sent: { label: "Sent", cls: "border-[var(--glass-border)] bg-white/[0.04] text-ink-soft", icon: Send },
  replied: { label: "Replied", cls: "border-emerald-glow/50 bg-emerald-glow/16 text-emerald-glow", icon: ReplyIcon },
};

export default function OutreachPage() {
  const [rows, setRows] = useState<SentRow[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [replies, setReplies] = useState<ReplyRow[]>([]);
  const [repliesCfg, setRepliesCfg] = useState(true);
  const [follow, setFollow] = useState<FollowStatus | null>(null);
  const [followBusy, setFollowBusy] = useState(false);

  const load = useCallback((manual?: boolean) => {
    if (manual) setRefreshing(true);
    getJSON<{ sent: SentRow[] }>("/api/outreach")
      .then((d) => {
        setRows(d.sent);
        setLoaded(true);
      })
      .catch(() => setLoaded(true))
      .finally(() => setRefreshing(false));
    getJSON<{ configured: boolean; replies: ReplyRow[] }>("/api/replies")
      .then((d) => {
        setRepliesCfg(d.configured);
        setReplies(d.replies);
      })
      .catch(() => {});
    getJSON<FollowStatus>("/api/followups").then(setFollow).catch(() => {});
  }, []);

  async function followAction(action: "pause" | "resume" | "run") {
    setFollowBusy(true);
    try {
      await postJSON("/api/followups", { action });
      load();
    } catch {
      /* ignore */
    } finally {
      setFollowBusy(false);
    }
  }

  useEffect(() => {
    load();
    const t = setInterval(() => load(), 15000);
    return () => clearInterval(t);
  }, [load]);

  const repliedSites = new Set(replies.map((r) => r.siteId).filter(Boolean));
  const rowStatus = (r: SentRow) => (repliedSites.has(r.siteId) ? "replied" : r.status);
  const delivered = rows.filter((r) => ["delivered", "opened", "clicked"].includes(r.status)).length;
  const opened = rows.filter((r) => ["opened", "clicked"].includes(r.status)).length;

  async function markSeen() {
    await postJSON("/api/replies", { action: "seen" }).catch(() => {});
    load();
  }

  return (
    <div className="mx-auto max-w-[1200px] px-7 py-7">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="label-mono">Outbox</div>
          <h1 className="mt-1 text-[28px] font-semibold tracking-tight gradient-text">Outreach</h1>
          <p className="mt-1 max-w-2xl text-[13.5px] text-ink-soft">
            Every email AXIO has sent, with live delivery status from Resend. Sent from{" "}
            <span className="text-ink">your configured address</span>.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-xl border border-[var(--glass-border)] bg-white/[0.03] px-3.5 py-2 text-[12.5px] text-ink-soft">
            {rows.length} sent · {delivered} delivered · {opened} opened
            {replies.length > 0 && <span className="text-emerald-glow"> · {replies.length} replied</span>}
          </span>
          <button
            onClick={() => load(true)}
            className="grid h-9 w-9 place-items-center rounded-xl border border-[var(--glass-border)] bg-white/[0.03] text-ink-soft transition hover:text-ink"
            title="Refresh status"
          >
            <RefreshCw size={14} className={cn(refreshing && "animate-spin")} />
          </button>
        </div>
      </div>

      {/* Auto follow-up sequences */}
      {follow && follow.rows.length > 0 && (() => {
        const active = follow.rows.filter((r) => r.status === "active").length;
        const replied = follow.rows.filter((r) => r.status === "replied").length;
        const roleSkipped = follow.rows.filter((r) => r.status === "role-skipped").length;
        const done = follow.rows.filter((r) => r.status === "done").length;
        const dueNow = follow.rows.filter((r) => r.status === "active" && r.nextDueAt && r.nextDueAt <= Date.now()).length;
        return (
          <div className="glass-card mt-6 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="grid h-8 w-8 place-items-center rounded-xl bg-axio-500/14 text-axio-300">
                  <Repeat size={15} />
                </span>
                <div>
                  <div className="text-[14px] font-semibold text-ink">Auto follow-ups {follow.paused && <span className="text-amber-glow">· paused</span>}</div>
                  <div className="text-[11.5px] text-ink-faint">
                    {active} in sequence · {replied} replied (stopped) · {done} finished · {roleSkipped} role-address skipped · {follow.sentToday}/{follow.dailyCap} sent today
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {dueNow > 0 && <span className="rounded-lg border border-amber-glow/30 bg-amber-glow/10 px-2.5 py-1 text-[11.5px] text-amber-glow">{dueNow} due now</span>}
                <button
                  onClick={() => followAction("run")}
                  disabled={followBusy || follow.paused}
                  className="flex items-center gap-1.5 rounded-xl bg-gradient-to-br from-axio-500 to-axio-700 px-3.5 py-2 text-[12.5px] font-semibold text-white transition hover:brightness-110 disabled:opacity-50"
                >
                  {followBusy ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
                  Send due now
                </button>
                <button
                  onClick={() => followAction(follow.paused ? "resume" : "pause")}
                  disabled={followBusy}
                  className="rounded-xl border border-[var(--glass-border)] bg-white/[0.03] px-3.5 py-2 text-[12.5px] font-medium text-ink-soft transition hover:text-ink disabled:opacity-50"
                >
                  {follow.paused ? "Resume" : "Pause"}
                </button>
              </div>
            </div>
            <p className="mt-2.5 text-[11.5px] text-ink-soft">
              Short, plain-text, threaded touches at <span className="text-ink">+2, +5 and +9 days</span> — and it <span className="text-emerald-glow">stops the instant they reply</span>. Throttled to {follow.dailyCap}/day and skips info@/contact@ role inboxes, to protect your sending domain.
            </p>
          </div>
        );
      })()}

      {/* Replies: who wrote back */}
      {replies.length > 0 && (
        <div className="glass-card edge-light mt-6 overflow-hidden border-emerald-glow/25">
          <div className="flex items-center justify-between border-b border-[var(--glass-border)] bg-emerald-glow/[0.06] px-5 py-3">
            <div className="flex items-center gap-2 text-[13px] font-semibold text-emerald-glow">
              <MessageSquareText size={15} /> {replies.length} {replies.length === 1 ? "reply" : "replies"} to your outreach
            </div>
            <button onClick={markSeen} className="rounded-lg border border-[var(--glass-border)] bg-white/[0.03] px-2.5 py-1 text-[11.5px] text-ink-soft transition hover:text-ink">
              Mark all read
            </button>
          </div>
          {replies.slice(0, 8).map((rp) => (
            <a
              key={rp.id}
              href={`https://mail.google.com/mail/u/0/#search/${encodeURIComponent("from:" + rp.from)}`}
              target="_blank"
              rel="noreferrer"
              className={cn(
                "flex items-center gap-3 border-b border-[var(--glass-border)]/60 px-5 py-3 last:border-0 transition hover:bg-white/[0.03]",
                !rp.seen && "bg-emerald-glow/[0.04]",
              )}
            >
              {!rp.seen && <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-glow" />}
              <div className="min-w-0 flex-1">
                <div className="truncate text-[13px] font-medium text-ink">
                  {rp.business || rp.fromName} <span className="text-ink-faint">· {rp.from}</span>
                </div>
                <div className="truncate text-[11.5px] text-ink-soft">{rp.subject}</div>
              </div>
              <div className="shrink-0 text-[11px] text-ink-faint">{relativeTime(rp.date)}</div>
            </a>
          ))}
        </div>
      )}

      {!repliesCfg && (
        <div className="glass-card mt-6 flex items-center gap-2 px-5 py-3 text-[12.5px] text-ink-soft">
          <ReplyIcon size={14} className="text-axio-300" />
          Want AXIO to notify you when prospects reply? Add a Gmail app password (<span className="text-ink">AXIO_IMAP_USER</span> + <span className="text-ink">AXIO_IMAP_PASSWORD</span>) to <span className="text-ink">.env.local</span>.
        </div>
      )}

      {loaded && rows.length === 0 ? (
        <div className="glass-card edge-light mt-6 flex flex-col items-center justify-center gap-3 px-6 py-16 text-center">
          <span className="grid h-14 w-14 place-items-center rounded-2xl bg-axio-500/12 text-axio-300">
            <Inbox size={24} />
          </span>
          <div className="text-[16px] font-semibold text-ink">Nothing sent yet</div>
          <p className="max-w-[420px] text-[13px] text-ink-soft">
            Send a demo from the Done Work tab and it will show up here with delivery, open, and bounce status.
          </p>
          <a href="/done-work" className="mt-1 rounded-xl bg-gradient-to-br from-axio-500 to-axio-700 px-4 py-2 text-[13px] font-semibold text-white">
            Go to Done Work
          </a>
        </div>
      ) : (
        <div className="glass-card mt-6 overflow-hidden">
          <div className="grid grid-cols-[1.4fr_1.6fr_1fr_auto] gap-3 border-b border-[var(--glass-border)] px-5 py-3 text-[10.5px] uppercase tracking-wider text-ink-faint">
            <div>Business</div>
            <div>To · Subject</div>
            <div>Sent</div>
            <div>Status</div>
          </div>
          {rows.map((r, i) => {
            const s = STATUS[rowStatus(r)] || STATUS.sent;
            const Icon = s.icon;
            return (
              <motion.div
                key={r.siteId + r.sentAt}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: Math.min(i * 0.03, 0.4) }}
                className="grid grid-cols-[1.4fr_1.6fr_1fr_auto] items-center gap-3 border-b border-[var(--glass-border)]/60 px-5 py-3.5 last:border-0 hover:bg-white/[0.02]"
              >
                <div className="min-w-0">
                  <div className="truncate text-[13.5px] font-medium text-ink">{r.business}</div>
                </div>
                <div className="min-w-0">
                  <div className="truncate text-[12.5px] text-axio-300">{r.to}</div>
                  <div className="truncate text-[11.5px] text-ink-faint">{r.subject}</div>
                </div>
                <div className="text-[12px] text-ink-soft">{relativeTime(r.sentAt)}</div>
                <div>
                  <span className={cn("flex w-fit items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium", s.cls)}>
                    <Icon size={11} /> {s.label}
                  </span>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}
