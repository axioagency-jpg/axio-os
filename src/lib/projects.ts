// ═══════════════════════════════════════════════════════════════
// AXIO OS — project discovery (server-only)
// Scans AXIO_PROJECTS_ROOT and turns each real project folder into
// a workspace that agents can operate inside.
// ═══════════════════════════════════════════════════════════════

import fs from "node:fs";
import path from "node:path";
import { execSync } from "node:child_process";
import type { ProjectInfo } from "./types";

const ROOT = process.env.AXIO_PROJECTS_ROOT || process.cwd();

// Folders that are never user projects.
const IGNORE = new Set([
  "Library",
  "Applications",
  "Movies",
  "Music",
  "Pictures",
  "Public",
  "Desktop",
  "Documents",
  "Downloads",
  "node_modules",
  ".Trash",
  ".npm",
  ".cache",
  ".local",
  ".config",
  ".cursor",
  ".vscode",
  ".claude",
]);

function detect(dir: string): { type: string; stack: string[] } | null {
  const has = (f: string) => fs.existsSync(path.join(dir, f));
  const stack: string[] = [];
  let type = "Folder";

  let pkg: any = null;
  if (has("package.json")) {
    try {
      pkg = JSON.parse(fs.readFileSync(path.join(dir, "package.json"), "utf8"));
    } catch {
      /* ignore */
    }
    const deps = { ...(pkg?.dependencies || {}), ...(pkg?.devDependencies || {}) };
    if (deps.next) {
      type = "Next.js";
      stack.push("Next.js", "React");
    } else if (deps.react) {
      type = "React";
      stack.push("React");
    } else if (deps.vue) {
      type = "Vue";
      stack.push("Vue");
    } else if (deps.express || deps.fastify || deps.hono) {
      type = "Node API";
      stack.push("Node");
    } else {
      type = "Node";
      stack.push("Node");
    }
    if (deps.typescript || has("tsconfig.json")) stack.push("TypeScript");
    if (deps.tailwindcss) stack.push("Tailwind");
  } else if (
    has("requirements.txt") ||
    has("pyproject.toml") ||
    has("manage.py")
  ) {
    type = "Python";
    stack.push("Python");
    if (has("manage.py")) stack.push("Django");
  } else if (has("Cargo.toml")) {
    type = "Rust";
    stack.push("Rust");
  } else if (has("go.mod")) {
    type = "Go";
    stack.push("Go");
  } else if (has("index.html")) {
    type = "Static site";
    stack.push("HTML");
  } else if (has(".git")) {
    type = "Git repo";
  } else {
    // Not obviously a project — skip empty/system-ish folders.
    return null;
  }
  return { type, stack };
}

function gitBranch(dir: string): string | undefined {
  try {
    return execSync("git rev-parse --abbrev-ref HEAD", {
      cwd: dir,
      stdio: ["ignore", "pipe", "ignore"],
      timeout: 1500,
    })
      .toString()
      .trim();
  } catch {
    return undefined;
  }
}

export function listProjects(): ProjectInfo[] {
  let entries: fs.Dirent[];
  try {
    entries = fs.readdirSync(ROOT, { withFileTypes: true });
  } catch {
    return [];
  }

  const projects: ProjectInfo[] = [];
  for (const e of entries) {
    if (!e.isDirectory()) continue;
    if (e.name.startsWith(".") && e.name !== ".axio") continue;
    if (IGNORE.has(e.name)) continue;

    const dir = path.join(ROOT, e.name);
    const info = detect(dir);
    if (!info) continue;

    let lastModified = 0;
    try {
      lastModified = fs.statSync(dir).mtimeMs;
    } catch {
      /* ignore */
    }
    const hasGit = fs.existsSync(path.join(dir, ".git"));

    projects.push({
      id: e.name,
      name: e.name,
      path: dir,
      type: info.type,
      stack: info.stack,
      lastModified,
      hasGit,
      gitBranch: hasGit ? gitBranch(dir) : undefined,
    });
  }

  return projects.sort((a, b) => b.lastModified - a.lastModified);
}

export function getProject(idOrName: string): ProjectInfo | undefined {
  return listProjects().find((p) => p.id === idOrName || p.name === idOrName);
}

export const projectsRoot = ROOT;
