"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import { SPECIALISTS, getAgent } from "@/lib/agents";
import { AgentCard } from "@/components/AgentCard";
import { AgentRunner } from "@/components/AgentRunner";
import { AgentIcon } from "@/components/AgentIcon";
import { accent } from "@/lib/utils";
import type { AgentDef, AgentId } from "@/lib/types";

function AgentsInner() {
  const router = useRouter();
  const params = useSearchParams();
  const [runner, setRunner] = useState<AgentDef | null>(null);
  const [task, setTask] = useState("");

  useEffect(() => {
    // Prefer the router params; fall back to the live URL so a hard page load
    // (e.g. opening a "Build page" link in a new tab) still opens the runner.
    const sp = params.get("focus")
      ? params
      : new URLSearchParams(typeof window !== "undefined" ? window.location.search : "");
    const focus = sp.get("focus") as AgentId | null;
    if (focus) {
      const a = getAgent(focus);
      if (a && a.id !== "brain") {
        // Voice/page-backed agents (e.g. Cold Calls) route to their own panel.
        if (a.href) {
          router.replace(a.href);
          return;
        }
        setTask(sp.get("task") || "");
        setRunner(a);
      }
    }
  }, [params, router]);

  function openAgent(a: AgentDef) {
    if (a.href) {
      router.push(a.href);
      return;
    }
    setTask("");
    setRunner(a);
  }

  return (
    <div className="mx-auto max-w-[1400px] px-7 py-7">
      <div className="label-mono">The Team</div>
      <h1 className="mt-1 text-[28px] font-semibold tracking-tight gradient-text">Agents</h1>
      <p className="mt-1 max-w-2xl text-[13.5px] text-ink-soft">
        Your elite specialists — each a Claude brain with its own tools, plus a voice agent that cold-calls leads. You command the Brain, but you can task any agent directly.
      </p>

      <div className="mt-7 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {SPECIALISTS.map((a, i) => (
          <AgentCard key={a.id} agent={a} status="idle" delay={i * 0.04} onClick={() => openAgent(a)} />
        ))}
      </div>

      {/* Capability matrix */}
      <div className="mt-10">
        <div className="label-mono mb-3">Capability Matrix</div>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {SPECIALISTS.map((a) => (
            <motion.div
              key={a.id}
              initial={{ opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="glass-card p-4"
            >
              <div className="flex items-center gap-2.5">
                <AgentIcon icon={a.icon} accentToken={a.accent} size={15} />
                <div className="text-[13.5px] font-semibold text-ink">{a.name}</div>
                <span className="label-mono ml-auto">{a.role}</span>
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {a.capabilities.map((c) => {
                  const col = c.live ? accent("emerald") : accent("amber");
                  return (
                    <span
                      key={c.label}
                      className="flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10.5px]"
                      style={{ background: `rgba(${col.rgb},0.1)`, color: col.hex }}
                    >
                      <span className="h-1 w-1 rounded-full" style={{ background: col.hex }} />
                      {c.label}
                      {!c.live && <span className="opacity-60"> · soon</span>}
                    </span>
                  );
                })}
              </div>
            </motion.div>
          ))}
        </div>
      </div>

      {runner && <AgentRunner agent={runner} onClose={() => setRunner(null)} initialPrompt={task} />}
    </div>
  );
}

export default function AgentsPage() {
  return (
    <Suspense fallback={<div className="px-7 py-7 text-ink-faint">Loading agents…</div>}>
      <AgentsInner />
    </Suspense>
  );
}
