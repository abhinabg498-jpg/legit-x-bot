# LEGIT X BOT

A complete multi-bot Discord ecosystem: security, music, persistent voice, and conversational AI — one shared database, four independent processes, one premium dashboard.

## The Four Bots

| Bot | What it does | Dashboard |
|---|---|---|
| **SECURE AIM X** | Anti-nuke, anti-raid, anti-spam, AI security analysis, tickets, emoji management + automation, 50+ commands | ✅ Full web dashboard |
| **AIM MUSIC** | Premium music playback via Lavalink — queue, playlists, filters, 24/7 mode | ❌ Discord-only |
| **AIM STAY** | Persistent voice-channel bot with auto-reconnect | ❌ Discord-only |
| **AIM TALKS** | Multilingual conversational AI (Nepali, English, Hinglish, Romanized Nepali) | ❌ Discord-only |

## Architecture

```
LEGIT X/
├── packages/shared/        # DB models, AI provider, crypto, logging, rate limiting
├── apps/
│   ├── secure-aim-x/       # Bot 1 — security + tickets + emoji
│   ├── aim-music/          # Bot 2 — Lavalink music
│   ├── aim-stay/           # Bot 3 — persistent voice
│   └── aim-talks/          # Bot 4 — conversational AI
├── dashboard/              # Next.js dashboard (SECURE AIM X only)
├── infra/lavalink/         # Lavalink audio server config
├── scripts/                # setup, migration, supervision, command deploy
└── tests/                  # unit tests for security, tickets, AI, queue
```

Each bot is an independent Node process. One crashing does not affect the others. `scripts/start-all.mjs` supervises them with automatic restarts.

## Quick Start (Windows 11)

```powershell
# 1. install
npm install

# 2. configure
npm run setup          # creates .env from template + generates encryption key
#    → edit .env with your bot tokens and DATABASE_URL

# 3. database
npm run db:migrate

# 4. run everything
.\start.ps1            # all 4 bots, supervised
# or individually:
npm run start:secure
npm run start:music
npm run start:stay
npm run start:talks
```

## Quick Start (Linux VPS)

```bash
npm install
npm run setup
chmod +x start.sh
./start.sh migrate
./start.sh all         # foreground, supervised
# or with PM2 for daemon mode:
pm2 start ecosystem.config.cjs
```

Or everything in Docker:

```bash
docker compose up -d
```

## Bot Setup (Discord)

For each bot, create an application at <https://discord.com/developers/applications>:

1. **Bot tab** → enable all Privileged Intents the bot needs:
   - SECURE AIM X: Presence, Server Members, Message Content
   - AIM MUSIC: Server Members, Message Content
   - AIM STAY: none required beyond default
   - AIM TALKS: Message Content
2. Copy the **token** → set `SECURE_AIM_X_TOKEN` (etc.) in `.env`
3. Copy the **Application ID** → set `SECURE_AIM_X_CLIENT_ID` (etc.)
4. **OAuth2 tab** → add redirect `http://localhost:3000/api/auth/callback` (or your Vercel URL) for dashboard login
5. Invite each bot with:
   `https://discord.com/api/oauth2/authorize?client_id=CLIENT_ID&permissions=PERMS&scope=bot%20applications.commands`
   - SECURE AIM X: `1099780063494` (admin-level for security ops)
   - AIM MUSIC: `3148800` (connect, speak, voice)
   - AIM STAY: `3145728` (connect, speak)
   - AIM TALKS: `274877975552` (read, send, history)

## Free Hosting

| Service | What | Free tier |
|---|---|---|
| **Neon** | Postgres database | Yes — neon.tech |
| **Upstash** | Redis (rate limiting, cache) | Yes — upstash.com |
| **Vercel** | Dashboard (Next.js) | Yes — vercel.com |
| **Bots** | Need a long-running host — a $4-5 VPS (Hetzner/Contabo/Oracle free tier) | — |

**Vercel cannot host the bots** — Discord bots need persistent websocket connections. Only the dashboard deploys to Vercel.

### Vercel deployment

```bash
npm i -g vercel
cd dashboard
vercel --prod
# set env vars in the Vercel dashboard:
#   DATABASE_URL, ENCRYPTION_KEY, DASHBOARD_SESSION_SECRET,
#   DASHBOARD_DISCORD_CLIENT_ID, DASHBOARD_DISCORD_CLIENT_SECRET,
#   NEXT_PUBLIC_DASHBOARD_URL
```

## AI Configuration

Works with any OpenAI-compatible API. Set per-server via `/talks setkey` (encrypted at rest) or the dashboard → AI Configuration. Global fallback: `OPENAI_API_KEY` in `.env`.

**Security notes:**
- API keys stored AES-256-GCM encrypted in the database
- Keys are never returned by the dashboard API — only masked previews
- AI never executes server actions — analysis is advisory only
- Rate limits + per-user cooldowns enforced per guild

## Music Infrastructure (Lavalink)

AIM MUSIC needs a Lavalink v4 server. Local dev:

```bash
docker compose up lavalink -d
```

Or point `LAVALINK_URL` at a hosted instance. See `infra/lavalink/application.yml` for the config used.

## The Dashboard

Deploy to Vercel (free) — see above. Pages:

- **Overview** — protection score, live event feed, module status
- **Security Center** — master toggles for anti-nuke/raid/spam
- **Anti-Nuke** — per-event thresholds and punishments
- **Trusted Users** — exempt users, bots, roles
- **Incidents** — review and resolve security incidents
- **AI Security** — provider config, key management (write-only)
- **Emoji Automation** — per-user 3-emoji mention responses
- **Ticket Builder** — full panel builder with live sync to Discord

Every setting writes to the database. The bots read config from the same DB — dashboard changes take effect immediately.

## Emoji Automation (Default Owner)

When user `1334166827508695082` is mentioned, SECURE AIM X reacts with three configured custom emojis. Per-guild, per-user configurable. Manage via `/emoji automation` / `/emoji automation_remove` or the guild dashboard's Emoji tab (assign the three emojis, toggle, cooldown). The bot seeds a default set on first join using emojis it can actually access.

## Testing

```bash
npm test
```

Covers: anti-nuke detection windows, trusted-user authorization, anti-raid join detection, ticket lifecycle, emoji parsing, AI provider handling, language detection, music queue operations, OAuth guild verification, dashboard API guards.

## Important Limitations (honest docs)

- **Discord mobile/phone indicator**: AIM STAY cannot display the mobile device logo — that's a client-side device indicator, not a bot presence setting. It uses legitimate presence settings only.
- **Emoji copying**: only works for emojis from servers this bot is in, or public emoji references. It cannot access private/external content.
- **YouTube playback**: handled by Lavalink's source infrastructure — no scraping or ToS bypass.
- **Lyrics**: requires a lyrics provider plugin on your Lavalink instance.
- **Vercel**: dashboard only. Bots need a real VPS or container host.

## License

Private project. All rights reserved.
