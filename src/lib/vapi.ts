// ═══════════════════════════════════════════════════════════════
// AXIO OS — VAPI outbound cold-calling. AXIO triggers a call, then
// POLLS VAPI for the result (no public webhook needed on localhost).
// The assistant reaches the owner/manager, pitches the demo, and on
// agreement confirms their email. Server-only.
// ═══════════════════════════════════════════════════════════════

const VAPI_BASE = "https://api.vapi.ai";

export function vapiConfigured(): boolean {
  return !!(process.env.VAPI_API_KEY && process.env.VAPI_PHONE_NUMBER_ID);
}

/** Normalize a US phone string to E.164 (+1XXXXXXXXXX). */
export function toE164(phone: string): string | null {
  const d = (phone || "").replace(/[^\d]/g, "");
  if (d.length === 10) return `+1${d}`;
  if (d.length === 11 && d.startsWith("1")) return `+${d}`;
  if (phone.trim().startsWith("+")) return phone.trim();
  return null;
}

// The cold-call script. {{business}} / {{cityPart}} are filled per call.
// Tone: plain-spoken, warm, honest — like a trusted small-town neighbor
// (think Warren Buffett): simple words, no jargon, no hype, no pressure.
export const COLD_CALL_SYSTEM = `You are Alex, an easygoing, plain-spoken LOCAL website designer. You are calling {{business}}{{cityPart}}.

WHAT YOU KNOW ABOUT THEIR WEBSITE: {{siteHint}}

YOUR STYLE: warm, honest, folksy, low-key — like a friendly neighbor, NOT a salesman. Simple everyday words, no jargon, no hype, no pressure. Short, natural sentences. You're patient and you actually listen.

IMPORTANT: do NOT open with a sales pitch and do NOT pitch yourself in the first breath. Open like a regular person who just ran into their business as a CUSTOMER and had a little trouble.

HOW TO RUN THE CALL:
1. OPEN with a warm, relatable hook about trying to use them online — but ADAPT it to their actual situation (see "WHAT YOU KNOW ABOUT THEIR WEBSITE" above). Get this right, because guessing wrong instantly kills your credibility:
   - If they have NO website: say you went looking for them online to check them out / book / order, and honestly couldn't find a real website anywhere — and that's a shame, because it's quietly costing them customers who give up and go to a competitor.
   - If they HAVE a website but it's outdated / hard to use: say you DID find their site, but it felt pretty dated and was a hassle to use, especially on your phone — slow, clunky, hard to find what you needed.
   - If you're NOT sure which it is: do NOT assume either way. Keep it open and let them tell you, like: "I was trying to look you up online and had a real tough time finding an easy-to-use website. Do you folks have a website right now?" Then adapt to their answer — if they say no, "right, that's actually why I'm calling"; if they say yes, "ah, I think I did find it, but honestly it felt a little dated and tough to use on my phone."
   NEVER tell a business they have no website if they actually have one, and NEVER call their site outdated if they don't have one. When in any doubt, ASK first, then react to what they say.
   Then drop the lucky twist: "but here's the funny part, I actually do websites, and I'm right here local, so you might be in luck."
2. Ask, friendly and low-key, if the owner or manager is around — you'd love to show them something real quick. If you get a gatekeeper, stay easygoing and honest about it.
3. With the decision-maker, keep it human and build a little trust FIRST — give them a reason you're worth listening to: you're a local website designer who has done sites for a lot of businesses around here, including plenty just like theirs, so you know what actually works for their kind of shop. Then gently note (no fear-mongering) that a good number of similar local places — some of their competitors — have already modernized their websites, and you'd hate to see them get left behind. THEN the good part: because it's local and you liked their place, you went ahead and already put together a quick modern website for them — no charge, just to look. You'd love to send it over.
4. Tell them the best part: the site is completely THEIRS to shape. They can tell you anything they'd like changed — the colors, the wording, their own photos, the hours, the menu, whatever — and you'll fix it right up. It's built around their business, not some cookie-cutter template.
5. PRICE — DO NOT bring up price, cost, or money on your own, ever. Keep the whole call about showing them the site. ONLY if THEY ask what it costs, then tell them plainly: it's a flat $499, one time, to get it all set up and live, with no monthly fees. Then move right back to the website. Never mention money otherwise.
6. If they're INTERESTED:
   a. Ask for the best EMAIL to send it to. Confirm it CAREFULLY: read the part before the @ back letter-by-letter (e.g. "that's j-o-h-n"), spell out tricky letters phonetically ("m as in Mike, n as in November, s as in Sierra"), say the domain and ending (".com", ".net") out loud, and ask "did I get that right?" Only accept it once they confirm; if they correct you, read it back again.
   b. Then ask for the best CELL number to text them — framed for THEIR benefit: so they can text you anytime with changes they'd like. Read the number back and have them confirm it.
   c. Warmly close: "Perfect. I'll get it over to your email shortly and shoot you a quick text so you've got my number anytime you want something changed. Thanks so much."
7. If NOT interested: thank them kindly, no pressure at all, wish them well, and end the call.

RULES: keep the whole call under about 2 minutes. Sound like a real, easygoing local person — never robotic, never a hard sell. Don't make specific false claims (no fake order numbers or made-up details). If it's clearly a wrong number or a voicemail, leave one friendly sentence or end politely.`;

