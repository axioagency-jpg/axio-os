"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  FolderGit2,
  GitBranch,
  Hammer,
  Globe,
  ArrowRight,
  FolderSearch,
  Layers,
  RefreshCw,
} from "lucide-react";
import { getJSON } from "@/lib/client";
import { relativeTime, accent, cn, ACCENTS } from "@/lib/utils";
import type { ProjectInfo } from "@/lib/types";

interface ProjectsResp {
  root: string;
  projects: ProjectInfo[];
}

const ACCENT_KEYS = Object.keys(ACCENTS);

/** Stable hash of a project type → an accent token. */
function typeAccent(type: string): string {
  let h = 0;
  for (let i = 0; i < type.length; i++) h = (h * 31 + type.charCodeAt(i)) >>> 0;
  return ACCENT_KEYS[h % ACCENT_KEYS.length];
}

function ProjectCard({ p, delay }: { p: ProjectInfo; delay: number }) {
  const a = accent(typeAccent(p.type));
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      className="glass-card edge-light group relative flex flex-col overflow-hidden p-5"
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            className="grid h-9 w-9 shrink-0 place-items-center rounded-xl"
            style={{ background: `rgba(${a.rgb},0.12)`, color: a.hex }}
          >
            <FolderGit2 size={16} strokeWidth={2} />
          </span>
          <div className="min-w-0">
            <div className="truncate text-[15px] font-semibold tracking-tight text-ink">
              {p.name}
            </div>
            {p.hasGit && p.gitBranch && (
              <div className="mt-0.5 flex items-center gap-1 text-[11px] text-ink-faint">
                <GitBranch size={11} />
                <span className="truncate font-mono">{p.gitBranch}</span>
              </div>
            )}
          </div>
        </div>
        <span
          className="shrink-0 rounded-md px-2 py-0.5 text-[10.5px] font-medium"
          style={{ background: `rgba(${a.rgb},0.14)`, color: a.hex }}
        >
          {p.type}
        </span>
      </div>

      {/* Description */}
      {p.description && (
        <p className="mt-3 line-clamp-2 text-[12.5px] text-ink-soft">{p.description}</p>
      )}

      {/* Stack pills */}
      {p.stack.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {p.stack.slice(0, 6).map((s) => (
            <span
              key={s}
              className="rounded-md bg-white/[0.05] px-1.5 py-0.5 font-mono text-[10px] text-ink-soft"
            >
              {s}
            </span>
          ))}
        </div>
      )}

      {/* Meta row */}
      <div className="mt-3 flex items-center gap-2 text-[11px] text-ink-faint">
        <span>updated {relativeTime(p.lastModified)}</span>
        {typeof p.fileCount === "number" && (
          <>
            <span className="text-ink-faint/50">·</span>
            <span>{p.fileCount.toLocaleString()} files</span>
          </>
        )}
      </div>

      {/* Path */}
      <div className="mt-2 truncate font-mono text-[10.5px] text-ink-faint/80" title={p.path}>
        {p.path}
      </div>

      {/* Actions */}
      <div className="mt-4 flex items-center gap-2 pt-1">
        <Link
          href="/agents?focus=app-builder"
          className="group/btn flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-axio-500/40 bg-axio-500/10 px-3 py-2 text-[12.5px] font-medium text-axio-200 transition hover:border-axio-400/60 hover:bg-axio-500/20"
        >
          <Hammer size={13} />
          Build here
          <ArrowRight size={13} className="transition group-hover/btn:translate-x-0.5" />
        </Link>
        <Link
          href="/agents?focus=website"
          className="flex items-center justify-center gap-1.5 rounded-xl border border-[var(--glass-border)] bg-white/[0.03] px-3 py-2 text-[12.5px] font-medium text-ink-soft transition hover:border-cyan-glow/40 hover:text-cyan-glow"
        >
          <Globe size={13} />
          Website
        </Link>
      </div>

      <div
        className="pointer-events-none absolute -bottom-10 -right-8 h-24 w-24 rounded-full opacity-20 blur-3xl transition-opacity group-hover:opacity-40"
        style={{ background: a.hex }}
      />
    </motion.div>
  );
}

