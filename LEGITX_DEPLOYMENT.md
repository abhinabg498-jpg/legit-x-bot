# LEGIT X — Deployment

## Architecture
- **Vercel** — Next.js dashboard (`legit-x-dashboard.vercel.app`), serverless API routes. Not a bot host.
- **Neon Postgres** — shared state: bot heartbeats, security config/events, AI config/conversations, voice persistence, music settings.
- **GitHub** — `abhinabg498-jpg/legit-x-bot`, deploy branch `master` (currently public so free hosts can clone).
- **Bot host** — bot-hosting.net (free, Node 24, 256 MB container, Pterodactyl-style). Rejected candidates: Wispbyte (CAPTCHA gate), FadeHost (too small), CoalByte (ads), Kravn (waitlist), ACLClouds (404), Codespaces/Cloud Shell (ephemeral, not 24/7).

## Free-host limit actually observed
- bot-hosting.net free tier: 256 MB RAM, 512 MB storage, no card. 4 separate bot processes = ~292 MB → exit 137 crash loop.
- Mitigation shipped: `scripts/fleet.ts` runs all four bots in **one** Node process (`npm start`).
- If it still OOMs, the only real fix is a host with ≥512 MB free (Botkeep was next candidate; install footprint was reduced by removing `dashboard` from workspaces).

## Vercel project settings (current)
- Root Directory: `dashboard`; "Include source files outside Root Directory" enabled.
- Install Command: `cd .. && npm install && cd dashboard && npm install`
- Build Command: `cd .. && npm run build:shared && cd dashboard && npm run build`
- Output Directory: `.next`
- `dashboard/package.json` references `@legitx/shared` as `file:../packages/shared` (dashboard is intentionally not a workspace so bot hosts don't install its deps).
- Production `DATABASE_URL` must point at the same Neon DB as the bot host. `/api/bots` is forced dynamic (`noStore()` + `Cache-Control: no-store`) so status is never a build-time snapshot.

## Start command (bot-hosting.net)
```
npm start
```
`npm start` = `npm run build:shared && tsx scripts/fleet.ts`.
Do **not** set `STARTUP_FILE=index.js` (that file does not exist). If the panel forces a start file, set `STARTUP_FILE` to `scripts/fleet.ts` and start command to `npm start`.

## Required environment variables (names only — values live in `.env` / panel secrets)
`NODE_ENV`, `DATABASE_URL`, `ENCRYPTION_KEY`, `BOT_SYNC_SECRET`, `BOT_FLEET`,
`SECURE_AIM_X_TOKEN`, `SECURE_AIM_X_CLIENT_ID`,
`AIM_MUSIC_TOKEN`, `AIM_MUSIC_CLIENT_ID`,
`AIM_STAY_TOKEN`, `AIM_STAY_CLIENT_ID`,
`AIM_TALKS_TOKEN`, `AIM_TALKS_CLIENT_ID`,
`OPENAI_API_KEY`, `OPENAI_BASE_URL`, `OPENAI_MODEL`,
optional `FFMPEG_PATH` (system ffmpeg if npm install scripts are blocked).

`BOT_FLEET` = `secure-aim-x:SECURE AIM X,aim-music:AIM MUSIC,aim-stay:AIM STAY,aim-talks:AIM TALKS`.

## Install-script caveat
Some free panels block npm lifecycle scripts, so `@discordjs/opus` and `ffmpeg-static` may not build/download. Bots still connect; voice may require system ffmpeg in the container PATH (set `FFMPEG_PATH`) and a working opus binding.

## Monitoring
- Bot liveness: `GET https://legit-x-dashboard.vercel.app/api/bots` — `online` is true only when `BotStatuses.online` is true **and** `lastSeen` is < 90 s old (30 s heartbeat).
- Health endpoints inside the container: `:3001` secure-aim-x, `:3002` aim-music, `:3003` aim-stay, `:3004` aim-talks → `GET /health`.
- Admin dashboard login: Discord OAuth or admin email/password (credentials not stored in this repo).

## Restart / recovery
- Restart from the host panel; `npm start` rebuilds shared and relaunches the fleet.
- Local scheduled task `LEGIT-X-Bot-Guardian` is only for local runs — stop it once cloud bots are verified, it is not part of production.
