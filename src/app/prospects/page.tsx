"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Send, RefreshCw, Loader2, Inbox, MessagesSquare, ChevronLeft, AlertCircle } from "lucide-react";
import { getJSON, postJSON } from "@/lib/client";
import { relativeTime, cn } from "@/lib/utils";

interface Msg {
  id: string;
  dir: "out" | "in";
  subject: string;
  text: string;
  date: number;
  from?: string;
  to?: string;
}
interface Summary {
  email: string;
  business: string;
  siteId?: string;
  lastAt: number;
  unread: number;
  hasReply: boolean;
  preview: { dir: string; text: string };
}
interface Conversation {
  email: string;
  business: string;
  siteId?: string;
  messages: Msg[];
}

export default function ProspectsPage() {
  const [list, setList] = useState<Summary[]>([]);
  const [configured, setConfigured] = useState(true);
  const [active, setActive] = useState<string | null>(null);
  const [convo, setConvo] = useState<Conversation | null>(null);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const loadList = useCallback(() => {
    getJSON<{ configured: boolean; conversations: Summary[] }>("/api/conversations")
      .then((d) => {
        setConfigured(d.configured);
        setList(d.conversations);
      })
      .catch(() => {});
  }, []);

  const loadConvo = useCallback((email: string) => {
    getJSON<{ conversation: Conversation | null }>(`/api/conversations?email=${encodeURIComponent(email)}`)
      .then((d) => setConvo(d.conversation))
      .catch(() => {});
    postJSON("/api/conversations", { action: "read", email }).then(loadList).catch(() => {});
  }, [loadList]);

  useEffect(() => {
    loadList();
    const t = setInterval(() => {
      loadList();
      if (active) loadConvo(active);
    }, 12000);
    return () => clearInterval(t);
  }, [loadList, loadConvo, active]);

  useEffect(() => {
    if (active) loadConvo(active);
  }, [active, loadConvo]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [convo?.messages.length]);

  async function send() {
    if (!draft.trim() || !active || sending) return;
    setSending(true);
    setErr(null);
    try {
      const r = await postJSON<{ ok?: boolean; error?: string }>("/api/conversations", { action: "reply", email: active, text: draft });
      if (r.ok) {
        setDraft("");
        loadConvo(active);
      } else setErr(r.error || "Send failed");
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setSending(false);
    }
  }

  async function sync() {
    setSyncing(true);
    await postJSON("/api/conversations", { action: "sync" }).catch(() => {});
    loadList();
    if (active) loadConvo(active);
    setSyncing(false);
  }

  return (
    <div className="flex h-[calc(100dvh-3.5rem)] lg:h-screen">
      {/* Conversation list */}
      <aside className={cn("flex w-full flex-col border-r border-[var(--glass-border)] md:w-[320px]", active && "hidden md:flex")}>
        <div className="flex items-center justify-between border-b border-[var(--glass-border)] px-4 py-3.5">
          <div>
            <div className="label-mono">Inbox</div>
            <h1 className="text-[18px] font-semibold tracking-tight text-ink">Prospects</h1>
          </div>
          <button onClick={sync} title="Check for new replies" className="grid h-8 w-8 place-items-center rounded-lg border border-[var(--glass-border)] bg-white/[0.03] text-ink-soft hover:text-ink">
            <RefreshCw size={13} className={cn(syncing && "animate-spin")} />
          </button>
        </div>

        {!configured && (
          <div className="flex items-start gap-2 border-b border-amber-glow/20 bg-amber-glow/[0.06] px-4 py-2.5 text-[11.5px] text-amber-glow">
            <AlertCircle size={13} className="mt-0.5 shrink-0" />
            <span>Add a Gmail app password (<span className="font-mono">AXIO_IMAP_*</span>) to see prospect replies here.</span>
          </div>
        )}

        <div className="no-scrollbar flex-1 overflow-y-auto">
          {list.length === 0 ? (
            <div className="flex flex-col items-center gap-2 px-6 py-16 text-center text-ink-faint">
              <Inbox size={22} />
              <span className="text-[12.5px]">No prospects yet. Send a demo from Done Work.</span>
            </div>
          ) : (
            list.map((c) => (
              <button
                key={c.email}
                onClick={() => setActive(c.email)}
                className={cn(
                  "flex w-full items-center gap-3 border-b border-[var(--glass-border)]/50 px-4 py-3 text-left transition hover:bg-white/[0.03]",
                  active === c.email && "bg-white/[0.05]",
                )}
              >
                <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-axio-500/30 to-axio-700/30 text-[12px] font-semibold text-axio-200">
                  {c.business.slice(0, 2).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-[13px] font-medium text-ink">{c.business}</span>
                    <span className="shrink-0 text-[10.5px] text-ink-faint">{relativeTime(c.lastAt)}</span>
                  </div>
                  <div className="truncate text-[11.5px] text-ink-soft">
                    {c.preview.dir === "out" && <span className="text-ink-faint">You: </span>}
                    {c.preview.text || "(no text)"}
                  </div>
                </div>
                {c.unread > 0 && <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-glow" />}
              </button>
            ))
          )}
        </div>
      </aside>

      {/* Thread */}
      <section className={cn("flex min-w-0 flex-1 flex-col", !active && "hidden md:flex")}>
        {convo ? (
          <>
            <div className="flex items-center gap-3 border-b border-[var(--glass-border)] px-5 py-3">
              <button onClick={() => setActive(null)} className="md:hidden text-ink-soft">
                <ChevronLeft size={18} />
              </button>
              <div className="min-w-0">
                <div className="truncate text-[14px] font-semibold text-ink">{convo.business}</div>
                <div className="truncate text-[11.5px] text-ink-faint">{convo.email}</div>
              </div>
            </div>

            <div ref={scrollRef} className="no-scrollbar flex-1 space-y-3 overflow-y-auto px-5 py-5">
              {convo.messages.map((m) => (
                <div key={m.id} className={cn("flex", m.dir === "out" ? "justify-end" : "justify-start")}>
                  <div
                    className={cn(
                      "max-w-[78%] rounded-2xl px-3.5 py-2.5 text-[13px] leading-relaxed whitespace-pre-wrap break-words",
                      m.dir === "out"
                        ? "bg-gradient-to-br from-axio-500 to-axio-700 text-white rounded-br-md"
                        : "border border-[var(--glass-border)] bg-white/[0.04] text-ink rounded-bl-md",
                    )}
                  >
                    {m.text}
                    <div className={cn("mt-1.5 text-[9.5px]", m.dir === "out" ? "text-white/55" : "text-ink-faint")}>
                      {m.dir === "out" ? "You" : convo.business} · {relativeTime(m.date)}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {err && <div className="mx-5 mb-2 rounded-lg bg-rose-glow/10 px-3 py-1.5 text-[11.5px] text-rose-glow">{err}</div>}

            <div className="border-t border-[var(--glass-border)] p-3">
              <div className="flex items-end gap-2">
                <textarea
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      send();
                    }
                  }}
                  rows={1}
                  placeholder={`Reply to ${convo.business}…`}
                  className="no-scrollbar max-h-32 min-h-[42px] flex-1 resize-none rounded-xl border border-[var(--glass-border)] bg-white/[0.03] px-3.5 py-2.5 text-[13px] text-ink outline-none placeholder:text-ink-faint focus:border-[var(--glass-border-bright)]"
                />
                <button
                  onClick={send}
                  disabled={sending || !draft.trim()}
                  className="grid h-[42px] w-[42px] shrink-0 place-items-center rounded-xl bg-gradient-to-br from-axio-500 to-axio-700 text-white transition hover:brightness-110 disabled:opacity-40"
                >
                  {sending ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
                </button>
              </div>
              <div className="mt-1 px-1 text-[10px] text-ink-faint">Sends from your configured address · Enter to send, Shift+Enter for a new line</div>
            </div>
          </>
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 text-ink-faint">
            <MessagesSquare size={28} />
            <span className="text-[13px]">Pick a prospect to see the conversation</span>
          </div>
        )}
      </section>
    </div>
  );
}
