"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Sparkles,
  Target,
  Activity,
  Gauge,
  Send,
  Loader2,
  Compass,
  ChevronDown,
} from "lucide-react";
import { MissionCard } from "@/components/MissionCard";
import { getJSON, postJSON } from "@/lib/client";
import { accent, cn } from "@/lib/utils";
import type { Mission, MissionStatus } from "@/lib/types";

// ── Board columns ──────────────────────────────────────────────
// "proposed" is folded into the Queued column so nothing is orphaned.
type ColumnKey = "active" | "queued" | "review" | "blocked" | "done";

const COLUMNS: {
  key: ColumnKey;
  label: string;
  accent: string;
  match: MissionStatus[];
}[] = [
  { key: "active", label: "Active", accent: "emerald", match: ["active"] },
  { key: "queued", label: "Queued", accent: "amber", match: ["queued", "proposed"] },
  { key: "review", label: "Review", accent: "violet", match: ["review"] },
  { key: "blocked", label: "Blocked", accent: "rose", match: ["blocked"] },
  { key: "done", label: "Done", accent: "cyan", match: ["done"] },
];

// Order missions can be advanced through via the inline dropdown.
const STATUS_FLOW: MissionStatus[] = [
  "proposed",
  "queued",
  "active",
  "review",
  "blocked",
  "done",
];

const STATUS_LABEL: Record<MissionStatus, string> = {
  proposed: "Proposed",
  queued: "Queued",
  active: "Active",
  review: "Review",
  blocked: "Blocked",
  done: "Done",
};

interface MissionsResp {
  missions: Mission[];
}

