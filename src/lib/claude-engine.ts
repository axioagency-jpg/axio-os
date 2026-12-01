// ═══════════════════════════════════════════════════════════════
// AXIO OS — Claude Engine
// Runs every agent by shelling out to the Claude Code CLI in
// headless mode. Uses the user's Claude *subscription* auth — no
// API key, no per-token billing. Each agent can target any project
// folder via `cwd` + `--add-dir`.
// ═══════════════════════════════════════════════════════════════

import { spawn } from "node:child_process";
import os from "node:os";
import path from "node:path";
import type { ModelAlias } from "./types";

const CLAUDE_BIN = process.env.AXIO_CLAUDE_BIN || "claude";
const REQUIRE_APPROVAL = process.env.AXIO_REQUIRE_APPROVAL === "true";

export type PermissionMode =
  | "default"
  | "acceptEdits"
  | "plan"
  | "bypassPermissions";

export interface RunStreamOptions {
  prompt: string;
  model?: ModelAlias;
  /** Appended to Claude Code's default system prompt — the agent persona. */
  systemPrompt?: string;
  /** Working directory — point this at a project folder. */
  cwd?: string;
  addDirs?: string[];
  allowedTools?: string[];
  disallowedTools?: string[];
  permissionMode?: PermissionMode;
  /** When true, file-writing agents may run fully autonomously. */
  autonomous?: boolean;
  signal?: AbortSignal;
  /** Max wall-clock ms before we kill the run. */
  timeoutMs?: number;
}

export interface StreamEvent {
  type: "init" | "text" | "thinking" | "tool" | "tool_result" | "result" | "error";
  text: string;
  ts: number;
  meta?: Record<string, unknown>;
}

function augmentedEnv(): NodeJS.ProcessEnv {
  const localBin = path.join(os.homedir(), ".local", "bin");
  const PATH = `${localBin}:${process.env.PATH || ""}`;
  return { ...process.env, PATH };
}

function buildArgs(o: RunStreamOptions, streaming: boolean): string[] {
  const args: string[] = ["-p"];

  if (streaming) {
    args.push("--output-format", "stream-json", "--include-partial-messages", "--verbose");
  } else {
    args.push("--output-format", "json");
  }

  if (o.model) args.push("--model", o.model);
  if (o.systemPrompt) args.push("--append-system-prompt", o.systemPrompt);

  for (const d of o.addDirs || []) args.push("--add-dir", d);

  // Permissions: on the user's own machine, autonomous file-writing agents
  // skip prompts so headless runs never hang. Otherwise restrict to an
  // explicit allow-list so read/search tools are pre-approved.
  if (o.autonomous && !REQUIRE_APPROVAL) {
    args.push("--dangerously-skip-permissions");
  } else {
    if (o.permissionMode) args.push("--permission-mode", o.permissionMode);
    if (o.allowedTools?.length) args.push("--allowedTools", o.allowedTools.join(","));
    if (o.disallowedTools?.length)
      args.push("--disallowedTools", o.disallowedTools.join(","));
  }

  args.push("--no-session-persistence");
  args.push(o.prompt);
  return args;
}

/**
 * Stream an agent run. Yields StreamEvents as the agent thinks, uses tools,
 * and produces text. Resolves when the CLI process exits.
 */
export async function* runAgentStream(
  o: RunStreamOptions,
): AsyncGenerator<StreamEvent, void, unknown> {
  const args = buildArgs(o, true);
  const child = spawn(CLAUDE_BIN, args, {
    cwd: o.cwd || process.cwd(),
    env: augmentedEnv(),
    stdio: ["ignore", "pipe", "pipe"],
  });

  const timeout = o.timeoutMs
    ? setTimeout(() => child.kill("SIGTERM"), o.timeoutMs)
    : null;
  if (o.signal) {
    o.signal.addEventListener("abort", () => child.kill("SIGTERM"), { once: true });
  }

  // Async queue bridging the 'data' callbacks to the generator.
  const queue: StreamEvent[] = [];
  let done = false;
  let err: Error | null = null;
  let notify: (() => void) | null = null;
  const push = (e: StreamEvent) => {
    queue.push(e);
    notify?.();
  };

  let buf = "";
  child.stdout.on("data", (chunk: Buffer) => {
    buf += chunk.toString();
    let nl: number;
    while ((nl = buf.indexOf("\n")) !== -1) {
      const line = buf.slice(0, nl).trim();
      buf = buf.slice(nl + 1);
      if (!line) continue;
      for (const ev of parseLine(line)) push(ev);
    }
  });

  let stderr = "";
  child.stderr.on("data", (c: Buffer) => {
    stderr += c.toString();
  });

  child.on("error", (e) => {
    err = e;
    done = true;
    notify?.();
  });
  child.on("close", (code) => {
    if (code && code !== 0 && !err) {
      err = new Error(
        `claude exited with code ${code}${stderr ? `: ${stderr.slice(0, 500)}` : ""}`,
      );
    }
    done = true;
    notify?.();
  });

  try {
    while (true) {
      if (queue.length) {
        yield queue.shift()!;
        continue;
      }
      if (done) break;
      await new Promise<void>((res) => (notify = res));
      notify = null;
    }
    // drain
    while (queue.length) yield queue.shift()!;
    // `err` is mutated inside child-process callbacks, which TS control-flow
    // analysis can't see — read it through a widened local before checking.
    const finalErr = err as Error | null;
    if (finalErr) {
      yield { type: "error", text: finalErr.message, ts: Date.now() };
    }
  } finally {
    if (timeout) clearTimeout(timeout);
    if (!child.killed) child.kill("SIGTERM");
  }
}