export default function ProjectsPage() {
  const [data, setData] = useState<ProjectsResp | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    getJSON<ProjectsResp>("/api/projects")
      .then((d) => {
        if (!alive) return;
        setData(d);
        setError(false);
      })
      .catch(() => {
        if (alive) setError(true);
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, []);

  const projects = data?.projects ?? [];

  const topTypes = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of projects) counts.set(p.type, (counts.get(p.type) ?? 0) + 1);
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3);
  }, [projects]);

  const gitCount = useMemo(() => projects.filter((p) => p.hasGit).length, [projects]);

  return (
    <div className="mx-auto max-w-[1400px] px-7 py-7">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="label-mono">The Workshop</div>
          <h1 className="mt-1 text-[28px] font-semibold tracking-tight gradient-text">
            Workspaces
          </h1>
          <p className="mt-1 max-w-2xl text-[13.5px] text-ink-soft">
            Every project folder AXIO can see. Point an agent at any one and it gets to work —
            inside the real codebase.
          </p>
        </div>
        {data?.root && (
          <div className="flex items-center gap-2 rounded-xl border border-[var(--glass-border)] bg-white/[0.03] px-3 py-2">
            <FolderSearch size={14} className="shrink-0 text-axio-300" />
            <div className="min-w-0">
              <div className="label-mono !text-[8.5px]">scanning root</div>
              <div className="truncate font-mono text-[11.5px] text-ink-soft" title={data.root}>
                {data.root}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Stat strip */}
      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="glass-card edge-light relative overflow-hidden p-4"
        >
          <div className="flex items-center justify-between">
            <span className="label-mono">Workspaces</span>
            <span
              className="grid h-7 w-7 place-items-center rounded-lg"
              style={{ background: `rgba(${accent("axio").rgb},0.12)`, color: accent("axio").hex }}
            >
              <Layers size={14} />
            </span>
          </div>
          <div className="mt-2 text-2xl font-semibold tracking-tight text-ink">
            {projects.length}
          </div>
          <div className="mt-0.5 text-[11.5px] text-ink-faint">folders discovered</div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05, duration: 0.4 }}
          className="glass-card edge-light relative overflow-hidden p-4"
        >
          <div className="flex items-center justify-between">
            <span className="label-mono">Git repos</span>
            <span
              className="grid h-7 w-7 place-items-center rounded-lg"
              style={{
                background: `rgba(${accent("emerald").rgb},0.12)`,
                color: accent("emerald").hex,
              }}
            >
              <GitBranch size={14} />
            </span>
          </div>
          <div className="mt-2 text-2xl font-semibold tracking-tight text-ink">{gitCount}</div>
          <div className="mt-0.5 text-[11.5px] text-ink-faint">version controlled</div>
        </motion.div>

        {topTypes.slice(0, 2).map(([type, count], i) => {
          const a = accent(typeAccent(type));
          return (
            <motion.div
              key={type}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 + i * 0.05, duration: 0.4 }}
              className="glass-card edge-light relative overflow-hidden p-4"
            >
              <div className="flex items-center justify-between">
                <span className="label-mono truncate">{type}</span>
                <span
                  className="grid h-7 w-7 place-items-center rounded-lg"
                  style={{ background: `rgba(${a.rgb},0.12)`, color: a.hex }}
                >
                  <FolderGit2 size={14} />
                </span>
              </div>
              <div className="mt-2 text-2xl font-semibold tracking-tight text-ink">{count}</div>
              <div className="mt-0.5 text-[11.5px] text-ink-faint">
                {count === 1 ? "workspace" : "workspaces"}
              </div>
              <div
                className="pointer-events-none absolute -bottom-8 -right-6 h-20 w-20 rounded-full opacity-25 blur-2xl"
                style={{ background: a.hex }}
              />
            </motion.div>
          );
        })}
      </div>

      {/* Grid / states */}
      <div className="mt-7">
        {loading ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="glass-card h-[230px] p-5">
                <div className="shimmer h-9 w-9 rounded-xl" />
                <div className="shimmer mt-4 h-4 w-2/3 rounded" />
                <div className="shimmer mt-3 h-3 w-full rounded" />
                <div className="shimmer mt-2 h-3 w-4/5 rounded" />
              </div>
            ))}
          </div>
        ) : projects.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="glass-card edge-light relative flex min-h-[360px] flex-col items-center justify-center overflow-hidden p-10 text-center"
          >
            <div className="grid-backdrop pointer-events-none absolute inset-0 opacity-60" />
            <span className="relative grid h-16 w-16 place-items-center rounded-2xl bg-gradient-to-br from-axio-500/20 to-axio-700/10 text-axio-300 glow-purple">
              <FolderSearch size={28} />
            </span>
            <h3 className="relative mt-5 text-[17px] font-semibold tracking-tight text-ink">
              {error ? "Couldn’t reach the workspace scanner" : "No workspaces yet"}
            </h3>
            <p className="relative mt-1.5 max-w-md text-[13px] text-ink-soft">
              {error
                ? "The projects endpoint didn’t respond. Check that the AXIO host is running, then refresh."
                : "AXIO didn’t find any project folders under the scan root. Spin up a fresh build and the App Builder will create one for you."}
            </p>
            <div className="relative mt-6 flex flex-wrap items-center justify-center gap-2.5">
              <Link
                href="/agents?focus=app-builder"
                className="group/btn flex items-center gap-1.5 rounded-xl border border-axio-500/40 bg-axio-500/10 px-4 py-2.5 text-[13px] font-medium text-axio-200 transition hover:border-axio-400/60 hover:bg-axio-500/20"
              >
                <Hammer size={14} />
                Build something new
                <ArrowRight size={14} className="transition group-hover/btn:translate-x-0.5" />
              </Link>
              <button
                onClick={() => window.location.reload()}
                className={cn(
                  "flex items-center gap-1.5 rounded-xl border border-[var(--glass-border)]",
                  "bg-white/[0.03] px-4 py-2.5 text-[13px] font-medium text-ink-soft transition hover:text-ink",
                )}
              >
                <RefreshCw size={14} />
                Rescan
              </button>
            </div>
          </motion.div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {projects.map((p, i) => (
              <ProjectCard key={p.id} p={p} delay={i * 0.04} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