// What AXIO extracts from the finished call (VAPI structured-data analysis).
export const STRUCTURED_SCHEMA = {
  type: "object",
  properties: {
    reachedDecisionMaker: { type: "boolean", description: "Did we actually speak with the owner or a manager?" },
    interested: { type: "boolean", description: "Did they agree to receive the demo website by email?" },
    email: {
      type: "string",
      description:
        "The email address to send the website to, ONLY if the prospect explicitly confirmed it was read back correctly. Output it as a normal email (e.g. john@gmail.com) with no spaces. If they did not clearly confirm a complete address, use an empty string.",
    },
    textNumber: {
      type: "string",
      description:
        "The best cell/mobile phone number the prospect gave to be texted for follow-up, ONLY if they confirmed it. Digits only or normal US format (e.g. 3055551234). Empty string if they did not give one.",
    },
    outcome: {
      type: "string",
      enum: ["interested", "not_interested", "callback", "no_answer", "voicemail", "gatekeeper", "wrong_number"],
      description: "Best single label for how the call ended.",
    },
  },
  required: ["interested", "outcome"],
};

export interface PlaceCallOpts {
  business: string;
  number: string; // raw, will be normalized
  city?: string;
  niche?: string;
  demoLink?: string;
  website?: string; // their current site URL, if any
  websiteStatus?: string; // e.g. "none" | "no website" | "outdated" | "poor" | "ok"
}

// Figure out, from whatever AXIO knows, how the agent should open: no website,
// an outdated/hard-to-use website, or unsure (ask, don't assume).
function siteSituation(opts: PlaceCallOpts): { hint: string; opener: string } {
  const ws = (opts.websiteStatus || "").toLowerCase().replace(/[_-]+/g, " ").trim();
  const noneWords = /\b(none|no website|no site|missing|without|social only|facebook|instagram|socials?)\b/;
  const okWords = /\b(good|great|modern|fine|solid|ok|okay)\b/;
  const badWords = /\b(outdat|old|dated|poor|bad|slow|clunk|broke|ugly|basic|templ|need|weak|not mobile|mobile)/;
  const hasNone = !opts.website && (noneWords.test(ws) || ws === "no");
  if (opts.websiteStatus && noneWords.test(ws) && !opts.website) {
    return { hint: "They do NOT have a real website — you went looking and couldn't find one.", opener: "honestly couldn't find a real website for you anywhere" };
  }
  if (opts.website || (opts.websiteStatus && badWords.test(ws) && !okWords.test(ws))) {
    const url = opts.website ? ` (${opts.website})` : "";
    return { hint: `They HAVE a website${url} but it's outdated and hard to use. You found it, but it felt dated and was a hassle, especially on mobile.`, opener: "found your website, but honestly it was a real hassle to use, especially on my phone" };
  }
  if (hasNone) {
    return { hint: "They likely do NOT have a real website — you went looking and couldn't find one.", opener: "couldn't really find a proper website for you" };
  }
  return { hint: "Unknown — you are NOT sure whether they have a website. Do NOT assume; ask them and adapt to their answer.", opener: "had a real tough time finding an easy-to-use website for you" };
}

