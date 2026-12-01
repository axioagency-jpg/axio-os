# AXIO OS

An autonomous business operating system — a command center that runs on top of **your own Claude Code subscription**. Its agents find local leads, build premium animated demo websites as real code, write and send the cold outreach, cold-call prospects with an AI voice agent, and track every reply and follow-up.

Every agent runs by shelling out to the `claude` CLI on **your** plan. There is **no API key and no per-token billing** for the agents themselves — if you can run `claude` in a terminal, AXIO works.

---

> **Not a terminal person?** Unzip this folder, open it in Claude Code, and paste the prompt in **`SETUP-PROMPT.md`** — Claude will do the whole setup for you.

**OS:** macOS or Linux. On Windows, run it inside **WSL** (the setup script is bash).

## What you need first

1. **Node.js 20+** — check with `node -v`. Get it from [nodejs.org](https://nodejs.org) or `brew install node`.
2. **pnpm** — install with `npm install -g pnpm`.
3. **Claude Code**, signed in with an active subscription:
   ```bash
   npm install -g @anthropic-ai/claude-code
   claude login
   ```
   Confirm it works: `claude -p "say hi"` should print a reply.

---

## Setup (2 minutes)

From inside this folder:

```bash
bash setup.sh
```

That script installs the design/build **skills** into `~/.claude/skills/` (so the Website Builder can produce award-level sites), runs `pnpm install`, and creates your `.env.local` from the template.

Then open **`.env.local`** and set the one required line — the path to your Claude binary (find it with `which claude`):

```bash
AXIO_CLAUDE_BIN=claude
AXIO_PROJECTS_ROOT=/Users/you/axio-workspaces
```

Everything else in `.env.local` is optional and documented inline — add keys only for the integrations you want live (email, calling, hosting).

Finally, build and launch:

```bash
pnpm build
pnpm start
```

Open **http://localhost:3000**.

> Prefer to skip `setup.sh`? Do it by hand:
> 1. `cp -R skills/* ~/.claude/skills/`
> 2. `pnpm install`
> 3. `cp .env.example .env.local` and edit it
> 4. `pnpm build && pnpm start`

---

## What works with zero keys

- **Lead discovery** — free, keyless (OpenStreetMap / Overpass + Nominatim).
- **Website Builder** — builds real animated demo sites with the bundled skills, runs entirely on your Claude plan.
- **The dashboard, missions, pipeline, prospects, and the autonomous brain.**

## What needs a key (all free tiers, all optional)

| Capability | Add to `.env.local` | Get it from |
|---|---|---|
| Send outreach + deliver demos | `RESEND_API_KEY`, `AXIO_EMAIL_FROM`, `AXIO_REPLY_TO` | [resend.com](https://resend.com) (verify your domain) |
| Reply notifications | `AXIO_IMAP_USER` / `AXIO_IMAP_PASSWORD` (Gmail app password) | [myaccount.google.com/apppasswords](https://myaccount.google.com/apppasswords) |
| AI cold calling | `VAPI_API_KEY` + `VAPI_PHONE_NUMBER_ID` | [dashboard.vapi.ai](https://dashboard.vapi.ai) |
| Deploy demo sites | nothing — just run `npx surge login` once | [surge.sh](https://surge.sh) |

Each integration turns itself on the moment its key is present. Leave it blank to keep that feature simulated.

---

## The bundled skills

`setup.sh` copies these into `~/.claude/skills/`. The Website Builder invokes them with the Skill tool:

- **motion-primitives** — *the key one.* AXIO Premium Website Mode: the single-file GSAP + Lenis + SplitText stack, the full page blueprint, the per-niche art direction, and a `references/` library of real reference builds + React Bits components the builder reskins. This is what makes the sites look bespoke instead of templated.
- **imagegen-frontend-web** — image art direction for every section.
- **taste-skill** — anti-slop taste check (the builder invokes it as `design-taste-frontend`).
- **playwright-skill** — verifies the built site renders with no console errors.
- **ui-ux-pro-max**, **gsap-scrolltrigger**, **impeccable** — optional depth: palette/spacing, scroll choreography, final polish.
- **brandkit**, **minimalist-skill**, **brutalist-skill**, **soft-skill**, **redesign-skill** — extra art-direction ranges.

> The builder also tries a **humanizer** skill for outreach copy "if available." It isn't bundled (it's a plugin skill). The builder falls back to built-in human-writing rules without it, so this is purely optional. To add it, install it into `~/.claude/skills/humanizer/`.

---

## Notes

- First run of `pnpm build` can take a minute. If you change code while `pnpm start` is serving, stop the server before rebuilding (a build into a live `.next` can corrupt it).
- AXIO's data (leads, demos, calls, follow-ups) lives in `.axio/` and in your `AXIO_PROJECTS_ROOT`. Both are git-ignored.
- To run in development with hot reload instead of a production build: `pnpm dev`.

---

## Troubleshooting

- **Agents do nothing / "claude not found"** → `AXIO_CLAUDE_BIN` is wrong. Run `which claude` and paste the full path.
- **Sites look generic/templated** → the skills didn't install. Re-run `bash setup.sh` and confirm `ls ~/.claude/skills/motion-primitives/references` lists folders.
- **Email won't send** → the `AXIO_EMAIL_FROM` domain must be verified in Resend. Until then, leave the email keys blank.
- **Port 3000 in use** → stop whatever's on it, or change the port in `package.json` scripts.
