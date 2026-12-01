// ═══════════════════════════════════════════════════════════════
// AXIO OS — "Done Work": discover sites the agents have built,
// launch them locally, preview them in-app, and deploy them to a
// public URL (so they can be emailed to prospects). Server-only.
// ═══════════════════════════════════════════════════════════════

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";

const PROJECTS_ROOT = process.env.AXIO_PROJECTS_ROOT || process.cwd();
const APP_ROOT = process.cwd();
const HOME = process.env.HOME || "";
const DEMOS_DIR = path.join(PROJECTS_ROOT, "axio-demos");
const DATA_DIR = path.resolve(APP_ROOT, process.env.AXIO_DATA_DIR || ".axio");
const DEPLOY_FILE = path.join(DATA_DIR, "deployments.json");
const SENT_FILE = path.join(DATA_DIR, "sent.json");

export interface SiteOutreach {
  business: string;
  to: string;
  subject: string;
  body: string; // may contain a [DEMO_LINK] placeholder
}

export interface BuiltSite {
  id: string;
  name: string;
  dir: string;
  indexPath: string; // "" when it's a framework project with no built html
  rel: string;
  type: "html" | "next" | "site";
  mtime: number;
  deployedUrl?: string;
  outreach?: SiteOutreach;
  sentAt?: number;
  sentTo?: string;
}

function loadDeployments(): Record<string, string> {
  try {
    return JSON.parse(fs.readFileSync(DEPLOY_FILE, "utf8"));
  } catch {
    return {};
  }
}

export function saveDeployment(id: string, url: string) {
  const d = loadDeployments();
  d[id] = url;
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(DEPLOY_FILE, JSON.stringify(d, null, 2), "utf8");
  invalidateSiteCache();
}

// ── outreach email attached to each demo (written by the Website Builder) ──
function readOutreach(dir: string): SiteOutreach | undefined {
  try {
    const j = JSON.parse(fs.readFileSync(path.join(dir, "axio.json"), "utf8"));
    if (j && j.subject && j.body) {
      return { business: j.business || "", to: j.to || "", subject: j.subject, body: j.body };
    }
  } catch {
    /* none */
  }
  return undefined;
}

interface SentRecord {
  to: string;
  sentAt: number;
  messageId?: string;
  business?: string;
  subject?: string;
}
function loadSent(): Record<string, SentRecord> {
  try {
    return JSON.parse(fs.readFileSync(SENT_FILE, "utf8"));
  } catch {
    return {};
  }
}
export function markSent(id: string, to: string, messageId?: string, business?: string, subject?: string) {
  const s = loadSent();
  s[id] = { to, sentAt: Date.now(), messageId, business, subject };
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(SENT_FILE, JSON.stringify(s, null, 2), "utf8");
  invalidateSiteCache();
}

export interface SentEntry {
  siteId: string;
  business: string;
  to: string;
  subject: string;
  sentAt: number;
  messageId?: string;
}

export function listSent(): SentEntry[] {
  const s = loadSent();
  return Object.entries(s)
    .map(([siteId, r]) => ({
      siteId,
      business: r.business || siteId.replace(/^demo-/, "").replace(/-/g, " "),
      to: r.to,
      subject: r.subject || "",
      sentAt: r.sentAt,
      messageId: r.messageId,
    }))
    .sort((a, b) => b.sentAt - a.sentAt);
}

// ── deploy a built site to Vercel, return its public URL ──
function augmentedEnv(): NodeJS.ProcessEnv {
  const extra = [
    path.join(os.homedir(), ".local", "bin"),
    "/usr/local/bin",
    "/opt/homebrew/bin",
    path.join(os.homedir(), ".npm-global", "bin"),
  ].join(":");
  return { ...process.env, PATH: `${extra}:${process.env.PATH || ""}` };
}

function deploySlug(site: BuiltSite): string {
  return (
    site.id
      .replace(/^demo-/, "")
      .toLowerCase()
      .replace(/[^a-z0-9-]/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 40) || "axio-site"
  );
}

