// ═══════════════════════════════════════════════════════════════
// AXIO OS — batch site builder. A single Website Builder session
// can't build 50 sites (context/turn limits), so this fans out ONE
// claude -p build per lead with a concurrency cap. Every build is an
// independent single-file site + its axio.json outreach email.
// Server-only.
// ═══════════════════════════════════════════════════════════════

import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const PROJECTS_ROOT = process.env.AXIO_PROJECTS_ROOT || process.cwd();
const DEMOS = path.join(PROJECTS_ROOT, "axio-demos");
const CLAUDE = process.env.AXIO_CLAUDE_BIN || "claude";
const CONCURRENCY = Number(process.env.AXIO_BATCH_CONCURRENCY || 6);
const PER_BUILD_TIMEOUT = Number(process.env.AXIO_BATCH_BUILD_TIMEOUT_MS || 1_500_000); // 25 min

export interface Lead {
  business: string;
  niche?: string;
  city?: string;
  state?: string;
  email?: string;
  phone?: string;
  website?: string;
  website_status?: string;
}

interface BatchState {
  running: boolean;
  total: number;
  done: number;
  failed: number;
  building: string[];
  startedAt: number;
  finishedAt: number;
  lastError?: string;
}

const g = globalThis as unknown as { __axioBatch?: BatchState };
function state(): BatchState {
  if (!g.__axioBatch) g.__axioBatch = { running: false, total: 0, done: 0, failed: 0, building: [], startedAt: 0, finishedAt: 0 };
  return g.__axioBatch;
}
export function batchStatus(): BatchState {
  return state();
}

function slug(biz: string): string {
  return (
    "demo-" +
    (biz || "site")
      .toLowerCase()
      .replace(/&/g, "and")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 48)
  );
}

function augmentedEnv(): NodeJS.ProcessEnv {
  const extra = [path.dirname(CLAUDE), path.join(os.homedir(), ".local", "bin"), "/usr/local/bin", "/opt/homebrew/bin"].join(":");
  return { ...process.env, PATH: `${extra}:${process.env.PATH || ""}` };
}

function buildPrompt(lead: Lead): string {
  const loc = [lead.city, lead.state].filter(Boolean).join(" ");
  return `Invoke the motion-primitives skill (Skill tool) and FOLLOW IT LITERALLY — §2·5 reskin from ONE niche-matched reference, the §4 motion system, §5 per-niche art direction, plus React Bits (§9 a 3D/WebGL hero background when the brand suits it, and §10 one or two text/micro accents). ALSO invoke the imagegen-frontend-web skill (Skill tool) and apply its IMAGE ART-DIRECTION to every image on the page. Build ONE self-contained, award-level index.html in the CURRENT folder for this business:
- Name: ${lead.business}
- Niche: ${lead.niche || "local business"}
- Location: ${loc}
- Phone: DO NOT use a real number — this is a sales demo. Show the placeholder "(your number)" everywhere.
Real services with price anchors, 3 believable local reviews, hours, address (NAP + LocalBusiness JSON-LD + local SEO meta), reduced-motion guard. Single self-contained file, CDN libs only (GSAP + ScrollTrigger + SplitText, Lenis, OGL for §9, Google Fonts), Unsplash imagery by direct URL with CSS fallbacks. No lorem, no em-dashes.

IMAGERY (follow imagegen-frontend-web): give EVERY section its own ONE strong, intentional image — never a section that's text on flat color. Vary composition section to section (NOT always left-text/right-image): use centered-over-image, bottom-left over image, image-as-canvas, off-grid editorial, inverted right-image, mini-minimalist — pick what fits. Vary hero scale (giant / mid / mini). Pick real, on-niche, high-quality photos (right subject, mood, lighting for THIS business and city). KILL the AI-slop defaults: no centered-dark-hero, no purple/blue glow, no floating meaningless blobs, no generic dashboard-card spam, no cloned look-alike sections. One consistent color/grade across all imagery. Every frame full and alive with real breathing room.

DEMO LOCK (skill §6 rules 11-12 — MANDATORY, this is a preview, never a usable free site): (1) NEVER show a real phone number — everywhere a phone would appear (nav, hero, contact, footer, the click-to-call FAB, and the JSON-LD telephone) show the literal placeholder "(your number)" styled to look intentional, and keep the tel: link inert. (2) Add a prominent "Book Online" CTA (nav + hero/final CTA) that opens a real-looking, fully fillable booking form (service, date, time, name). On submit/Confirm do NOT fake a booking — pop a polished modal "Almost there — set up your account to take live bookings" with two DEMO buttons [Create account] and [Manager login]; clicking either reveals a small note "Goes live the moment your site is set up — ask AXIO." No backend, vanilla HTML/CSS/JS, accessible (focus trap, ESC, reduced-motion safe).

ALSO write "axio.json" in this folder with exactly: {"business":"${lead.business.replace(/"/g, "'")}","to":"${lead.email || ""}","subject":"...","body":"..."} — body is a humanized cold-outreach email (no AI cliches, no em-dashes) that names the gap their current site/no-site is costing them, says you ALREADY built a working demo and drops the [DEMO_LINK] token, states a flat $499 to get fully set up (just a couple hundred dollars, no monthly agency fees), and offers to tweak anything on a quick call. Write both files, then print DONE.`;
}

