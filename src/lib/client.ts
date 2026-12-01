// ═══════════════════════════════════════════════════════════════
// AXIO OS — client helpers (browser-safe)
// ═══════════════════════════════════════════════════════════════

export interface DraftEmail {
  to: string;
  subject: string;
  body: string;
}

/** Extract any agent-drafted emails wrapped in <<<AXIO_EMAIL>>> … <<<END_AXIO_EMAIL>>>. */
export function parseEmails(text: string): DraftEmail[] {
  const out: DraftEmail[] = [];
  const re = /<<<AXIO_EMAIL>>>([\s\S]*?)<<<END_AXIO_EMAIL>>>/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    const block = m[1].trim();
    const toMatch = block.match(/^To:\s*(.*)$/im);
    const subjMatch = block.match(/^Subject:\s*(.*)$/im);
    let body = block;
    if (subjMatch) body = block.slice(block.indexOf(subjMatch[0]) + subjMatch[0].length);
    out.push({
      to: (toMatch?.[1] || "").trim(),
      subject: (subjMatch?.[1] || "").trim(),
      body: body.replace(/^\s*\n/, "").trim(),
    });
  }
  return out;
}

/** Remove the machine-readable email markers so the transcript reads cleanly. */
export function stripEmailMarkers(text: string): string {
  return text.replace(/<<<AXIO_EMAIL>>>\s*|\s*<<<END_AXIO_EMAIL>>>/g, "\n").trim();
}

export async function getJSON<T>(url: string): Promise<T> {
  const r = await fetch(url, { cache: "no-store" });
  if (!r.ok) throw new Error(`${url} → ${r.status}`);
  return r.json();
}

export async function postJSON<T>(url: string, body: unknown): Promise<T> {
  const r = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!r.ok) {
    // Surface the server's own error message instead of a bare status code.
    let msg = `${url} → ${r.status}`;
    try {
      const j = await r.json();
      if (j?.error) msg = j.error;
    } catch {
      /* no JSON body */
    }
    throw new Error(msg);
  }
  return r.json();
}

export interface StreamMsg {
  type: string;
  text?: string;
  ts?: number;
  meta?: Record<string, unknown>;
  [k: string]: unknown;
}

/**
 * POST a body and consume a Server-Sent-Events stream of JSON messages.
 * Calls onMsg for each parsed event. Resolves when the stream ends.
 */
export async function streamPost(
  url: string,
  body: unknown,
  onMsg: (m: StreamMsg) => void,
  signal?: AbortSignal,
): Promise<void> {
  const r = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
    signal,
  });
  if (!r.ok || !r.body) throw new Error(`${url} → ${r.status}`);

  const reader = r.body.getReader();
  const decoder = new TextDecoder();
  let buf = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += decoder.decode(value, { stream: true });

    let idx: number;
    while ((idx = buf.indexOf("\n\n")) !== -1) {
      const chunk = buf.slice(0, idx);
      buf = buf.slice(idx + 2);
      const line = chunk.split("\n").find((l) => l.startsWith("data:"));
      if (!line) continue;
      const json = line.slice(5).trim();
      if (!json || json === "[DONE]") continue;
      try {
        onMsg(JSON.parse(json) as StreamMsg);
      } catch {
        /* ignore malformed */
      }
    }
  }
}
