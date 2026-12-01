"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { X, Send, Loader2, Check, Mail, AlertTriangle } from "lucide-react";
import { postJSON, type DraftEmail } from "@/lib/client";

export function EmailComposer({
  draft,
  onClose,
}: {
  draft: DraftEmail;
  onClose: () => void;
}) {
  const [to, setTo] = useState(draft.to);
  const [subject, setSubject] = useState(draft.subject);
  const [body, setBody] = useState(draft.body);
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; msg: string } | null>(null);

  async function send() {
    if (!to.trim() || !subject.trim() || sending) return;
    setSending(true);
    setResult(null);
    try {
      const esc = body.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
      const html = `<div style="font-family:-apple-system,Segoe UI,Roboto,sans-serif;font-size:15px;line-height:1.6;color:#1a1a1a;white-space:pre-wrap">${esc}</div>`;
      const r = await postJSON<{ ok?: boolean; id?: string; error?: string }>("/api/integrations", {
        action: "send-email",
        to: to.trim(),
        subject: subject.trim(),
        html,
        text: body,
      });
      if (r.ok) setResult({ ok: true, msg: `Sent · ${r.id}` });
      else setResult({ ok: false, msg: r.error || "Send failed" });
    } catch (e) {
      setResult({ ok: false, msg: (e as Error).message });
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[60] grid place-items-center bg-black/60 p-4 backdrop-blur-sm" onClick={onClose}>
      <motion.div
        initial={{ opacity: 0, y: 12, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="glass-strong w-full max-w-lg rounded-2xl border border-[var(--glass-border)] p-5"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-rose-glow/12 text-rose-glow">
              <Mail size={16} />
            </span>
            <div className="text-[15px] font-semibold text-ink">Send email</div>
          </div>
          <button onClick={onClose} className="grid h-8 w-8 place-items-center rounded-lg text-ink-faint hover:bg-white/5 hover:text-ink">
            <X size={16} />
          </button>
        </div>

        <div className="mt-4 space-y-3">
          <label className="block">
            <div className="label-mono mb-1.5">To</div>
            <input value={to} onChange={(e) => setTo(e.target.value)} placeholder="owner@business.com" className="axio-input" />
          </label>
          <label className="block">
            <div className="label-mono mb-1.5">Subject</div>
            <input value={subject} onChange={(e) => setSubject(e.target.value)} className="axio-input" />
          </label>
          <label className="block">
            <div className="label-mono mb-1.5">Body</div>
            <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={9} className="axio-input resize-none leading-relaxed" />
          </label>
        </div>

        {result && (
          <div
            className={`mt-3 flex items-start gap-2 rounded-lg px-3 py-2 text-[12px] ${
              result.ok ? "bg-emerald-glow/10 text-emerald-glow" : "bg-amber-glow/10 text-amber-glow"
            }`}
          >
            {result.ok ? <Check size={14} className="mt-px shrink-0" /> : <AlertTriangle size={14} className="mt-px shrink-0" />}
            <span>{result.msg}</span>
          </div>
        )}

        <div className="mt-4 flex items-center justify-between">
          <span className="label-mono !text-[9px]">resend · tip: send to yourself to preview</span>
          {result?.ok ? (
            <button onClick={onClose} className="rounded-xl bg-white/10 px-4 py-2 text-[13px] font-medium text-ink hover:bg-white/15">
              Done
            </button>
          ) : (
            <button
              onClick={send}
              disabled={sending || !to.trim() || !subject.trim()}
              className="flex items-center gap-1.5 rounded-xl bg-gradient-to-br from-rose-glow to-rose-600 px-5 py-2 text-[13px] font-semibold text-[#1a0508] transition hover:brightness-110 disabled:opacity-40"
            >
              {sending ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
              {sending ? "Sending…" : "Send via Resend"}
            </button>
          )}
        </div>
      </motion.div>
    </div>
  );
}
