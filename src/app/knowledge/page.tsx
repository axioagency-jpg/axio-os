"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  BrainCircuit,
  Sparkles,
  Plus,
  X,
  Tag,
  Target,
  Users,
  Package,
  Megaphone,
  Palette,
  Box,
  Trophy,
  Lightbulb,
  StickyNote,
  Loader2,
  type LucideIcon,
} from "lucide-react";
import { getJSON, postJSON } from "@/lib/client";
import { accent, relativeTime, cn } from "@/lib/utils";
import type { MemoryEntry } from "@/lib/types";

type Kind = MemoryEntry["kind"];

interface KindMeta {
  label: string;
  accent: string;
  icon: LucideIcon;
  blurb: string;
}

const KIND_META: Record<Kind, KindMeta> = {
  goal: { label: "Goals", accent: "axio", icon: Target, blurb: "North-star outcomes AXIO is driving toward" },
  client: { label: "Clients", accent: "cyan", icon: Users, blurb: "Who you serve and what they need" },
  offer: { label: "Offers", accent: "emerald", icon: Package, blurb: "Packages, pricing and positioning" },
  campaign: { label: "Campaigns", accent: "blue", icon: Megaphone, blurb: "Plays in motion across channels" },
  brand: { label: "Brand", accent: "violet", icon: Palette, blurb: "Voice, story and visual identity" },
  product: { label: "Products", accent: "amber", icon: Box, blurb: "What you build and ship" },
  win: { label: "Wins", accent: "emerald", icon: Trophy, blurb: "Proof, results and momentum" },
  lesson: { label: "Lessons", accent: "rose", icon: Lightbulb, blurb: "Hard-won truths worth remembering" },
  note: { label: "Notes", accent: "axio", icon: StickyNote, blurb: "Loose context the Brain should keep" },
};

// Display order for sections and the composer select.
const KIND_ORDER: Kind[] = [
  "goal",
  "brand",
  "client",
  "offer",
  "campaign",
  "product",
  "win",
  "lesson",
  "note",
];

// Kinds surfaced in the stat strip.
const STAT_KINDS: Kind[] = ["client", "offer", "win", "lesson"];

interface MemoryResp {
  memory: MemoryEntry[];
}