function run(cmd: string, args: string[], cwd: string, env?: NodeJS.ProcessEnv): Promise<string> {
  return new Promise((resolve, reject) => {
    let out = "";
    const child = spawn(cmd, args, { cwd, env: env || augmentedEnv(), stdio: ["ignore", "pipe", "pipe"] });
    const timer = setTimeout(() => child.kill("SIGTERM"), 480_000);
    child.stdout.on("data", (c) => (out += c.toString()));
    child.stderr.on("data", (c) => (out += c.toString()));
    child.on("error", (e) => {
      clearTimeout(timer);
      reject(new Error(`${cmd} failed: ${e.message}`));
    });
    child.on("close", () => {
      clearTimeout(timer);
      resolve(out);
    });
  });
}

function netrcHasSurge(): boolean {
  try {
    return /surge\.sh/i.test(fs.readFileSync(path.join(os.homedir(), ".netrc"), "utf8"));
  } catch {
    return false;
  }
}

export function deployProviderStatus() {
  const explicit = (process.env.AXIO_DEPLOY_PROVIDER || "").toLowerCase();
  const surge = !!process.env.SURGE_TOKEN || netrcHasSurge();
  const cloudflare = !!(process.env.CLOUDFLARE_API_TOKEN && process.env.CLOUDFLARE_ACCOUNT_ID);
  const vercel = !!process.env.VERCEL_TOKEN;
  const active = explicit || (surge ? "surge" : cloudflare ? "cloudflare" : vercel ? "vercel" : "none");
  return { active, surge, cloudflare, vercel };
}

// Multi-provider deploy. Picks Surge / Cloudflare Pages / Vercel by what's set up.
export async function deploySite(site: BuiltSite): Promise<string> {
  const { active } = deployProviderStatus();
  if (active === "surge") return deploySurge(site);
  if (active === "cloudflare") return deployCloudflare(site);
  if (active === "vercel") return deployVercel(site);
  throw new Error(
    "No free host connected. Easiest: run `npx surge login` once (free, unlimited *.surge.sh). Or add CLOUDFLARE_API_TOKEN + CLOUDFLARE_ACCOUNT_ID (free unlimited *.pages.dev), or VERCEL_TOKEN, to .env.local.",
  );
}

async function deploySurge(site: BuiltSite): Promise<string> {
  if (!process.env.SURGE_TOKEN && !netrcHasSurge()) {
    throw new Error("Surge isn't logged in. Run `npx surge login` once (free), then deploy again.");
  }
  const domain = `${deploySlug(site)}.surge.sh`;
  const out = await run("npx", ["--yes", "surge", site.dir, domain], site.dir);
  if (out.includes(domain) || /success/i.test(out)) {
    const url = `https://${domain}`;
    saveDeployment(site.id, url);
    return url;
  }
  throw new Error(`Surge deploy failed: ${out.slice(-300)}`);
}

async function deployCloudflare(site: BuiltSite): Promise<string> {
  const env = {
    ...augmentedEnv(),
    CLOUDFLARE_API_TOKEN: process.env.CLOUDFLARE_API_TOKEN,
    CLOUDFLARE_ACCOUNT_ID: process.env.CLOUDFLARE_ACCOUNT_ID,
  };
  const project = `axio-${deploySlug(site)}`.slice(0, 54);
  const out = await run(
    "npx",
    ["--yes", "wrangler", "pages", "deploy", site.dir, "--project-name", project, "--branch", "main", "--commit-dirty", "true"],
    site.dir,
    env,
  );
  const m = out.match(/https:\/\/[a-z0-9-]+\.pages\.dev/i);
  if (m) {
    saveDeployment(site.id, m[0]);
    return m[0];
  }
  if (/unauthor|token|account|forbidden/i.test(out)) {
    throw new Error("Cloudflare auth failed. Check CLOUDFLARE_API_TOKEN + CLOUDFLARE_ACCOUNT_ID in .env.local.");
  }
  throw new Error(`Cloudflare deploy failed: ${out.slice(-300)}`);
}

