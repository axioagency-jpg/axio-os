// ═══════════════════════════════════════════════════════════════
// AXIO OS — Integrations layer (server-only)
// Real provider adapters that go live the moment a key is present in
// .env.local. Until then they report `configured: false` and the UI
// shows them as connectable. No SDK deps — plain fetch.
// ═══════════════════════════════════════════════════════════════

export type IntegrationCategory =
  | "engine"
  | "build"
  | "payments"
  | "email"
  | "media"
  | "leads"
  | "crm"
  | "automation"
  | "research";

export interface IntegrationStatus {
  id: string;
  name: string;
  category: IntegrationCategory;
  description: string;
  icon: string; // lucide name
  configured: boolean;
  native?: boolean; // provided by the Claude Code engine itself
  envKey?: string;
}

const has = (k: string) => Boolean(process.env[k] && process.env[k]!.length > 4);

export function integrationStatuses(): IntegrationStatus[] {
  return [
    {
      id: "claude-code",
      name: "Claude Code Engine",
      category: "engine",
      description: "Runs every agent on your Claude subscription — file, shell & web access.",
      icon: "Cpu",
      configured: true,
      native: true,
    },
    {
      id: "github",
      name: "GitHub",
      category: "build",
      description: "Read & write repositories — App Builder commits real code.",
      icon: "Github",
      configured: true,
      native: true,
    },
    {
      id: "web-search",
      name: "Web Research",
      category: "research",
      description: "Live web search & fetch for the Research agent.",
      icon: "Telescope",
      configured: true,
      native: true,
    },
    {
      id: "stripe",
      name: "Stripe",
      category: "payments",
      description: "Live MRR, subscriptions & checkout — powers the revenue metric.",
      icon: "CreditCard",
      configured: has("STRIPE_SECRET_KEY") || Boolean(process.env.AXIO_DEMO_MRR),
      envKey: "STRIPE_SECRET_KEY",
    },
    {
      id: "resend",
      name: "Resend",
      category: "email",
      description: "Send the Email agent's cold emails & sequences for real.",
      icon: "Mail",
      configured: has("RESEND_API_KEY"),
      envKey: "RESEND_API_KEY",
    },
    {
      id: "veo",
      name: "Gemini / Veo",
      category: "media",
      description: "Render the Video agent's scripts into real AI video.",
      icon: "Clapperboard",
      configured: has("GEMINI_API_KEY"),
      envKey: "GEMINI_API_KEY",
    },
    {
      id: "osm",
      name: "OpenStreetMap",
      category: "leads",
      description: "Free, keyless local-business leads (names, addresses, websites, phones) for the Lead Gen agent.",
      icon: "MapPin",
      configured: true,
      native: true,
    },
  ];
}

export function integrationsSummary() {
  const all = integrationStatuses();
  return {
    integrations: all,
    connected: all.filter((i) => i.configured).length,
    total: all.length,
  };
}

// ── Stripe: live MRR ──────────────────────────────────────────────
export async function stripeMrr(): Promise<{
  configured: boolean;
  mrr: number;
  currency: string;
  activeSubs: number;
}> {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) return { configured: false, mrr: 0, currency: "usd", activeSubs: 0 };

  const res = await fetch(
    "https://api.stripe.com/v1/subscriptions?status=active&limit=100&expand[]=data.items.data.price",
    { headers: { Authorization: `Bearer ${key}` }, cache: "no-store" },
  );
  if (!res.ok) throw new Error(`Stripe ${res.status}`);
  const data = await res.json();

  let mrrCents = 0;
  let currency = "usd";
  for (const sub of data.data || []) {
    for (const item of sub.items?.data || []) {
      const price = item.price;
      if (!price?.recurring) continue;
      currency = price.currency || currency;
      const qty = item.quantity || 1;
      let monthly = (price.unit_amount || 0) * qty;
      const interval = price.recurring.interval;
      const count = price.recurring.interval_count || 1;
      if (interval === "year") monthly = monthly / (12 * count);
      else if (interval === "week") monthly = (monthly * 52) / (12 * count);
      else if (interval === "day") monthly = (monthly * 365) / (12 * count);
      else monthly = monthly / count;
      mrrCents += monthly;
    }
  }
  return {
    configured: true,
    mrr: Math.round(mrrCents / 100),
    currency,
    activeSubs: (data.data || []).length,
  };
}

// ── Resend: send email ────────────────────────────────────────────
export async function sendEmail(input: {
  to: string | string[];
  subject: string;
  html?: string;
  text?: string;
}): Promise<{ id: string }> {
  const key = process.env.RESEND_API_KEY;
  if (!key) throw new Error("Email not configured — add RESEND_API_KEY to .env.local");
  const from = process.env.AXIO_EMAIL_FROM || "AXIO <onboarding@resend.dev>";
  const replyTo = process.env.AXIO_REPLY_TO;

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "content-type": "application/json" },
    body: JSON.stringify({
      from,
      to: input.to,
      subject: input.subject,
      html: input.html,
      text: input.text,
      ...(replyTo ? { reply_to: replyTo } : {}),
    }),
  });
  if (!res.ok) throw new Error(`Resend ${res.status}: ${(await res.text()).slice(0, 200)}`);
  return res.json();
}

// ── Veo: kick off a video render (best-effort) ────────────────────
export async function generateVideo(prompt: string): Promise<{ operation: string }> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error("Video not configured — add GEMINI_API_KEY to .env.local");
  const model = process.env.AXIO_VEO_MODEL || "veo-3.0-generate-001";
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:predictLongRunning?key=${key}`,
    {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ instances: [{ prompt }], parameters: { aspectRatio: "9:16" } }),
    },
  );
  if (!res.ok) throw new Error(`Veo ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const data = await res.json();
  return { operation: data.name || "pending" };
}