export default function MissionsPage() {
  const [missions, setMissions] = useState<Mission[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [goal, setGoal] = useState("");
  const [planning, setPlanning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    try {
      const d = await getJSON<MissionsResp>("/api/missions");
      setMissions(d.missions ?? []);
    } catch {
      /* keep last good state */
    } finally {
      setLoaded(true);
    }
  }, []);

  useEffect(() => {
    load();
    const t = setInterval(load, 10000);
    return () => clearInterval(t);
  }, [load]);

  // Close any open status menu on outside click.
  useEffect(() => {
    if (!openMenu) return;
    const close = () => setOpenMenu(null);
    window.addEventListener("click", close);
    return () => window.removeEventListener("click", close);
  }, [openMenu]);

  async function plan() {
    const text = goal.trim();
    if (!text || planning) return;
    setPlanning(true);
    setError(null);
    try {
      await postJSON("/api/brain/plan", { goal: text });
      setGoal("");
      await load();
    } catch {
      setError("The Brain couldn't decompose that goal. Try again in a moment.");
    } finally {
      setPlanning(false);
    }
  }

  async function setStatus(m: Mission, status: MissionStatus) {
    setOpenMenu(null);
    if (status === m.status) return;
    // Optimistic update — snap the card to its new column instantly.
    setMissions((prev) =>
      prev.map((x) =>
        x.id === m.id ? { ...x, status, updatedAt: Date.now() } : x,
      ),
    );
    try {
      await postJSON("/api/missions", { id: m.id, status });
    } catch {
      load(); // reconcile with server on failure
    }
  }

  // ── Stats strip ──
  const stats = useMemo(() => {
    const total = missions.length;
    const active = missions.filter((m) => m.status === "active").length;
    const done = missions.filter((m) => m.status === "done").length;
    const avgRoi = total
      ? Math.round(missions.reduce((s, m) => s + (m.roiScore || 0), 0) / total)
      : 0;
    return { total, active, done, avgRoi };
  }, [missions]);

  const grouped = useMemo(() => {
    const sort = (a: Mission, b: Mission) =>
      a.priority - b.priority || b.roiScore - a.roiScore;
    return COLUMNS.map((c) => ({
      ...c,
      items: missions.filter((m) => c.match.includes(m.status)).sort(sort),
    }));
  }, [missions]);

  const empty = loaded && missions.length === 0;

  return (
    <div className="mx-auto max-w-[1400px] px-7 py-7">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="label-mono">Operations</div>
          <h1 className="mt-1 text-[28px] font-semibold tracking-tight gradient-text">
            Missions Board
          </h1>
          <p className="mt-1 max-w-xl text-[13.5px] text-ink-soft">
            Every goal you set is decomposed by the Brain into prioritized
            missions and routed to the right agents. Track them flowing from
            queued to done.
          </p>
        </div>

        {/* Stat strip */}
        <div className="flex gap-2.5">
          <Stat icon="missions" label="Missions" value={String(stats.total)} accentToken="axio" />
          <Stat icon="active" label="Active" value={String(stats.active)} accentToken="emerald" />
          <Stat icon="roi" label="Avg ROI" value={stats.total ? String(stats.avgRoi) : "—"} accentToken="cyan" />
        </div>
      </div>

      {/* New goal composer */}
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45 }}
        className="glass-card edge-light mt-6 p-2.5"
      >
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <span className="ml-1.5 hidden sm:grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-axio-500 to-axio-700 glow-purple">
            <Sparkles size={16} className="text-white" />
          </span>
          <input
            ref={inputRef}
            value={goal}
            onChange={(e) => setGoal(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") plan();
            }}
            disabled={planning}
            placeholder="Set a goal — e.g. “Land 5 paying agency clients this month”"
            className="min-w-0 flex-1 bg-transparent px-2 text-[14px] text-ink placeholder:text-ink-faint focus:outline-none disabled:opacity-60"
          />
          <button
            onClick={plan}
            disabled={planning || !goal.trim()}
            className={cn(
              "flex shrink-0 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-[13px] font-semibold transition",
              planning || !goal.trim()
                ? "cursor-not-allowed bg-white/[0.04] text-ink-faint"
                : "bg-gradient-to-br from-axio-500 to-axio-700 text-white hover:brightness-110 glow-purple",
            )}
          >
            {planning ? (
              <>
                <Loader2 size={15} className="animate-spin" />
                Planning…
              </>
            ) : (
              <>
                <Send size={14} />
                New goal
              </>
            )}
          </button>
        </div>

        {planning && (
          <div className="mt-2 flex items-center gap-2.5 px-2 pb-1 text-[11.5px] text-ink-soft">
            <span className="h-1 flex-1 overflow-hidden rounded-full bg-white/5">
              <span className="block h-full w-1/3 rounded-full bg-gradient-to-r from-axio-500 to-cyan-glow shimmer" />
            </span>
            <span className="shrink-0">
              The Brain is decomposing your goal into missions — this can take ~30s.
            </span>
          </div>
        )}

        {error && (
          <div className="mt-2 px-2 pb-1 text-[11.5px] text-rose-glow">{error}</div>
        )}
      </motion.div>

      {/* Board / empty state */}
      {empty ? (
        <EmptyState onFocus={() => inputRef.current?.focus()} />
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {grouped.map((col, ci) => {
            const a = accent(col.accent);
            return (
              <motion.div
                key={col.key}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: ci * 0.05, duration: 0.4 }}
                className="flex min-h-[220px] flex-col"
              >
                {/* Column header */}
                <div className="mb-3 flex items-center gap-2 px-0.5">
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ background: a.hex, boxShadow: `0 0 10px ${a.hex}` }}
                  />
                  <span className="text-[12.5px] font-semibold text-ink">{col.label}</span>
                  <span
                    className="ml-auto rounded-md px-1.5 py-0.5 text-[10.5px] font-semibold"
                    style={{ background: `rgba(${a.rgb},0.12)`, color: a.hex }}
                  >
                    {col.items.length}
                  </span>
                </div>

                {/* Column body */}
                <div
                  className="flex flex-1 flex-col gap-2.5 rounded-2xl border border-dashed p-2"
                  style={{ borderColor: "var(--glass-border)" }}
                >
                  {col.items.length === 0 ? (
                    <div className="flex flex-1 items-center justify-center px-2 py-8 text-center text-[11px] text-ink-faint">
                      Nothing {col.label.toLowerCase()}
                    </div>
                  ) : (
                    col.items.map((m, i) => (
                      <div key={m.id} className="relative">
                        <MissionCard mission={m} delay={i * 0.04} />
                        {/* Inline status changer */}
                        <div className="absolute right-2 top-2 z-10">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setOpenMenu(openMenu === m.id ? null : m.id);
                            }}
                            className="flex items-center gap-1 rounded-md bg-black/30 px-1.5 py-1 text-[10px] font-medium text-ink-soft backdrop-blur-sm transition hover:text-ink"
                            title="Move mission"
                          >
                            move
                            <ChevronDown size={11} />
                          </button>
                          {openMenu === m.id && (
                            <div
                              onClick={(e) => e.stopPropagation()}
                              className="glass-strong absolute right-0 top-7 z-20 w-32 overflow-hidden rounded-xl p-1 shadow-2xl"
                            >
                              {STATUS_FLOW.map((s) => {
                                const sa = accent(
                                  COLUMNS.find((c) => c.match.includes(s))?.accent ?? "axio",
                                );
                                const isCurrent = s === m.status;
                                return (
                                  <button
                                    key={s}
                                    onClick={() => setStatus(m, s)}
                                    className={cn(
                                      "flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-[12px] transition",
                                      isCurrent
                                        ? "text-ink"
                                        : "text-ink-soft hover:bg-white/[0.05] hover:text-ink",
                                    )}
                                  >
                                    <span
                                      className="h-1.5 w-1.5 rounded-full"
                                      style={{ background: sa.hex }}
                                    />
                                    {STATUS_LABEL[s]}
                                    {isCurrent && (
                                      <span className="ml-auto text-[9px] text-ink-faint">now</span>
                                    )}
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Loading skeleton (first paint only) */}
      {!loaded && (
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-40 rounded-2xl shimmer" />
          ))}
        </div>
      )}
    </div>
  );
}

// ── Compact stat pill for the header strip ─────────────────────
function Stat({
  icon,
  label,
  value,
  accentToken,
}: {
  icon: "missions" | "active" | "roi";
  label: string;
  value: string;
  accentToken: string;
}) {
  const a = accent(accentToken);
  const Icon = icon === "active" ? Activity : icon === "roi" ? Gauge : Target;
  return (
    <div className="glass-card flex items-center gap-3 px-3.5 py-2.5">
      <span
        className="grid h-8 w-8 place-items-center rounded-lg"
        style={{ background: `rgba(${a.rgb},0.12)`, color: a.hex }}
      >
        <Icon size={15} strokeWidth={2} />
      </span>
      <div className="leading-tight">
        <div className="text-[18px] font-semibold tracking-tight text-ink">{value}</div>
        <div className="label-mono !text-[8.5px]">{label}</div>
      </div>
    </div>
  );
}

// ── Beautiful empty state ──────────────────────────────────────
function EmptyState({ onFocus }: { onFocus: () => void }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="glass-card edge-light relative mt-6 overflow-hidden"
    >
      <div className="grid-backdrop pointer-events-none absolute inset-0 opacity-60" />
      <div className="relative flex flex-col items-center justify-center px-6 py-20 text-center">
        <span className="grid h-16 w-16 place-items-center rounded-2xl bg-gradient-to-br from-axio-500 to-axio-700 glow-purple animate-orb">
          <Compass size={28} className="text-white" />
        </span>
        <h2 className="mt-5 text-[19px] font-semibold tracking-tight text-ink">
          No missions on the board yet
        </h2>
        <p className="mt-2 max-w-md text-[13px] text-ink-soft">
          Give the Brain a goal and it will decompose it into prioritized
          missions, each routed to the specialist best equipped to execute it.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
          <button
            onClick={onFocus}
            className="flex items-center gap-2 rounded-xl bg-gradient-to-br from-axio-500 to-axio-700 px-4 py-2.5 text-[13px] font-semibold text-white transition hover:brightness-110 glow-purple"
          >
            <Sparkles size={15} />
            Set your first goal
          </button>
          <Link
            href="/agents?focus=research"
            className="flex items-center gap-2 rounded-xl border border-[var(--glass-border)] bg-white/[0.03] px-4 py-2.5 text-[13px] font-medium text-ink-soft transition hover:text-ink"
          >
            <Compass size={14} />
            Or task an agent directly
          </Link>
        </div>
      </div>
    </motion.div>
  );
}