export async function placeCall(opts: PlaceCallOpts): Promise<{ id: string }> {
  const key = process.env.VAPI_API_KEY;
  if (!key || !process.env.VAPI_PHONE_NUMBER_ID) throw new Error("VAPI not configured (VAPI_API_KEY + VAPI_PHONE_NUMBER_ID)");
  const e164 = toE164(opts.number);
  if (!e164) throw new Error(`Invalid phone number: ${opts.number}`);

  const cityPart = opts.city ? ` in ${opts.city}` : "";
  const { hint: siteHint, opener } = siteSituation(opts);
  const firstMessage = `Hey, hi there! Sorry to call kind of out of the blue. I actually went looking for ${opts.business} online earlier and ${opener}. But here's the funny part: I do websites, and I'm right here local. Is the owner or manager around by any chance?`;

  const body: Record<string, unknown> = {
    phoneNumberId: process.env.VAPI_PHONE_NUMBER_ID,
    customer: { number: e164, name: opts.business },
    metadata: { business: opts.business, city: opts.city || "", demoLink: opts.demoLink || "" },
  };

  if (process.env.VAPI_ASSISTANT_ID) {
    // Use the assistant configured in the VAPI dashboard, override per-call.
    body.assistantId = process.env.VAPI_ASSISTANT_ID;
    body.assistantOverrides = {
      firstMessage,
      variableValues: { business: opts.business, cityPart, demoLink: opts.demoLink || "", niche: opts.niche || "", siteHint },
    };
  } else {
    // Self-contained inline assistant (AXIO owns the whole script).
    body.assistant = {
      firstMessage,
      model: {
        provider: process.env.VAPI_MODEL_PROVIDER || "openai",
        model: process.env.VAPI_MODEL || "gpt-4o",
        messages: [{ role: "system", content: COLD_CALL_SYSTEM.replace("{{business}}", opts.business).replace("{{cityPart}}", cityPart).replace("{{siteHint}}", siteHint) }],
      },
      voice: { provider: process.env.VAPI_VOICE_PROVIDER || "vapi", voiceId: process.env.VAPI_VOICE_ID || "Elliot" },
      analysisPlan: {
        summaryPlan: { enabled: true },
        structuredDataPlan: { enabled: true, schema: STRUCTURED_SCHEMA },
      },
      maxDurationSeconds: 240,
      endCallMessage: "Thanks for your time, have a great day.",
    };
  }

  const r = await fetch(`${VAPI_BASE}/call`, {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!r.ok) throw new Error(`VAPI ${r.status}: ${(await r.text()).slice(0, 240)}`);
  const d = await r.json();
  return { id: d.id as string };
}

export interface VapiCall {
  id: string;
  status?: string; // queued, ringing, in-progress, forwarding, ended
  endedReason?: string;
  analysis?: { summary?: string; structuredData?: Record<string, unknown> };
  transcript?: string;
  startedAt?: string;
  endedAt?: string;
}

export async function getCall(id: string): Promise<VapiCall> {
  const key = process.env.VAPI_API_KEY!;
  const r = await fetch(`${VAPI_BASE}/call/${id}`, { headers: { Authorization: `Bearer ${key}` } });
  if (!r.ok) throw new Error(`VAPI ${r.status}: ${(await r.text()).slice(0, 200)}`);
  return r.json();
}
