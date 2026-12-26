# LEGIT X — Blockers

Updated 2026-12-26 12:58 UTC.

## RESOLVED this pass
- Hosting RAM: single-process fleet boots all 4 bots on bot-hosting.net 256 MB and they stay online (verified via dashboard 12:57 UTC).
- Dashboard stale data: production `DATABASE_URL` re-pointed to the bots' Neon DB + `/api/bots` forced dynamic. Now returns 4 × online with fresh timestamps.

## OPEN — needs live Discord verification
- `Cannot perform IP discovery - socket closed` appeared once right after AIM STAY restored its saved voice connection. Voice/UDP connectivity on the free container is not verified; AIM STAY may reconnect or fail to sustain audio. Needs an in-Discord check.
- Real in-Discord end-to-end flows (slash commands, AIM TALKS replies, AIM MUSIC `/play`, AIM STAY screenshare) not yet exercised by a human; code paths are unit-tested and type-checked only.
- Authenticated dashboard click-through (Discord OAuth + admin login + security settings persistence) was verified in a prior pass, not re-run this pass.
- 256 MB free tier has no headroom: single-process fleet fits, but a memory spike (large guild, music stream) could still trigger OOM. Monitor host console; a ≥512 MB host is the fallback.

## Environmental limitations (not code bugs)
- npm install scripts blocked on some panels → `@discordjs/opus` native build and `ffmpeg-static` binary download may fail. Music/voice may need system ffmpeg (`FFMPEG_PATH`) and a working opus binding.
- AI features (SECURE AIM X threat classification, AIM TALKS chat) depend on the Groq OpenAI-compatible endpoint. If the key is absent/invalid/rate-limited, deterministic rules continue and AI calls return null — no fake analysis is produced.
- Discord gateway availability and bot token validity are external; invalid tokens fail login loudly in the console (`discord login failed — check token`).

## Not verifiable from this machine
- Real in-Discord end-to-end flows (slash command execution, voice playback, screenshare) require the live bots connected to the guild. Code paths are covered by unit tests and type checks only; mark as unverified until the host console shows login and a manual Discord test is run.
- Vercel dashboard pages beyond `/api/bots` were deployed in a prior pass; a full authenticated click-through was not re-run this pass.
