# LEGIT X — Progress

Updated 2026-12-26 12:58 UTC.

## LIVE — verified
- All 4 bots logged in on bot-hosting.net in single-process fleet mode (console: 4 × "logged in as", no OOM).
- Heartbeats writing to Neon every 30 s.
- `GET https://legit-x-dashboard.vercel.app/api/bots` → all 4 **online: true** with fresh `lastSeen` (verified 12:57 UTC).
- Dashboard production env `DATABASE_URL` re-pointed to the DB the bots write to, and `/api/bots` forced dynamic (`noStore()` + `Cache-Control: no-store`) after it was serving a build-time static snapshot.
- Vercel project settings fixed: Root Directory `dashboard`, source files outside root enabled, install `cd .. && npm install && cd dashboard && npm install`, build `cd .. && npm run build:shared && cd dashboard && npm run build`. `dashboard/package.json` now references `@legitx/shared` as `file:../packages/shared` so standalone dashboard install works without adding dashboard back to bot workspaces.

## Status by phase
| Phase | State | Evidence |
|---|---|---|
| 1. Repo audit | DONE | `LEGITX_AUDIT.md` |
| 2. SECURE AIM X AI security | PARTIAL → upgraded this pass | `threat-engine.ts` + existing antinuke/antiraid/antispam/automod; 51 tests pass |
| 3. AIM TALKS mention-only | DONE | `apps/aim-talks/src/handlers.ts` activation gate |
| 4. AIM STAY persistent voice | DONE (code) | `apps/aim-stay/src/index.ts` restore/reconnect loop |
| 5. AIM MUSIC playback | DONE (code) | `apps/aim-music/src/{index,commands,events}.ts`; idle by default |
| 6. Dashboard rebuild | DEPLOYED (prior pass) | `https://legit-x-dashboard.vercel.app` → `/api/bots` 200 |
| 7. Vercel + Neon | LIVE | dashboard prod + Neon `BotStatuses` read |
| 8. Free no-card hosting | DONE | bot-hosting.net running all 4 bots in single process (~12:40 UTC) |
| 9. Deployment architecture | DONE | single-process fleet runner for 256 MB hosts |
| 10. GitHub automation | PARTIAL | repo public, `master` deploy branch; no CI workflow changes this pass |
| 11. Shared bot management | DONE (prior+now) | heartbeat → `BotStatuses`; dashboard shows real online only when fresh (`<90s`) |
| 12. Performance | DONE this pass | 4 procs → 1 proc, message sweeper, pool max 4 |
| 13. Tests | DONE | `npx tsx --test tests/*.test.ts` → 51 pass / 0 fail; `tsc --noEmit` clean in all 4 bots |
| 14. Docs | DONE | 4 LEGITX_*.md files |

## Files changed this pass
- `scripts/fleet.ts` (new) — single-process fleet runner.
- `packages/shared/src/bootstrap.ts` — single-process failure isolation (`FLEET_SINGLE=1`), message sweeper.
- `packages/shared/src/db/index.ts` — connection pool max 4.
- `package.json` — `start` → build shared + fleet; `start:fleet`, `start:multi`.
- `apps/aim-talks/src/handlers.ts` — strict mention/reply/DM/explicit chat-mode activation.
- `apps/secure-aim-x/src/security/ai.ts` — `Op.gte` fix.
- `apps/secure-aim-x/src/security/threat-engine.ts` (new) — structured AI threat classifier + policy gate.
- `apps/secure-aim-x/src/index.ts` — register threat engine.
- `tests/language.test.ts`, `tests/music.test.ts` — align stale assertions.
- `tests/threat-engine.test.ts` (new) — 11 tests for heuristic/normalize/policy.

## Verified this pass
- `npm run build:shared` → clean.
- `npx tsc --noEmit` in all 4 apps → clean.
- `npx tsx --test tests/*.test.ts` → 51/51 pass.
- Fleet smoke test with fake token → DB connected, login failure isolated, process exits cleanly.

## Next steps
1. Watch host console over the next hours for OOM / restart loops; memory now fits the 256 MB tier.
2. Investigate the one-off `Cannot perform IP discovery - socket closed` (discord voice UDP) — AIM STAY voice reliability is unverified on this host.
3. Manual Discord smoke test: `/security`, mention AIM TALKS, `/play` on AIM MUSIC, AIM STAY voice channel.
