# Paste-in setup prompt

If your friend has **Claude Code** but isn't comfortable in a terminal, they can open this folder in Claude Code and paste the prompt below. Claude will handle the entire setup.

---

```
You are setting up "AXIO OS", a Next.js app that runs its AI agents on MY
Claude Code subscription (via the `claude` CLI — no API keys for the agents).
The project is the folder you're in. Do this, explaining each step briefly:

1. Verify prerequisites: `node -v` (need 20+), `pnpm -v` (if missing, tell me
   to run `npm install -g pnpm`), and `claude --version`. Confirm I'm logged in
   by running `claude -p "say hi"` — if that fails, tell me to run `claude login`
   and stop.

2. Run `bash setup.sh`. It installs the bundled design skills into
   ~/.claude/skills/, runs `pnpm install`, creates .env.local, and auto-sets
   AXIO_CLAUDE_BIN to my claude path. Show me its output.

3. Open .env.local. Set AXIO_PROJECTS_ROOT to a folder I own where demo sites
   should live (ask me, or default to a new ~/axio-workspaces and `mkdir -p` it).
   Leave every integration key (Resend, VAPI, IMAP) blank for now — tell me those
   are optional and which feature each unlocks, per the table in README.md.

4. Run `pnpm build`. If it fails, read the error, fix it, and retry. Do NOT run
   `pnpm build` again while `pnpm start` is already serving.

5. Start it with `pnpm start` and tell me to open http://localhost:3000.

6. Give me a 3-line summary: what works now with zero keys (lead discovery +
   the website builder, both on my Claude plan), and the exact lines to add to
   .env.local later to turn on email, calling, and hosting.

Rules: never put secrets in your replies or anywhere public. Everything the
agents do runs on MY Claude subscription — don't wire up any paid API for them.
```

---

That's it. Everything the prompt refers to (`setup.sh`, `.env.example`, `README.md`) ships in this folder.
