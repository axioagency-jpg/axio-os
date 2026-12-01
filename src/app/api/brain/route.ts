import { runAgentStream } from "@/lib/claude-engine";
import { brainSystemPrompt } from "@/lib/brain";
import { BRAIN } from "@/lib/agents";
import { createSession, appendToSession, getSession, id } from "@/lib/store";
import { sseStream } from "@/lib/sse";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 600;

const MODEL = (process.env.AXIO_BRAIN_MODEL as "opus" | "sonnet" | "haiku") || "opus";

export async function POST(req: Request) {
  const { message, sessionId } = await req.json();
  if (!message || typeof message !== "string") {
    return new Response("missing message", { status: 400 });
  }

  // Resolve or open a session for this conversation.
  let sid: string = sessionId;
  if (!sid || !getSession(sid)) {
    sid = createSession(message).id;
  }
  appendToSession(sid, { id: id("msg_"), role: "user", content: message, ts: Date.now() });

  return sseStream(async (send) => {
    send({ type: "session", sessionId: sid });
    send({ type: "status", text: "Brain online" });

    let full = "";
    for await (const ev of runAgentStream({
      prompt: message,
      systemPrompt: brainSystemPrompt(),
      model: MODEL,
      allowedTools: BRAIN.allowedTools,
      timeoutMs: 540_000,
    })) {
      if (ev.type === "text") {
        full += ev.text;
        send({ type: "text", text: ev.text });
      } else if (ev.type === "result") {
        if (ev.text && !full) full = ev.text;
        send({ type: "result", text: ev.text, meta: ev.meta });
      } else if (ev.type === "tool") {
        send({ type: "tool", text: ev.text, meta: ev.meta });
      } else if (ev.type === "init") {
        send({ type: "init", text: ev.text });
      } else if (ev.type === "error") {
        send({ type: "error", text: ev.text });
      }
    }

    if (full.trim()) {
      appendToSession(sid, {
        id: id("msg_"),
        role: "brain",
        agentId: "brain",
        content: full.trim(),
        ts: Date.now(),
      });
    }
  });
}
