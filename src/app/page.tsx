"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Power, Sparkles, ArrowUpRight, Plus } from "lucide-react";
import { SPECIALISTS } from "@/lib/agents";
import { BrainConsole } from "@/components/BrainConsole";
import { AgentCard } from "@/components/AgentCard";
import { AgentRunner } from "@/components/AgentRunner";
import { MetricCard } from "@/components/MetricCard";
import { MissionCard } from "@/components/MissionCard";
import { AutonomousPanel } from "@/components/AutonomousPanel";
import { getJSON, postJSON } from "@/lib/client";
import { cn } from "@/lib/utils";
import type { AgentDef, Mission } from "@/lib/types";

interface StateResp {
  metrics: { revenueMrr: number; activeMissions: number; agentsWorking: number; leadsInPipeline: number };
  missions: Mission[];
  autonomousMode: boolean;
  projectsCount: number;
  agentsTotal: number;
  revenueLive?: boolean;
}

export default function CommandCenter() {
  const router = useRouter();
  const [state, setState] = useState<StateResp | null>(null);
  const [runner, setRunner] = useState<AgentDef | null>(null);
  const [autonomous, setAutonomous] = useState(false);

  const load = useCallback(() => {
    getJSON<StateResp>("/api/state")
      .then((d) => {
        setState(d);
        setAutonomous(d.autonomousMode);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    load();
    const t = setInterval(load, 8000);
    return () => clearInterval(t);
  }, [load]);

  async function toggleAuto() {
    const next = !autonomous;
    setAutonomous(next);
    await postJSON("/api/autonomous", { on: next }).catch(() => {});
  }

  const missions = state?.missions ?? [];
  const activeMissions = missions.filter((m) => m.status !== "done").slice(0, 5);

  return (
    <div className="mx-auto max-w-[1400px] px-7 py-7">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="label-mono">Mission Control</div>
          <h1 className="mt-1 text-[28px] font-semibold tracking-tight gradient-text">
            Command Center
          </h1>
          <p className="mt-1 text-[13.5px] text-ink-soft">
            Command your entire company through one intelligent Brain.
          </p>
        </div>
        <button
          onClick={toggleAuto}
          className={cn(
            "flex items-center gap-2.5 rounded-xl border px-4 py-2.5 text-[13px] font-medium transition",
            autonomous
              ? "border-emerald-glow/40 bg-emerald-glow/10 text-emerald-glow"
              : "border-[var(--glass-border)] bg-white/[0.03] text-ink-soft hover:text-ink",
          )}
        >
          <Power size={15} className={autonomous ? "text-emerald-glow" : ""} />
          <div className="text-left leading-tight">
            <div className="font-semibold">Autonomous Mode</div>
            <div className="label-mono !text-[8.5px]">{autonomous ? "brain operating independently" : "manual command"}</div>
          </div>
          <span className={cn("ml-1 h-5 w-9 rounded-full p-0.5 transition", autonomous ? "bg-emerald-glow/40" : "bg-white/10")}>
            <span className={cn("block h-4 w-4 rounded-full bg-white transition-transform", autonomous && "translate-x-4")} />
          </span>
        </button>
      </div>

      {/* Agent rail */}
      <div className="mt-6">
        <div className="label-mono mb-2.5">Chat with an agent</div>
        <div className="no-scrollbar -mx-1 flex gap-3 overflow-x-auto px-1 pb-1">
          {SPECIALISTS.map((a, i) => (
            <div key={a.id} className="w-[208px] shrink-0">
              <AgentCard agent={a} status="idle" delay={i * 0.03} onClick={() => (a.href ? router.push(a.href) : setRunner(a))} />
            </div>
          ))}
        </div>
      </div>

      {/* Main grid */}
      <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-[1.55fr_1fr]">
        {/* Brain console */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="glass-card edge-light relative flex h-[600px] flex-col overflow-hidden"
        >
          <div className="flex items-center gap-2.5 border-b border-[var(--glass-border)] px-5 py-3.5">
            <span className="grid h-8 w-8 place-items-center rounded-xl bg-gradient-to-br from-axio-500 to-axio-700 glow-purple">
              <Sparkles size={15} className="text-white" />
            </span>
            <div>
              <div className="text-[14px] font-semibold text-ink">AXIO Brain</div>
              <div className="label-mono">#command · the CEO</div>
            </div>
            <span className="ml-auto flex items-center gap-1.5 rounded-full bg-emerald-glow/10 px-2.5 py-1 text-[10.5px] font-medium text-emerald-glow">
              <span className="status-dot bg-emerald-glow" /> online
            </span>
          </div>
          <BrainConsole onMissions={load} />
        </motion.div>

        {/* Right column */}
        <div className="flex flex-col gap-5">
          <div className="grid grid-cols-2 gap-3">
            <MetricCard icon="revenue" label="Revenue MRR" value={`$${(state?.metrics.revenueMrr ?? 0).toLocaleString()}`} sub={state?.revenueLive ? "live · Stripe" : "connect Stripe"} accentToken="emerald" delay={0.05} />
            <MetricCard icon="missions" label="Active Missions" value={String(state?.metrics.activeMissions ?? 0)} sub={`${missions.length} total`} accentToken="axio" delay={0.1} />
            <MetricCard icon="agents" label="Agents Live" value={`${state?.agentsTotal ?? 11}`} sub={`${state?.metrics.agentsWorking ?? 0} working now`} accentToken="cyan" delay={0.15} />
            <MetricCard icon="projects" label="Workspaces" value={String(state?.projectsCount ?? 0)} sub="folders discovered" accentToken="blue" delay={0.2} />
          </div>

          {/* Active missions */}
          <div className="glass-card edge-light flex min-h-0 flex-1 flex-col overflow-hidden p-4">
            <div className="flex items-center justify-between">
              <div className="label-mono">Active Missions</div>
              <a href="/missions" className="flex items-center gap-0.5 text-[11px] text-axio-300 hover:text-axio-200">
                all <ArrowUpRight size={12} />
              </a>
            </div>
            <div className="no-scrollbar mt-3 flex-1 space-y-2.5 overflow-y-auto">
              {activeMissions.length === 0 ? (
                <div className="flex h-full min-h-[160px] flex-col items-center justify-center gap-2 text-center">
                  <span className="grid h-10 w-10 place-items-center rounded-xl bg-white/5 text-ink-faint"><Plus size={18} /></span>
                  <div className="text-[13px] text-ink-soft">No missions yet</div>
                  <div className="max-w-[200px] text-[11.5px] text-ink-faint">
                    Give the Brain a goal — hit the ◎ target to decompose it into missions.
                  </div>
                </div>
              ) : (
                activeMissions.map((m, i) => <MissionCard key={m.id} mission={m} delay={i * 0.05} />)
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Autonomous control + live feed */}
      <div className="mt-5">
        <AutonomousPanel onChange={load} />
      </div>

      {runner && <AgentRunner agent={runner} onClose={() => setRunner(null)} />}
    </div>
  );
}