function buildOne(lead: Lead): Promise<boolean> {
  return new Promise((resolve) => {
    const dir = path.join(DEMOS, slug(lead.business));
    try {
      fs.mkdirSync(dir, { recursive: true });
    } catch {
      return resolve(false);
    }
    // Assign the lead's contacts to the demo (phone for calling, email for sending).
    // This is what makes a built site auto-appear in Cold Calls → Ready to Call.
    try {
      fs.writeFileSync(
        path.join(dir, "lead.json"),
        JSON.stringify(
          { business: lead.business, phone: lead.phone || "", email: lead.email || "", city: lead.city || "", niche: lead.niche || "", website: lead.website || "", websiteStatus: lead.website_status || "" },
          null,
          1,
        ),
      );
    } catch {
      /* non-fatal */
    }
    const child = spawn(CLAUDE, ["-p", buildPrompt(lead), "--model", "opus", "--dangerously-skip-permissions"], {
      cwd: dir,
      env: augmentedEnv(),
      stdio: "ignore",
    });
    const timer = setTimeout(() => {
      try {
        child.kill("SIGTERM");
      } catch {
        /* ignore */
      }
    }, PER_BUILD_TIMEOUT);
    child.on("error", () => {
      clearTimeout(timer);
      resolve(false);
    });
    child.on("close", () => {
      clearTimeout(timer);
      resolve(fs.existsSync(path.join(dir, "index.html")));
    });
  });
}

/** Fire-and-forget: builds every lead with a concurrency cap. Updates batchStatus() live. */
export function runBatch(leads: Lead[]): { started: boolean; total: number } {
  const s = state();
  if (s.running) return { started: false, total: s.total };
  const list = leads.filter((l) => l.business);
  Object.assign(s, { running: true, total: list.length, done: 0, failed: 0, building: [], startedAt: Date.now(), finishedAt: 0, lastError: undefined });

  let i = 0;
  const worker = async () => {
    while (i < list.length) {
      const lead = list[i++];
      s.building.push(lead.business);
      let ok = false;
      try {
        ok = await buildOne(lead);
      } catch (e) {
        s.lastError = (e as Error).message;
      }
      s.building = s.building.filter((b) => b !== lead.business);
      if (ok) s.done++;
      else s.failed++;
    }
  };
  const workers = Array.from({ length: Math.min(CONCURRENCY, list.length) }, () => worker());
  Promise.all(workers).finally(() => {
    s.running = false;
    s.finishedAt = Date.now();
  });
  return { started: true, total: list.length };
}