async function deployVercel(site: BuiltSite): Promise<string> {
  const token = process.env.VERCEL_TOKEN;
  const args = ["deploy", "--yes", "--prod"];
  if (token) args.push("--token", token);
  const out = await run("vercel", args, site.dir);
  const prod = out.match(/Production:\s*(https:\/\/[^\s]+)/i);
  const any = out.match(/https:\/\/[a-z0-9-]+\.vercel\.app/i);
  const url = prod?.[1] || any?.[0];
  if (url) {
    saveDeployment(site.id, url);
    return url;
  }
  if (/not authorized|credentials|log ?in|token/i.test(out)) {
    throw new Error("Vercel isn't authenticated. Run `vercel login` once, or add VERCEL_TOKEN.");
  }
  throw new Error(`Vercel deploy failed: ${out.slice(-300)}`);
}

function readTitle(indexPath: string): string | null {
  try {
    const html = fs.readFileSync(indexPath, "utf8").slice(0, 4000);
    const m = html.match(/<title>([^<|]+)/i);
    return m ? m[1].trim() : null;
  } catch {
    return null;
  }
}

function findHtml(dir: string): string | null {
  try {
    const direct = path.join(dir, "index.html");
    if (fs.existsSync(direct)) return direct;
    for (const f of fs.readdirSync(dir)) {
      if (f.endsWith(".html")) return path.join(dir, f);
    }
  } catch {
    /* ignore */
  }
  return null;
}

function scanDir(base: string, onlyDemoPrefix: boolean): BuiltSite[] {
  let entries: fs.Dirent[];
  try {
    entries = fs.readdirSync(base, { withFileTypes: true });
  } catch {
    return [];
  }
  const deployments = loadDeployments();
  const sent = loadSent();
  const out: BuiltSite[] = [];
  for (const e of entries) {
    if (!e.isDirectory()) continue;
    if (onlyDemoPrefix && !e.name.startsWith("demo-")) continue;
    if (e.name.startsWith(".")) continue;

    const dir = path.join(base, e.name);
    const indexPath = findHtml(dir);
    const isNext = !indexPath && fs.existsSync(path.join(dir, "package.json"));
    if (!indexPath && !isNext) continue;

    let mtime = 0;
    try {
      mtime = fs.statSync(indexPath || dir).mtimeMs;
    } catch {
      /* ignore */
    }
    out.push({
      id: e.name,
      name: (indexPath && readTitle(indexPath)) || e.name.replace(/^demo-/, "").replace(/-/g, " "),
      dir,
      indexPath: indexPath || "",
      rel: dir.replace(HOME, "~"),
      type: indexPath ? "html" : "next",
      mtime,
      deployedUrl: deployments[e.name],
      outreach: readOutreach(dir),
      sentAt: sent[e.name]?.sentAt,
      sentTo: sent[e.name]?.to,
    });
  }
  return out;
}

// The disk scan over every demo folder is expensive (hundreds of dirs), and it
// gets hit repeatedly per request (e.g. getSite() per sent record). Cache it
// for a short TTL and index by id so repeated lookups are O(1), not O(scan).
let _scanCache: { at: number; sites: BuiltSite[]; byId: Map<string, BuiltSite> } | null = null;
const SCAN_TTL = Number(process.env.AXIO_SCAN_TTL_MS || 8000);

export function invalidateSiteCache() {
  _scanCache = null;
}

export function listBuiltSites(): BuiltSite[] {
  if (_scanCache && Date.now() - _scanCache.at < SCAN_TTL) return _scanCache.sites;
  // axio-demos (the default build home) + any demo-* folders inside the app dir
  const all = [...scanDir(DEMOS_DIR, false), ...scanDir(APP_ROOT, true)];
  const seen = new Set<string>();
  const sites = all
    .filter((s) => {
      if (seen.has(s.id)) return false;
      seen.add(s.id);
      return true;
    })
    .sort((a, b) => b.mtime - a.mtime);
  _scanCache = { at: Date.now(), sites, byId: new Map(sites.map((s) => [s.id, s])) };
  return sites;
}

export function getSite(id: string): BuiltSite | undefined {
  if (!_scanCache || Date.now() - _scanCache.at >= SCAN_TTL) listBuiltSites();
  return _scanCache?.byId.get(id);
}

/** Safety: only serve/launch files that live under a known demos location. */
export function isAllowedPath(p: string): boolean {
  const abs = path.resolve(p);
  return abs.startsWith(path.resolve(DEMOS_DIR)) || abs.startsWith(path.resolve(APP_ROOT));
}

export const workRoots = { DEMOS_DIR, APP_ROOT };
