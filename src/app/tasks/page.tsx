"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Activity,
  ArrowUpRight,
  CheckCircle2,
  CircleAlert,
  ListTodo,
  Loader2,
  Inbox,
  DollarSign,
  Play,
  Target,
} from "lucide-react";
import { AGENT_MAP } from "@/lib/agents";
import { AgentIcon } from "@/components/AgentIcon";
import { getJSON } from "@/lib/client";
import { accent, relativeTime, clampText, cn } from "@/lib/utils";
import type { AgentRun, AgentStatus, Mission } from "@/lib/types";

interface StateResp {
  metrics: { revenueMrr: number; activeMissions: number; agentsWorking: number; leadsInPipeline: number };
  missions: Mission[];
  runs: AgentRun[];
  autonomousMode: boolean;
  projectsCount: number;
  agentsTotal: number;
}

const RUN_STATUS: Record<AgentStatus, { label: string; color: string }> = {
  idle: { label: "idle", color: "blue" },
  working: { label: "working", color: "emerald" },
  thinking: { label: "thinking", color: "amber" },
  blocked: { label: "blocked", color: "rose" },
  done: { label: "done", color: "emerald" },
  error: { label: "error", color: "rose" },
};

function StatusPill({ status }: { status: AgentStatus }) {
  const st = RUN_STATUS[status] ?? RUN_STATUS.idle;
  const c = accent(st.color);
  const live = status === "working" || status === "thinking";
  return (
    <span
      className="flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10.5px] font-medium"
      style={{ background: `rgba(${c.rgb},0.14)`, color: c.hex }}
    >
      <span
        className={cn("rounded-full", live ? "status-dot" : "h-1.5 w-1.5")}
        style={{ background: c.hex }}
      />
      {st.label}
    </span>
  );
}

function RunRow({ run, delay }: { run: AgentRun; delay: number }) {
  const agent = AGENT_MAP[run.agentId];
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      className="glass-card group relative flex items-start gap-3.5 p-4"
    >
      {agent ? (
        <AgentIcon icon={agent.icon} accentToken={agent.accent} size={16} />
      ) : (
        <AgentIcon icon="Cpu" accentToken="axio" size={16} />
      )}

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
          <span className="text-[13.5px] font-semibold tracking-tight text-ink">
            {agent?.name ?? run.agentId}
          </span>
          <StatusPill status={run.status} />
          <span className="label-mono ml-auto !text-[9px] whitespace-nowrap">
            {relativeTime(run.startedAt)}
          </span>
        </div>

        <p className="mt-1.5 line-clamp-2 text-[12.5px] text-ink-soft">
          {clampText(run.prompt, 180)}
        </p>

        <div className="mt-2.5 flex flex-wrap items-center gap-2">
          {agent && (
            <span className="rounded-md bg-white/[0.05] px-1.5 py-0.5 font-mono text-[9.5px] uppercase tracking-wider text-ink-faint">
              {agent.role}
            </span>
          )}
          {run.projectPath && (
            <span className="max-w-[180px] truncate rounded-md bg-white/[0.05] px-1.5 py-0.5 font-mono text-[9.5px] tracking-wider text-ink-faint">
              {run.projectPath.split("/").filter(Boolean).pop()}
            </span>
          )}
          {typeof run.costUsd === "number" && run.costUsd > 0 && (
            <span
              className="flex items-center gap-0.5 rounded-md px-1.5 py-0.5 font-mono text-[9.5px] tracking-wider"
              style={{ background: `rgba(${accent("emerald").rgb},0.1)`, color: accent("emerald").hex }}
            >
              <DollarSign size={9} strokeWidth={2.4} />
              {run.costUsd.toFixed(run.costUsd < 1 ? 3 : 2)}
            </span>
          )}
          <Link
            href={`/agents?focus=${run.agentId}`}
            className="ml-auto flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10.5px] font-medium text-axio-300 opacity-0 transition hover:text-axio-200 group-hover:opacity-100"
          >
            run again <ArrowUpRight size={11} />
          </Link>
        </div>
      </div>
    </motion.div>
  );
}

interface OpenTask {
  key: string;
  step: string;
  missionId: string;
  missionTitle: string;
  agents: Mission["agents"];
  index: number;
  total: number;
  priority: Mission["priority"];
}