function parseLine(line: string): StreamEvent[] {
  const ts = Date.now();
  let obj: any;
  try {
    obj = JSON.parse(line);
  } catch {
    return [];
  }
  const out: StreamEvent[] = [];

  switch (obj.type) {
    case "system":
      if (obj.subtype === "init") {
        out.push({
          type: "init",
          text: `Session online · model ${obj.model || "claude"}`,
          ts,
          meta: { sessionId: obj.session_id, tools: obj.tools },
        });
      }
      break;

    case "stream_event": {
      const ev = obj.event;
      if (ev?.type === "content_block_delta") {
        if (ev.delta?.type === "text_delta" && ev.delta.text) {
          out.push({ type: "text", text: ev.delta.text, ts });
        } else if (ev.delta?.type === "thinking_delta" && ev.delta.thinking) {
          out.push({ type: "thinking", text: ev.delta.thinking, ts });
        }
      }
      break;
    }

    case "assistant": {
      const content = obj.message?.content || [];
      for (const block of content) {
        if (block.type === "tool_use") {
          const desc = summarizeTool(block.name, block.input);
          out.push({
            type: "tool",
            text: desc,
            ts,
            meta: { tool: block.name, input: block.input },
          });
        }
        // text blocks already streamed via stream_event deltas; skip to avoid dupes
      }
      break;
    }

    case "user": {
      // tool results coming back
      const content = obj.message?.content || [];
      for (const block of content) {
        if (block.type === "tool_result") {
          out.push({ type: "tool_result", text: "", ts });
        }
      }
      break;
    }

    case "result": {
      out.push({
        type: "result",
        text: typeof obj.result === "string" ? obj.result : "",
        ts,
        meta: {
          costUsd: obj.total_cost_usd,
          durationMs: obj.duration_ms,
          isError: obj.is_error,
        },
      });
      break;
    }
  }
  return out;
}

function summarizeTool(name: string, input: any): string {
  switch (name) {
    case "Bash":
      return `$ ${String(input?.command || "").slice(0, 120)}`;
    case "Edit":
    case "Write":
      return `✎ ${path.basename(String(input?.file_path || "file"))}`;
    case "Read":
      return `↳ read ${path.basename(String(input?.file_path || "file"))}`;
    case "Grep":
      return `⌕ "${String(input?.pattern || "").slice(0, 40)}"`;
    case "Glob":
      return `⌕ ${String(input?.pattern || "")}`;
    case "WebSearch":
      return `web · "${String(input?.query || "").slice(0, 50)}"`;
    case "WebFetch":
      return `fetch ${String(input?.url || "").slice(0, 50)}`;
    case "Task":
      return `delegate → subagent`;
    default:
      return `${name}`;
  }
}

/**
 * Run an agent and collect the full text result (non-streaming convenience).
 */
export async function runAgentText(o: RunStreamOptions): Promise<{
  text: string;
  costUsd?: number;
}> {
  let text = "";
  let costUsd: number | undefined;
  for await (const ev of runAgentStream(o)) {
    if (ev.type === "text") text += ev.text;
    if (ev.type === "result") {
      if (ev.text) text = ev.text;
      costUsd = ev.meta?.costUsd as number | undefined;
    }
    if (ev.type === "error") throw new Error(ev.text);
  }
  return { text: text.trim(), costUsd };
}

/**
 * Structured output: returns a JSON object validated against `schema`.
 * Used by the Brain to turn goals into missions, score leads, etc.
 */
export async function runAgentJson<T = unknown>(
  o: RunStreamOptions & { schema: object },
): Promise<T> {
  const args = buildArgs(o, false);
  // inject schema flag right after output-format
  args.splice(args.indexOf("json") + 1, 0, "--json-schema", JSON.stringify(o.schema));

  return await new Promise<T>((resolve, reject) => {
    const child = spawn(CLAUDE_BIN, args, {
      cwd: o.cwd || process.cwd(),
      env: augmentedEnv(),
      stdio: ["ignore", "pipe", "pipe"],
    });
    let stdout = "";
    let stderr = "";
    const timeout = o.timeoutMs
      ? setTimeout(() => child.kill("SIGTERM"), o.timeoutMs)
      : null;
    if (o.signal)
      o.signal.addEventListener("abort", () => child.kill("SIGTERM"), { once: true });

    child.stdout.on("data", (c) => (stdout += c.toString()));
    child.stderr.on("data", (c) => (stderr += c.toString()));
    child.on("error", reject);
    child.on("close", (code) => {
      if (timeout) clearTimeout(timeout);
      if (code && code !== 0) {
        return reject(new Error(`claude exited ${code}: ${stderr.slice(0, 400)}`));
      }
      try {
        const outer = JSON.parse(stdout);
        // With --json-schema, Claude Code calls a structured-output tool and
        // places the validated object in `structured_output` (prose stays in `result`).
        const result = outer.structured_output ?? outer.result ?? outer;
        const parsed = typeof result === "string" ? JSON.parse(result) : result;
        resolve(parsed as T);
      } catch (e) {
        reject(new Error(`Failed to parse structured output: ${(e as Error).message}`));
      }
    });
  });
}

export const engineInfo = {
  bin: CLAUDE_BIN,
  requireApproval: REQUIRE_APPROVAL,
};
