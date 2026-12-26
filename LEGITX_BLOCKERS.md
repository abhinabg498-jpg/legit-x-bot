# LEGIT X — Blockers

Updated 2026-12-26.

## BLOCKED — hosting RAM on bot-hosting.net
- Free tier is 256 MB RAM. Even in single-process mode, the real RSS on that container has **not yet been measured** — needs one restart after pulling this commit.
- If RSS > 256 MB, this host cannot run all four bots and the fleet must move to a ≥512 MB free no-card host (Botkeep is the next candidate).
- Action required by operator: on bot-hosting.net confirm startup `npm start`, pull latest `master`, restart, and watch console for `[fleet] single-process mode`.

## BLOCKED — bots not yet online in Neon
- Last `BotStatuses.lastSeen` values are from 2026-12-25; no successful 24/7 run yet.
- Resolves automatically once the fleet runs for >30 s on the host; verify at `/api/bots`.

## Environmental limitations (not code bugs)
- npm install scripts blocked on some panels → `@discordjs/opus` native build and `ffmpeg-static` binary download may fail. Music/voice may need system ffmpeg (`FFMPEG_PATH`) and a working opus binding.
- AI features (SECURE AIM X threat classification, AIM TALKS chat) depend on the Groq OpenAI-compatible endpoint. If the key is absent/invalid/rate-limited, deterministic rules continue and AI calls return null — no fake analysis is produced.
- Discord gateway availability and bot token validity are external; invalid tokens fail login loudly in the console (`discord login failed — check token`).

## Not verifiable from this machine
- Real in-Discord end-to-end flows (slash command execution, voice playback, screenshare) require the live bots connected to the guild. Code paths are covered by unit tests and type checks only; mark as unverified until the host console shows login and a manual Discord test is run.
- Vercel dashboard pages beyond `/api/bots` were deployed in a prior pass; a full authenticated click-through was not re-run this pass.