function OpenTaskRow({ task, delay }: { task: OpenTask; delay: number }) {
  const lead = task.agents[0] ? AGENT_MAP[task.agents[0]] : undefined;
  const focusId = lead?.id ?? "research";
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      className="glass-card group relative flex items-start gap-3.5 p-4"
    >
      <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-white/[0.05] font-mono text-[10px] font-semibold text-axio-300">
        {task.index + 1}/{task.total}
      </span>

      <div className="min-w-0 flex-1">
        <p className="text-[13px] font-medium leading-snug text-ink">{task.step}</p>

        <div className="mt-2 flex flex-wrap items-center gap-2">
          <span
            className="rounded-md px-1.5 py-0.5 font-mono text-[9px] font-semibold"
            style={{ background: "rgba(255,255,255,0.06)", color: "#c4b5fd" }}
          >
            P{task.priority}
          </span>
          <Link
            href="/missions"
            className="flex max-w-[220px] items-center gap-1 truncate text-[11.5px] text-ink-soft transition hover:text-ink"
          >
            <Target size={11} className="shrink-0 text-ink-faint" />
            <span className="truncate">{task.missionTitle}</span>
          </Link>

          <div className="ml-auto flex items-center gap-2">
            <div className="flex -space-x-1.5">
              {task.agents.slice(0, 4).map((aid) => {
                const a = AGENT_MAP[aid];
                if (!a) return null;
                return (
                  <span key={aid} className="rounded-xl ring-2 ring-[#0c0c16]">
                    <AgentIcon icon={a.icon} accentToken={a.accent} size={10} />
                  </span>
                );
              })}
            </div>
            <Link
              href={`/agents?focus=${focusId}`}
              className="flex items-center gap-1 rounded-md bg-white/[0.04] px-2 py-1 text-[10.5px] font-medium text-axio-300 transition hover:bg-white/[0.07] hover:text-axio-200"
            >
              <Play size={10} strokeWidth={2.4} /> run
            </Link>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

function EmptyState({
  icon,
  title,
  body,
  ctaHref,
  ctaLabel,
}: {
  icon: React.ReactNode;
  title: string;
  body: string;
  ctaHref: string;
  ctaLabel: string;
}) {
  return (
    <div className="flex min-h-[220px] flex-col items-center justify-center gap-2.5 px-6 py-10 text-center">
      <span className="grid h-12 w-12 place-items-center rounded-2xl bg-white/[0.04] text-ink-faint">
        {icon}
      </span>
      <div className="text-[14px] font-semibold text-ink">{title}</div>
      <div className="max-w-[280px] text-[12px] text-ink-faint">{body}</div>
      <Link
        href={ctaHref}
        className="mt-1 flex items-center gap-1.5 rounded-lg border border-[var(--glass-border)] bg-white/[0.03] px-3.5 py-2 text-[12px] font-medium text-ink-soft transition hover:border-[var(--glass-border-bright)] hover:text-ink"
      >
        {ctaLabel} <ArrowUpRight size={13} />
      </Link>
    </div>
  );
}

export default function TasksPage() {
  const [state, setState] = useState<StateResp | null>(null);
  const [loaded, setLoaded] = useState(false);

  const load = useCallback(() => {
    getJSON<StateResp>("/api/state")
      .then((d) => {
        setState(d);
        setLoaded(true);
      })
      .catch(() => setLoaded(true));
  }, []);

  useEffect(() => {
    load();
    const t = setInterval(load, 8000);
    return () => clearInterval(t);
  }, [load]);

  const runs = [...(state?.runs ?? [])].sort((a, b) => b.startedAt - a.startedAt);
  const liveCount = runs.filter((r) => r.status === "working" || r.status === "thinking").length;
  const doneCount = runs.filter((r) => r.status === "done").length;
  const errorCount = runs.filter((r) => r.status === "error").length;

  const openMissions = (state?.missions ?? []).filter((m) => m.status !== "done");
  const openTasks: OpenTask[] = openMissions.flatMap((m) =>
    m.steps.map((step, index) => ({
      key: `${m.id}-${index}`,
      step,
      missionId: m.id,
      missionTitle: m.title,
      agents: m.agents,
      index,
      total: m.steps.length,
      priority: m.priority,
    })),
  );

  return (
    <div className="mx-auto max-w-[1400px] px-7 py-7">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="label-mono">Operations Log</div>
          <h1 className="mt-1 text-[28px] font-semibold tracking-tight gradient-text">
            Activity &amp; Tasks
          </h1>
          <p className="mt-1 max-w-2xl text-[13.5px] text-ink-soft">
            Every agent run and every open task, streamed in one place. Live, auto-refreshing every 8 seconds.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          {liveCount > 0 && (
            <span
              className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11.5px] font-medium"
              style={{ background: `rgba(${accent("emerald").rgb},0.1)`, color: accent("emerald").hex }}
            >
              <span className="status-dot" style={{ background: accent("emerald").hex }} />
              {liveCount} running
            </span>
          )}
          <Link
            href="/agents"
            className="flex items-center gap-2 rounded-xl border border-[var(--glass-border)] bg-white/[0.03] px-4 py-2.5 text-[13px] font-medium text-ink-soft transition hover:border-[var(--glass-border-bright)] hover:text-ink"
          >
            <Play size={14} /> Run an agent
          </Link>
        </div>
      </div>

      {/* Quick stats */}
      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { icon: <Loader2 size={14} strokeWidth={2} />, label: "Running", value: liveCount, token: "emerald" },
          { icon: <CheckCircle2 size={14} strokeWidth={2} />, label: "Completed", value: doneCount, token: "cyan" },
          { icon: <CircleAlert size={14} strokeWidth={2} />, label: "Errored", value: errorCount, token: "rose" },
          { icon: <ListTodo size={14} strokeWidth={2} />, label: "Open Tasks", value: openTasks.length, token: "axio" },
        ].map((s, i) => {
          const a = accent(s.token);
          return (
            <motion.div
              key={s.label}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05, duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
              className="glass-card edge-light relative overflow-hidden p-4"
            >
              <div className="flex items-center justify-between">
                <span className="label-mono">{s.label}</span>
                <span
                  className="grid h-7 w-7 place-items-center rounded-lg"
                  style={{ background: `rgba(${a.rgb},0.12)`, color: a.hex }}
                >
                  {s.icon}
                </span>
              </div>
              <div className="mt-2 text-2xl font-semibold tracking-tight text-ink">{s.value}</div>
              <div
                className="pointer-events-none absolute -bottom-8 -right-6 h-20 w-20 rounded-full opacity-30 blur-2xl"
                style={{ background: a.hex }}
              />
            </motion.div>
          );
        })}
      </div>

      {/* Two-column layout */}
      <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-[1.35fr_1fr]">
        {/* Live & recent runs */}
        <section>
          <div className="mb-3 flex items-center gap-2">
            <Activity size={15} className="text-axio-300" />
            <div className="label-mono">Live &amp; Recent Runs</div>
            <span className="ml-auto text-[11px] text-ink-faint">{runs.length} total</span>
          </div>

          <div className="space-y-2.5">
            {!loaded ? (
              <div className="space-y-2.5">
                {[0, 1, 2, 3].map((i) => (
                  <div key={i} className="glass-card h-[104px] p-4">
                    <div className="shimmer h-full w-full rounded-lg opacity-40" />
                  </div>
                ))}
              </div>
            ) : runs.length === 0 ? (
              <div className="glass-card edge-light relative overflow-hidden">
                <EmptyState
                  icon={<Activity size={22} />}
                  title="No agent runs yet"
                  body="When you task an agent, every step it takes streams here with status, timing and cost."
                  ctaHref="/agents"
                  ctaLabel="Task an agent"
                />
              </div>
            ) : (
              runs.map((run, i) => <RunRow key={run.id} run={run} delay={Math.min(i, 8) * 0.04} />)
            )}
          </div>
        </section>

        {/* Open tasks from missions */}
        <section>
          <div className="mb-3 flex items-center gap-2">
            <ListTodo size={15} className="text-axio-300" />
            <div className="label-mono">Open Tasks From Missions</div>
            <Link href="/missions" className="ml-auto flex items-center gap-0.5 text-[11px] text-axio-300 hover:text-axio-200">
              missions <ArrowUpRight size={12} />
            </Link>
          </div>

          <div className="space-y-2.5">
            {!loaded ? (
              <div className="space-y-2.5">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="glass-card h-[88px] p-4">
                    <div className="shimmer h-full w-full rounded-lg opacity-40" />
                  </div>
                ))}
              </div>
            ) : openTasks.length === 0 ? (
              <div className="glass-card edge-light relative overflow-hidden">
                <EmptyState
                  icon={<Inbox size={22} />}
                  title="No open tasks"
                  body="Give the Brain a goal and it will decompose it into missions — their steps land here as actionable tasks."
                  ctaHref="/"
                  ctaLabel="Brief the Brain"
                />
              </div>
            ) : (
              openTasks.map((task, i) => (
                <OpenTaskRow key={task.key} task={task} delay={Math.min(i, 8) * 0.04} />
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
