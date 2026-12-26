# LEGIT X — Audit

Audited 2026-12-26. Scope: 4 bots (`secure-aim-x`, `aim-talks`, `aim-stay`, `aim-music`), shared package, dashboard, hosting config.

## Architecture found
- npm workspaces monorepo: `packages/shared` + `apps/{secure-aim-x,aim-music,aim-stay,aim-talks}`.
- Shared DB layer: Sequelize → Neon Postgres; models auto-registered from `packages/shared/src/db/models/index.ts` (tables `BotStatuses`, `SecurityEvents`, `AiConfig`, `VoicePersist`, etc.).
- Bots run via `tsx` entrypoints `apps/<bot>/src/index.ts`; `bootstrapBot` wires env + DB + discord.js client + 30s Neon heartbeat.
- Dashboard: Next.js on Vercel reading the same Neon DB via `dashboard/app/api/*`. Verified live: `GET https://legit-x-dashboard.vercel.app/api/bots` → 200.
- Hosting target: bot-hosting.net (Pterodactyl-style, Node 24, **256 MB RAM hard cap**, startup `exec node ${STARTUP_FILE}`).

## Findings

### CRITICAL — FIXED this pass
- **C1: 4 processes exceed the 256 MB container.** `npm start` spawned four `npx tsx` children; RSS hit 292 MB → OOM kill (exit 137) → crash loop, no heartbeat ever written.
  - Fix: `scripts/fleet.ts` runs all four bots in a single Node process (one tsx pipeline, one DB layer) with `FLEET_SINGLE=1` failure isolation, plus message sweeper in `bootstrap.ts` and DB pool max 4. `npm start` now uses fleet mode; `start:multi` keeps the old supervisor for larger hosts.
- **C2: AIM TALKS replied to any message containing a gali** (violated "only on mention / reply to its own message").
  - Fix: activation is now strictly mention OR reply to one of its own messages OR DM OR a channel explicitly opted into chat-mode. Random gali messages no longer trigger a response.

### HIGH — FIXED this pass
- **H1: `SecurityIncident.count` in `security/ai.ts` used `$gte` string operator** — fails under Sequelize without operator aliases. Replaced with `Op.gte`.
- **H2: SECURE AIM X had only a batch "analyze events" AI call** — no structured per-message classification, risk score, confidence, evidence, or policy gate.
  - Fix: new `apps/secure-aim-x/src/security/threat-engine.ts`: heuristic pre-filter (links, shorteners, scam keywords, mass mentions, account age) → AI structured classifier (`category`, `riskLevel`, `riskScore`, `confidence`, `explanation`, `evidence`, `recommendedAction`, `requiresHumanReview`), validated + cached + rate-limited (20/min/guild) → deterministic `decidePolicy` gate. AI can never kick/ban; timeout is opt-in only; medium/uncertain results go to human review. Wired in `apps/secure-aim-x/src/index.ts`.

### MEDIUM — behaviour confirmed, no change needed
- Anti-nuke (audit-log correlation, thresholds, protected actors), anti-raid (join window, young-account risk, lockdown), anti-spam, automod, lockdown, tickets, emoji automation, moderation and security slash commands all present and covered by tests.
- AIM STAY: persistent voice config in `VoicePersist`, exponential reconnect, screenshare degradation safe.
- AIM MUSIC: DisTube + YouTubePlugin; idle when no request; no autoplay loop.

### LOW — test drift fixed
- `tests/language.test.ts` expected an unsupported `hi` (Hindi) language and old prompt strings.
- `tests/music.test.ts` expected ms inputs to `fmtDuration` (takes seconds) and old bar glyphs.
- Updated to the current product spec; all 51 tests pass.

## Remaining known limitations (not hidden)
- Hosting RAM is the platform limit, not a code bug. Single-process fleet is the mitigation; measured on-host RSS still needs confirming after deploy.
- AI features require `OPENAI_API_KEY` (Groq) and degrade gracefully (deterministic rules only) when the provider is down or rate-limited.
- Telegram-style free hosts that require a card, sleep, or ban persistent bots were rejected as unsuitable (see `LEGITX_DEPLOYMENT.md`).
