# AGENTS.md — Brand-Run Workspace Rules

See `.antigravity/rules.md` for full project rules. Core engineering principles:

1. **Think Before Coding:** State assumptions explicitly, surface tradeoffs, never guess silently, ask when blocked or ambiguous.
2. **Simplicity First:** Minimum clean code solving the exact PRD; zero speculative abstractions or unrequested flexibility.
3. **Surgical Changes:** Touch only what is required; clean up only orphans you created.
4. **Goal-Driven Execution:** Define verifiable checks (`typecheck`, `build`, `390×844` visual QA) and loop until passing.

Installed workspace skills live in `.agents/skills/` (`karpathy-guidelines`, `emilkowalski/skills`, `impeccable`, `taste-skill`).

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
