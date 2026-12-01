"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { X, Play, Square, FolderGit2, Terminal, PenSquare, Zap, Mail } from "lucide-react";
import { AgentIcon } from "./AgentIcon";
import { EmailComposer } from "./EmailComposer";
import { streamPost, getJSON, postJSON, parseEmails, stripEmailMarkers, type StreamMsg, type DraftEmail } from "@/lib/client";
import { accent, cn } from "@/lib/utils";
import type { AgentDef, ProjectInfo } from "@/lib/types";

interface Turn {
  id: string;
  role: "user" | "agent";
  content: string;
  activity?: string[];
  streaming?: boolean;
}

let _tid = 0;
const nid = () => `t${++_tid}`;

export function AgentRunner({
  agent,
  onClose,
  initialPrompt,
}: {
  agent: AgentDef;
  onClose: () => void;
  initialPrompt?: string;
}) {
  const [prompt, setPrompt] = useState(initialPrompt ?? "");
  const [projects, setProjects] = useState<ProjectInfo[]>([]);
  const [projectPath, setProjectPath] = useState<string>("");
  const [running, setRunning] = useState(false);
  const [messages, setMessages] = useState<Turn[]>([]);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [composerDraft, setComposerDraft] = useState<DraftEmail | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const a = accent(agent.accent);

  // After Lead Gen produces leads, offer a one-click handoff to the Website Builder.
  const showHandoff =
    agent.id === "lead-gen" && messages.some((m) => m.role === "agent" && m.content.trim().length > 0);

  function handoff() {
    const leads = [...messages].reverse().find((m) => m.role === "agent")?.content || "";
    const task =
      `Build a polished, animated demo landing site for each of these no-website leads (one new folder per lead), then write a humanized cold outreach email for each. Use the ui-ux-pro-max, motion-framer and impeccable skills, and build the sites with real files via Claude Code.\n\nLeads from Lead Gen:\n` +
      leads.slice(0, 1200);
    onClose();
    router.push(`/agents?focus=website&task=${encodeURIComponent(task)}`);
  }

  // Load projects (folder-aware agents) + this agent's saved conversation.
  useEffect(() => {
    if (agent.worksInProject) {
      getJSON<{ projects: ProjectInfo[] }>("/api/projects")
        .then((d) => setProjects(d.projects))
        .catch(() => {});
    }
    getJSON<{ session: { id: string; messages: { role: string; content: string }[] } | null }>(
      `/api/sessions?agentId=${agent.id}&latest=true`,
    )
      .then((d) => {
        if (d.session) {
          setSessionId(d.session.id);
          setMessages(
            d.session.messages.map((m) => ({
              id: nid(),
              role: m.role === "user" ? "user" : "agent",
              content: m.content,
            })),
          );
        }
      })
      .catch(() => {});
  }, [agent.id, agent.worksInProject]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  async function run() {
    const q = prompt.trim();
    if (!q || running) return;
    setPrompt("");
    const userTurn: Turn = { id: nid(), role: "user", content: q };
    const agentTurn: Turn = { id: nid(), role: "agent", content: "", streaming: true, activity: [] };
    setMessages((m) => [...m, userTurn, agentTurn]);
    setRunning(true);

    const ac = new AbortController();
    abortRef.current = ac;
    try {
      await streamPost(
        "/api/agents/run",
        { agentId: agent.id, prompt: q, projectPath: projectPath || undefined, sessionId },
        (msg: StreamMsg) => {
          if (msg.type === "session" && typeof msg.sessionId === "string") {
            setSessionId(msg.sessionId);
            return;
          }
          setMessages((cur) =>
            cur.map((m) => {
              if (m.id !== agentTurn.id) return m;
              if (msg.type === "text") return { ...m, content: m.content + (msg.text || "") };
              if (msg.type === "tool")
                return { ...m, activity: [...(m.activity || []), msg.text || ""].slice(-12) };
              if (msg.type === "error")
                return { ...m, content: m.content + `\n\n${msg.text}`, streaming: false };
              if (msg.type === "end") return { ...m, streaming: false };
              return m;
            }),
          );
        },
        ac.signal,
      );
    } catch (e) {
      setMessages((cur) =>
        cur.map((m) =>
          m.id === agentTurn.id
            ? { ...m, content: m.content || `Run failed. ${(e as Error).message}`, streaming: false }
            : m,
        ),
      );
    } finally {
      setMessages((cur) => cur.map((m) => (m.id === agentTurn.id ? { ...m, streaming: false } : m)));
      setRunning(false);
      abortRef.current = null;
    }
  }

  function stop() {
    abortRef.current?.abort();
    setRunning(false);
  }

  async function newSession() {
    abortRef.current?.abort();
    setRunning(false);
    setMessages([]);
    setPrompt("");
    // Open a fresh empty session so this stays cleared across close / reopen.
    try {
      const d = await postJSON<{ session: { id: string } }>("/api/sessions", { agentId: agent.id });
      setSessionId(d.session.id);
    } catch {
      setSessionId(null);
    }
  }

  const empty = messages.length === 0;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-sm"
        onClick={onClose}
      >
        <motion.div
          initial={{ x: 60, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          exit={{ x: 60, opacity: 0 }}
          transition={{ type: "spring", stiffness: 260, damping: 30 }}
          onClick={(e) => e.stopPropagation()}
          className="glass-strong flex h-full w-full max-w-xl flex-col border-l border-[var(--glass-border)]"
        >
          {/* header */}
          <div className="flex items-center justify-between border-b border-[var(--glass-border)] p-4">
            <div className="flex items-center gap-3">
              <AgentIcon icon={agent.icon} accentToken={agent.accent} size={18} />
              <div>
                <div className="text-[15px] font-semibold text-ink">{agent.name}</div>
                <div className="label-mono">{agent.role} · claude {agent.model}</div>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                onClick={newSession}
                title="Start a new conversation"
                className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[12px] text-ink-faint transition-colors hover:bg-white/5 hover:text-ink"
              >
                <PenSquare size={14} />
                <span className="hidden sm:inline">New session</span>
              </button>
              <button onClick={onClose} className="grid h-8 w-8 place-items-center rounded-lg text-ink-faint hover:bg-white/5 hover:text-ink" aria-label="Close">
                <X size={16} />
              </button>
            </div>
          </div>

          {/* workspace selector */}
          {agent.worksInProject && (
            <div className="border-b border-[var(--glass-border)] px-4 py-2.5">
              <label className="label-mono mb-1.5 flex items-center gap-1.5">
                <FolderGit2 size={11} /> Workspace
              </label>
              <select
                value={projectPath}
                onChange={(e) => setProjectPath(e.target.value)}
                className="axio-input"
              >
                <option value="" className="bg-surface">— no folder (scratch) —</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.path} className="bg-surface">
                    {p.name} · {p.type}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* transcript */}
          <div ref={scrollRef} className="no-scrollbar min-h-0 flex-1 overflow-y-auto p-4">
            {empty ? (
              <div className="flex h-full flex-col items-center justify-center gap-2 text-center text-ink-faint">
                <Terminal size={22} />
                <div className="text-[13px] text-ink-soft">Task {agent.name} to begin</div>
                <div className="max-w-[280px] text-[11.5px]">{agent.tagline}</div>
              </div>
            ) : (
              <div className="flex flex-col gap-3.5">
                <AnimatePresence initial={false}>
                  {messages.map((m) => (
                    <motion.div
                      key={m.id}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
                      className={cn("flex", m.role === "user" ? "justify-end" : "justify-start")}
                    >
                      <div
                        className={cn(
                          "max-w-[88%] rounded-2xl px-3.5 py-2.5 text-[13px] leading-relaxed",
                          m.role === "user"
                            ? "bg-axio-600/25 text-ink ring-1 ring-axio-500/30"
                            : "border border-[var(--glass-border)] bg-white/[0.03] text-ink-soft",
                        )}
                      >
                        {m.role === "agent" && (
                          <div className="label-mono mb-1 flex items-center gap-1.5" style={{ color: a.hex }}>
                            <AgentIcon icon={agent.icon} accentToken={agent.accent} size={10} /> {agent.name}
                          </div>
                        )}
                        {m.activity && m.activity.length > 0 && (
                          <div className="mb-2 space-y-0.5 rounded-lg bg-black/25 p-2 font-mono text-[10.5px] text-ink-faint">
                            {m.activity.map((act, i) => (
                              <div key={i} className="truncate" style={{ color: act.startsWith("$") ? a.hex : undefined }}>
                                {act}
                              </div>
                            ))}
                          </div>
                        )}
                        <div className="whitespace-pre-wrap">
                          {m.role === "agent" ? stripEmailMarkers(m.content) : m.content}
                        </div>
                        {m.role === "agent" &&
                          !m.streaming &&
                          parseEmails(m.content).map((em, ei) => (
                            <button
                              key={ei}
                              onClick={() => setComposerDraft(em)}
                              className="mt-2.5 flex items-center gap-1.5 rounded-lg border border-rose-glow/40 bg-rose-glow/10 px-3 py-1.5 text-[12px] font-medium text-rose-glow transition hover:bg-rose-glow/20"
                            >
                              <Mail size={13} /> Send this email{em.subject ? `: ${em.subject.slice(0, 32)}` : ""}
                            </button>
                          ))}
                        {m.streaming && (
                          <span className="ml-0.5 inline-block h-3.5 w-1.5 translate-y-0.5 animate-pulse rounded-sm" style={{ background: a.hex }} />
                        )}
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            )}
          </div>

          {/* Lead Gen → Website Builder handoff */}
          {showHandoff && !running && (
            <div className="border-t border-[var(--glass-border)] px-4 py-2.5" style={{ background: "rgba(34,211,238,0.05)" }}>
              <button
                onClick={handoff}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-cyan-glow/40 bg-cyan-glow/10 px-4 py-2 text-[13px] font-semibold text-cyan-glow transition hover:bg-cyan-glow/20"
              >
                <Zap size={15} /> Power up Website Builder
              </button>
            </div>
          )}

          {/* composer */}
          <div className="border-t border-[var(--glass-border)] p-4">
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) run();
              }}
              rows={3}
              aria-label={`Task for ${agent.name}`}
              placeholder={`Task for ${agent.name}…  (⌘+Enter to run)`}
              className="axio-input resize-none"
            />
            <div className="mt-2 flex items-center justify-between">
              <span className="label-mono !text-[9px]">{sessionId ? "conversation saved" : "new conversation"}</span>
              {running ? (
                <button onClick={stop} className="flex items-center gap-1.5 rounded-xl bg-white/10 px-4 py-2 text-[13px] font-medium text-ink transition-colors hover:bg-white/15">
                  <Square size={13} /> Stop
                </button>
              ) : (
                <button
                  onClick={run}
                  disabled={!prompt.trim()}
                  className="flex items-center gap-1.5 rounded-xl px-5 py-2 text-[13px] font-semibold text-white transition hover:brightness-110 disabled:opacity-40"
                  style={{ background: `linear-gradient(135deg, ${a.hex}, #5b21b6)`, boxShadow: `0 0 24px -6px ${a.hex}` }}
                >
                  <Play size={14} /> Run agent
                </button>
              )}
            </div>
          </div>

          {composerDraft && <EmailComposer draft={composerDraft} onClose={() => setComposerDraft(null)} />}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
