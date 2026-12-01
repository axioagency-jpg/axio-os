// ═══════════════════════════════════════════════════════════════
// AXIO OS — email verification. Stops bounces by checking the actual
// mailbox exists (SMTP RCPT probe) + MX + catch-all detection, before
// any address is used or sent to. Server-only.
// ═══════════════════════════════════════════════════════════════

import net from "node:net";
import dns from "node:dns/promises";

export type Verdict = "valid" | "invalid" | "risky" | "unknown";
export interface EmailCheck {
  email: string;
  verdict: Verdict;
  reason: string;
}

const DISPOSABLE = new Set([
  "mailinator.com",
  "guerrillamail.com",
  "10minutemail.com",
  "tempmail.com",
  "trashmail.com",
  "yopmail.com",
  "sharklasers.com",
  "getnada.com",
]);

function syntaxOk(e: string): boolean {
  return /^[^\s@"]+@[^\s@]+\.[a-z]{2,}$/i.test(e);
}

async function mxHosts(domain: string): Promise<string[]> {
  try {
    const r = await dns.resolveMx(domain);
    if (r.length) return r.sort((a, b) => a.priority - b.priority).map((m) => m.exchange);
  } catch {
    /* none */
  }
  return [];
}

// Single SMTP session probing the target + a random canary (catch-all detection).
function smtpCheck(host: string, from: string, rcpts: string[], timeoutMs = 8000): Promise<Record<string, number>> {
  return new Promise((resolve) => {
    const codes: Record<string, number> = {};
    let step = 0;
    let rcptIdx = 0;
    let line = "";
    const sock = net.createConnection(25, host);
    sock.setTimeout(timeoutMs);
    const done = () => {
      try {
        sock.destroy();
      } catch {
        /* ignore */
      }
      resolve(codes);
    };
    sock.on("timeout", done);
    sock.on("error", done);
    sock.on("data", (buf) => {
      line += buf.toString();
      const parts = line.split(/\r?\n/);
      line = parts.pop() || "";
      for (const l of parts) {
        if (!/^\d{3} /.test(l)) continue; // only the final line of a (possibly multiline) reply
        const code = parseInt(l.slice(0, 3), 10);
        if (step === 0) {
          sock.write("HELO localhost\r\n");
          step = 1;
        } else if (step === 1) {
          sock.write(`MAIL FROM:<${from}>\r\n`);
          step = 2;
        } else if (step === 2) {
          sock.write(`RCPT TO:<${rcpts[0]}>\r\n`);
          step = 3;
        } else if (step === 3) {
          codes[rcpts[rcptIdx]] = code;
          rcptIdx++;
          if (rcptIdx < rcpts.length) sock.write(`RCPT TO:<${rcpts[rcptIdx]}>\r\n`);
          else {
            sock.write("QUIT\r\n");
            step = 4;
          }
        } else {
          done();
          return;
        }
      }
    });
  });
}

export async function verifyEmail(email: string): Promise<EmailCheck> {
  const e = (email || "").trim().toLowerCase();
  if (!syntaxOk(e)) return { email, verdict: "invalid", reason: "bad syntax" };
  const domain = e.split("@")[1];
  if (DISPOSABLE.has(domain)) return { email, verdict: "invalid", reason: "disposable domain" };
  const hosts = await mxHosts(domain);
  if (!hosts.length) return { email, verdict: "invalid", reason: "no MX — domain can't receive mail" };

  const from = process.env.AXIO_VERIFY_FROM || "verify@example.com";
  const canary = `nf-${Date.now().toString(36)}-${Math.floor(Math.random() * 1e7).toString(36)}@${domain}`;
  for (const host of hosts.slice(0, 2)) {
    const codes = await smtpCheck(host, from, [e, canary]);
    const tc = codes[e];
    const cc = codes[canary];
    if (tc === undefined) continue; // no answer from this MX, try next
    const ok = (c?: number) => c !== undefined && c >= 200 && c < 300;
    const rejected = (c?: number) => c !== undefined && c >= 500 && c < 600;
    if (rejected(tc)) return { email, verdict: "risky", reason: `mailbox probe rejected (${tc}) — often a false reject from a residential IP` };
    if (ok(tc) && ok(cc)) return { email, verdict: "risky", reason: "catch-all server (accepts anything)" };
    if (ok(tc)) return { email, verdict: "valid", reason: "mailbox accepted" };
    return { email, verdict: "unknown", reason: `inconclusive (${tc})` };
  }
  return { email, verdict: "unknown", reason: "SMTP blocked / no response" };
}

export async function verifyMany(emails: string[], concurrency = 8): Promise<EmailCheck[]> {
  const out: EmailCheck[] = [];
  let i = 0;
  const worker = async () => {
    while (i < emails.length) {
      const e = emails[i++];
      try {
        out.push(await verifyEmail(e));
      } catch {
        out.push({ email: e, verdict: "unknown", reason: "error" });
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(concurrency, emails.length) }, worker));
  return out;
}

/**
 * Lightweight, RELIABLE deliverability gate used before sending. Blocks only on
 * definitive signals: bad syntax, a disposable/temp-mail domain, or a domain
 * with no MX records at all (catches real typos like "@gmial.com"). It does NOT
 * run an SMTP RCPT probe — those probes go out from this machine's residential
 * IP, and major providers (Gmail, Outlook, Yahoo) routinely reject them with a
 * false 550 even for perfectly valid mailboxes. Actual delivery and bounce
 * handling are done by Resend, which sends from reputable IPs and is far more
 * reliable than a local probe. Set AXIO_STRICT_VERIFY=1 to also run the full
 * SMTP probe (not recommended for Gmail/Outlook-heavy lists).
 */
export async function isSendable(email: string): Promise<{ ok: boolean; check: EmailCheck }> {
  const e = (email || "").trim().toLowerCase();
  if (!syntaxOk(e)) return { ok: false, check: { email, verdict: "invalid", reason: "bad email syntax" } };
  const domain = e.split("@")[1];
  if (DISPOSABLE.has(domain)) return { ok: false, check: { email, verdict: "invalid", reason: "disposable / temp-mail domain" } };
  const hosts = await mxHosts(domain);
  if (!hosts.length) return { ok: false, check: { email, verdict: "invalid", reason: "domain can't receive mail (no MX record)" } };

  if (process.env.AXIO_STRICT_VERIFY === "1") {
    const check = await verifyEmail(e);
    // Even in strict mode, only a hard-invalid blocks; risky/unknown still send.
    return { ok: check.verdict !== "invalid", check };
  }
  return { ok: true, check: { email, verdict: "valid", reason: "domain accepts mail" } };
}