export default function KnowledgeVault() {
  const [memory, setMemory] = useState<MemoryEntry[] | null>(null);
  const [composerOpen, setComposerOpen] = useState(false);

  const load = useCallback(() => {
    getJSON<MemoryResp>("/api/memory")
      .then((d) => setMemory(d.memory ?? []))
      .catch(() => setMemory([]));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const entries = memory ?? [];
  const total = entries.length;

  // Group by kind, preserving newest-first within each section.
  const grouped = useMemo(() => {
    const byKind = new Map<Kind, MemoryEntry[]>();
    for (const e of [...entries].sort((a, b) => b.createdAt - a.createdAt)) {
      const list = byKind.get(e.kind) ?? [];
      list.push(e);
      byKind.set(e.kind, list);
    }
    return KIND_ORDER.map((k) => ({ kind: k, items: byKind.get(k) ?? [] })).filter(
      (g) => g.items.length > 0,
    );
  }, [entries]);

  const countFor = useCallback(
    (k: Kind) => entries.filter((e) => e.kind === k).length,
    [entries],
  );

  function handleCreated(entry: MemoryEntry) {
    setMemory((prev) => [entry, ...(prev ?? [])]);
    setComposerOpen(false);
  }

  return (
    <div className="mx-auto max-w-[1400px] px-7 py-7">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl">
          <div className="label-mono">Long-Term Memory</div>
          <h1 className="mt-1 text-[28px] font-semibold tracking-tight gradient-text">
            Knowledge Vault
          </h1>
          <p className="mt-1 text-[13.5px] text-ink-soft">
            AXIO remembers forever — every goal, client, offer, win and lesson makes the
            system smarter. This is your company&apos;s living second brain.
          </p>
        </div>
        <button
          onClick={() => setComposerOpen(true)}
          className="flex items-center gap-2 rounded-xl border border-axio-500/40 bg-axio-500/10 px-4 py-2.5 text-[13px] font-medium text-axio-200 transition hover:border-axio-400/60 hover:bg-axio-500/15"
        >
          <Plus size={15} />
          Add to memory
        </button>
      </div>

      {/* Hero / brain line */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="glass-strong edge-light relative mt-6 flex items-center gap-4 overflow-hidden rounded-2xl px-5 py-4"
      >
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-axio-500 to-axio-700 glow-purple">
          <BrainCircuit size={20} className="text-white" />
        </span>
        <div className="min-w-0">
          <div className="text-[14px] font-semibold text-ink">
            {total > 0
              ? `${total} ${total === 1 ? "memory is" : "memories are"} compounding`
              : "The vault is waiting for its first memory"}
          </div>
          <div className="mt-0.5 text-[12.5px] text-ink-soft">
            Every entry is recalled by the Brain and all ten agents — context they never forget.
          </div>
        </div>
        <span className="ml-auto hidden items-center gap-1.5 rounded-full bg-emerald-glow/10 px-3 py-1.5 text-[10.5px] font-medium text-emerald-glow sm:flex">
          <span className="status-dot bg-emerald-glow" /> live
        </span>
      </motion.div>

      {/* Stat strip */}
      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <StatCard
          label="Total Memories"
          value={total}
          accentToken="axio"
          icon={Sparkles}
          delay={0}
        />
        {STAT_KINDS.map((k, i) => {
          const meta = KIND_META[k];
          return (
            <StatCard
              key={k}
              label={meta.label}
              value={countFor(k)}
              accentToken={meta.accent}
              icon={meta.icon}
              delay={(i + 1) * 0.05}
            />
          );
        })}
      </div>

      {/* Body */}
      {memory === null ? (
        <div className="mt-10 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="glass-card h-[120px] shimmer rounded-2xl" />
          ))}
        </div>
      ) : total === 0 ? (
        <EmptyVault onAdd={() => setComposerOpen(true)} />
      ) : (
        <div className="mt-9 space-y-10">
          {grouped.map((group) => {
            const meta = KIND_META[group.kind];
            const a = accent(meta.accent);
            const SectionIcon = meta.icon;
            return (
              <section key={group.kind}>
                <div className="flex items-center gap-2.5">
                  <span
                    className="grid h-7 w-7 place-items-center rounded-lg"
                    style={{ background: `rgba(${a.rgb},0.12)`, color: a.hex }}
                  >
                    <SectionIcon size={14} strokeWidth={2} />
                  </span>
                  <div className="label-mono !text-[11px]" style={{ color: a.hex }}>
                    {meta.label}
                  </div>
                  <span
                    className="grid h-5 min-w-5 place-items-center rounded-full px-1.5 text-[10.5px] font-semibold"
                    style={{ background: `rgba(${a.rgb},0.14)`, color: a.hex }}
                  >
                    {group.items.length}
                  </span>
                  <span className="hidden text-[11.5px] text-ink-faint md:inline">
                    {meta.blurb}
                  </span>
                </div>

                <div className="mt-3.5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {group.items.map((entry, i) => (
                    <MemoryCard key={entry.id} entry={entry} delay={i * 0.03} />
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}

      <AnimatePresence>
        {composerOpen && (
          <Composer onClose={() => setComposerOpen(false)} onCreated={handleCreated} />
        )}
      </AnimatePresence>
    </div>
  );
}

/* ── Stat card ──────────────────────────────────────────────── */

function StatCard({
  label,
  value,
  accentToken,
  icon: Icon,
  delay,
}: {
  label: string;
  value: number;
  accentToken: string;
  icon: LucideIcon;
  delay: number;
}) {
  const a = accent(accentToken);
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      className="glass-card edge-light relative overflow-hidden p-4"
    >
      <div className="flex items-start justify-between">
        <span className="label-mono">{label}</span>
        <span
          className="grid h-7 w-7 place-items-center rounded-lg"
          style={{ background: `rgba(${a.rgb},0.12)`, color: a.hex }}
        >
          <Icon size={14} strokeWidth={2} />
        </span>
      </div>
      <div className="mt-2 text-2xl font-semibold tracking-tight text-ink">{value}</div>
      <div
        className="pointer-events-none absolute -bottom-8 -right-6 h-20 w-20 rounded-full opacity-30 blur-2xl"
        style={{ background: a.hex }}
      />
    </motion.div>
  );
}

/* ── Memory card ────────────────────────────────────────────── */

function MemoryCard({ entry, delay }: { entry: MemoryEntry; delay: number }) {
  const meta = KIND_META[entry.kind] ?? KIND_META.note;
  const a = accent(meta.accent);
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      className="glass-card relative flex flex-col overflow-hidden p-4"
    >
      <span
        className="pointer-events-none absolute inset-x-0 top-0 h-px"
        style={{ background: `linear-gradient(90deg, transparent, rgba(${a.rgb},0.55), transparent)` }}
      />
      <div className="flex items-start justify-between gap-3">
        <div className="text-[14px] font-semibold leading-snug text-ink">{entry.title}</div>
        <span
          className="grid h-6 w-6 shrink-0 place-items-center rounded-md"
          style={{ background: `rgba(${a.rgb},0.12)`, color: a.hex }}
        >
          <meta.icon size={12} strokeWidth={2} />
        </span>
      </div>

      {entry.body && (
        <p className="mt-1.5 line-clamp-4 text-[12.5px] leading-relaxed text-ink-soft">
          {entry.body}
        </p>
      )}

      <div className="mt-auto pt-3">
        {entry.tags.length > 0 && (
          <div className="mb-2.5 flex flex-wrap gap-1.5">
            {entry.tags.map((t) => (
              <span
                key={t}
                className="flex items-center gap-1 rounded-md bg-white/[0.04] px-1.5 py-0.5 text-[10.5px] text-ink-soft"
              >
                <Tag size={9} className="text-ink-faint" />
                {t}
              </span>
            ))}
          </div>
        )}
        <div className="label-mono !text-[9.5px]">{relativeTime(entry.createdAt)}</div>
      </div>
    </motion.div>
  );
}

/* ── Empty state ────────────────────────────────────────────── */

function EmptyVault({ onAdd }: { onAdd: () => void }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="glass-card edge-light relative mt-10 flex flex-col items-center justify-center gap-4 overflow-hidden px-6 py-16 text-center"
    >
      <div className="grid-backdrop pointer-events-none absolute inset-0 opacity-60" />
      <span className="relative grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-axio-500 to-axio-700 glow-purple animate-orb">
        <BrainCircuit size={26} className="text-white" />
      </span>
      <div className="relative">
        <div className="text-[16px] font-semibold text-ink">Your second brain is empty</div>
        <p className="mx-auto mt-1.5 max-w-md text-[13px] text-ink-soft">
          Seed it with your goals, clients, offers, brand voice and the lessons you&apos;ve
          earned. From the first entry, AXIO starts compounding what it knows.
        </p>
      </div>
      <button
        onClick={onAdd}
        className="relative flex items-center gap-2 rounded-xl border border-axio-500/40 bg-axio-500/10 px-4 py-2.5 text-[13px] font-medium text-axio-200 transition hover:border-axio-400/60 hover:bg-axio-500/15"
      >
        <Plus size={15} />
        Add your first memory
      </button>
    </motion.div>
  );
}

/* ── Composer modal ─────────────────────────────────────────── */

function Composer({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: (entry: MemoryEntry) => void;
}) {
  const [kind, setKind] = useState<Kind>("note");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [tags, setTags] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canSave = title.trim().length > 0 && !saving;

  async function save() {
    if (!canSave) return;
    setSaving(true);
    setError(null);
    const tagList = tags
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);
    try {
      const { entry } = await postJSON<{ entry: MemoryEntry }>("/api/memory", {
        kind,
        title: title.trim(),
        body: body.trim(),
        tags: tagList,
      });
      onCreated(entry);
    } catch {
      setError("Could not save. Please try again.");
      setSaving(false);
    }
  }

  const a = accent(KIND_META[kind].accent);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, y: 18, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 18, scale: 0.98 }}
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="glass-strong edge-light relative w-full max-w-lg overflow-hidden rounded-2xl"
      >
        <div className="flex items-center gap-2.5 border-b border-[var(--glass-border)] px-5 py-3.5">
          <span className="grid h-8 w-8 place-items-center rounded-xl bg-gradient-to-br from-axio-500 to-axio-700 glow-purple">
            <Sparkles size={15} className="text-white" />
          </span>
          <div>
            <div className="text-[14px] font-semibold text-ink">Add to memory</div>
            <div className="label-mono">teach the Brain something new</div>
          </div>
          <button
            onClick={onClose}
            className="ml-auto grid h-7 w-7 place-items-center rounded-lg text-ink-faint transition hover:bg-white/5 hover:text-ink"
          >
            <X size={15} />
          </button>
        </div>

        <div className="space-y-4 p-5">
          {/* Kind picker */}
          <div>
            <div className="label-mono mb-2">Kind</div>
            <div className="flex flex-wrap gap-1.5">
              {KIND_ORDER.map((k) => {
                const meta = KIND_META[k];
                const c = accent(meta.accent);
                const active = k === kind;
                return (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setKind(k)}
                    className={cn(
                      "flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11.5px] font-medium transition",
                      active
                        ? "text-ink"
                        : "border-[var(--glass-border)] text-ink-soft hover:text-ink",
                    )}
                    style={
                      active
                        ? {
                            background: `rgba(${c.rgb},0.14)`,
                            borderColor: `rgba(${c.rgb},0.45)`,
                            color: c.hex,
                          }
                        : undefined
                    }
                  >
                    <meta.icon size={12} strokeWidth={2} />
                    {meta.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Title */}
          <div>
            <div className="label-mono mb-2">Title</div>
            <input
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Acme Co — enterprise retainer"
              className="w-full rounded-xl border border-[var(--glass-border)] bg-white/[0.03] px-3.5 py-2.5 text-[13.5px] text-ink outline-none transition placeholder:text-ink-faint focus:border-axio-500/50"
            />
          </div>

          {/* Body */}
          <div>
            <div className="label-mono mb-2">Body</div>
            <textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              rows={4}
              placeholder="What should AXIO remember about this? Context, details, the why…"
              className="no-scrollbar w-full resize-none rounded-xl border border-[var(--glass-border)] bg-white/[0.03] px-3.5 py-2.5 text-[13px] leading-relaxed text-ink outline-none transition placeholder:text-ink-faint focus:border-axio-500/50"
            />
          </div>

          {/* Tags */}
          <div>
            <div className="label-mono mb-2">Tags</div>
            <input
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              placeholder="comma, separated, tags"
              className="w-full rounded-xl border border-[var(--glass-border)] bg-white/[0.03] px-3.5 py-2.5 text-[13.5px] text-ink outline-none transition placeholder:text-ink-faint focus:border-axio-500/50"
            />
          </div>

          {error && <div className="text-[12px] text-rose-glow">{error}</div>}
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-[var(--glass-border)] px-5 py-3.5">
          <div className="label-mono">
            saved to <span style={{ color: a.hex }}>{KIND_META[kind].label}</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="rounded-xl px-3.5 py-2 text-[13px] text-ink-soft transition hover:text-ink"
            >
              Cancel
            </button>
            <button
              onClick={save}
              disabled={!canSave}
              className="flex items-center gap-2 rounded-xl border border-axio-500/40 bg-axio-500/10 px-4 py-2 text-[13px] font-medium text-axio-200 transition hover:border-axio-400/60 hover:bg-axio-500/15 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {saving ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}
              {saving ? "Saving…" : "Save memory"}
            </button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
