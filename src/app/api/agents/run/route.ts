import fs from "node:fs";
import path from "node:path";
import { runAgentStream } from "@/lib/claude-engine";
import { getAgent } from "@/lib/agents";
import { getProject } from "@/lib/projects";
import {
  addRun,
  updateRun,
  id,
  createSession,
  getSession,
  appendToSession,
} from "@/lib/store";
import { sseStream } from "@/lib/sse";
import type { AgentId, AgentRun, ChatMessage } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 3600;

const REQUIRE_APPROVAL = process.env.AXIO_REQUIRE_APPROVAL === "true";
const PROJECTS_ROOT = process.env.AXIO_PROJECTS_ROOT || process.cwd();

// Fold prior conversation turns into the prompt so the agent continues the chat.
function withContext(agentName: string, prior: ChatMessage[], prompt: string): string {
  const recent = prior.slice(-8);
  if (!recent.length) return prompt;
  const convo = recent
    .map((m) => `${m.role === "user" ? "Founder" : agentName}: ${m.content}`)
    .join("\n\n");
  return `This is an ongoing conversation with the founder. Use the prior context, then respond to the new request.\n\n--- Conversation so far ---\n${convo}\n\n--- New request ---\n${prompt}`;
}

export async function POST(req: Request) {
  const { agentId, prompt, projectPath, projectId, sessionId } = await req.json();
  const agent = getAgent(agentId as AgentId);
  if (!agent) return new Response("unknown agent", { status: 400 });
  if (!prompt) return new Response("missing prompt", { status: 400 });

  // Working directory for folder-aware agents.
  let cwd: string | undefined;
  if (agent.worksInProject) {
    if (projectPath) cwd = projectPath;
    else if (projectId) cwd = getProject(projectId)?.path;
    if (!cwd) {
      // No workspace picked → build in a dedicated demos folder so generated
      // sites never pollute the AXIO app's own directory.
      cwd = path.join(PROJECTS_ROOT, "axio-demos");
      try {
        fs.mkdirSync(cwd, { recursive: true });
      } catch {
        /* ignore */
      }
    }
  }

  // Resolve or open this agent's conversation session.
  let session = sessionId ? getSession(sessionId) : undefined;
  if (!session || session.agentId !== agent.id) {
    session = createSession(prompt, agent.id);
  }
  const sid = session.id;
  const prior = [...session.messages];
  appendToSession(sid, { id: id("msg_"), role: "user", content: prompt, ts: Date.now() });

  const runId = id("run_");
  const run: AgentRun = {
    id: runId,
    agentId: agent.id,
    projectPath: cwd,
    prompt,
    status: "working",
    output: "",
    events: [],
    startedAt: Date.now(),
  };
  addRun(run);

  return sseStream(async (send) => {
    send({ type: "session", sessionId: sid });
    send({ type: "status", text: `${agent.name} engaged`, agentId: agent.id });
    let full = "";
    let cost: number | undefined;

    try {
      for await (const ev of runAgentStream({
        prompt: withContext(agent.name, prior, prompt),
        systemPrompt: agent.systemPrompt,
        model: agent.model,
        cwd,
        addDirs: cwd ? [cwd] : undefined,
        allowedTools: agent.allowedTools,
        autonomous: agent.worksInProject && !REQUIRE_APPROVAL,
        // Builder agents (real sites/apps) get much longer; everyone else 9 min.
        timeoutMs: agent.worksInProject ? 1_800_000 : 540_000,
      })) {
        if (ev.type === "text") {
          full += ev.text;
          send({ type: "text", text: ev.text, agentId: agent.id });
        } else if (ev.type === "tool") {
          send({ type: "tool", text: ev.text, agentId: agent.id, meta: ev.meta });
        } else if (ev.type === "result") {
          if (ev.text && !full) full = ev.text;
          cost = ev.meta?.costUsd as number | undefined;
          send({ type: "result", text: ev.text, agentId: agent.id, meta: ev.meta });
        } else if (ev.type === "init") {
          send({ type: "init", text: ev.text, agentId: agent.id });
        } else if (ev.type === "thinking") {
          send({ type: "thinking", text: ev.text, agentId: agent.id });
        } else if (ev.type === "error") {
          send({ type: "error", text: ev.text, agentId: agent.id });
        }
      }

      updateRun(runId, { status: "done", output: full.trim(), endedAt: Date.now(), costUsd: cost });
      if (full.trim()) {
        appendToSession(sid, {
          id: id("msg_"),
          role: "agent",
          agentId: agent.id,
          content: full.trim(),
          ts: Date.now(),
        });
      }
    } catch (e) {
      updateRun(runId, { status: "error", endedAt: Date.now() });
      send({ type: "error", text: (e as Error).message, agentId: agent.id });
    }
  });
}
