#!/usr/bin/env bash
# AXIO OS — one-shot setup. Installs skills, deps, and your .env.local.
set -euo pipefail

cd "$(dirname "$0")"
say() { printf '\n\033[1;35m▸ %s\033[0m\n' "$1"; }
ok()  { printf '  \033[32m✓\033[0m %s\n' "$1"; }
warn(){ printf '  \033[33m!\033[0m %s\n' "$1"; }

say "AXIO OS setup"

# 1. Prerequisite checks ------------------------------------------------
missing=0
command -v node  >/dev/null 2>&1 && ok "node $(node -v)"        || { warn "node not found — install Node.js 20+ from nodejs.org"; missing=1; }
command -v pnpm  >/dev/null 2>&1 && ok "pnpm $(pnpm -v)"         || { warn "pnpm not found — run: npm install -g pnpm"; missing=1; }
if command -v claude >/dev/null 2>&1; then
  ok "claude CLI at $(command -v claude)"
else
  warn "claude CLI not found — run: npm install -g @anthropic-ai/claude-code && claude login"
  missing=1
fi
if [ "$missing" -ne 0 ]; then
  warn "Install the missing prerequisites above, then run this script again."
  exit 1
fi

# 2. Install the design/build skills ------------------------------------
say "Installing skills into ~/.claude/skills/"
mkdir -p "$HOME/.claude/skills"
installed=0; skipped=0
for dir in skills/*/; do
  [ -d "$dir" ] || continue   # guard: no match if skills/ is empty
  name="$(basename "$dir")"
  dest="$HOME/.claude/skills/$name"
  if [ -e "$dest" ]; then
    warn "$name already exists — left your version untouched"
    skipped=$((skipped+1))
  else
    cp -R "$dir" "$dest"
    ok "$name"
    installed=$((installed+1))
  fi
done
printf "  %s installed, %s already present\n" "$installed" "$skipped"
if [ -d "$HOME/.claude/skills/motion-primitives/references" ]; then
  ok "motion-primitives references present ($(ls "$HOME/.claude/skills/motion-primitives/references" | wc -l | tr -d ' ') refs)"
else
  warn "motion-primitives references missing — sites may look generic"
fi

# 3. Install dependencies ----------------------------------------------
say "Installing dependencies (pnpm install)"
pnpm install

# 4. Create .env.local --------------------------------------------------
say "Configuration"
CLAUDE_PATH="$(command -v claude)"
if [ -e .env.local ]; then
  ok ".env.local already exists — left it as is"
else
  cp .env.example .env.local
  # Auto-fill the one required line (the #1 cause of "agents do nothing")
  tmp="$(mktemp)"
  sed "s|^AXIO_CLAUDE_BIN=.*|AXIO_CLAUDE_BIN=${CLAUDE_PATH}|" .env.local > "$tmp" && mv "$tmp" .env.local
  ok "created .env.local and set AXIO_CLAUDE_BIN=${CLAUDE_PATH}"
fi

say "Done. One thing left before launch:"
printf "  1. (optional) Edit \033[1m.env.local\033[0m — set AXIO_PROJECTS_ROOT to a\n"
printf "     folder you own, and add any integration keys you want live.\n"
printf "  2. Build and launch:\n"
printf "       \033[1mpnpm build && pnpm start\033[0m\n"
printf "     then open \033[4mhttp://localhost:3000\033[0m\n\n"
