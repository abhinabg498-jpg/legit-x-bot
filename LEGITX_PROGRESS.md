# LEGIT X — Progress

Updated 2026-12-26.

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
| 8. Free no-card hosting | BLOCKED at platform RAM | bot-hosting.net 256 MB; see blockers |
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
1. On bot-hosting.net: ensure startup is `npm start` (now runs the single-process fleet) and restart.
2. Confirm console shows `[fleet] single-process mode` and four "logged in as" lines.
3. Verify `https://legit-x-dashboard.vercel.app/api/bots` shows 4 × `online: true` with fresh `lastSeen`.
4. If RSS still exceeds 256 MB on-host, move to a 512 MB+ free host (see `LEGITX_DEPLOYMENT.md`).
