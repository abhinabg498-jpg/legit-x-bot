// language: TypeScript, package: @legitx/shared
// Bot fleet heartbeat — each bot upserts its online status to Neon every 30s.
// Dashboard reads BotStatus to show live fleet health.
// BOTS is dynamic: set BOT_FLEET env var as comma-separated "id:name" pairs
// (e.g. "secure-aim-x:SECURE AIM X,aim-music:AIM MUSIC,aim-stay:AIM STAY,aim-talks:AIM TALKS,legit-utility:LEGIT UTILITY")
// to add bots without touching code. Falls back to the 4 core bots.
import { getModels } from './db/models/index.js';

function parseFleet(): { botId: string; name: string }[] {
  const raw = process.env.BOT_FLEET;
  if (raw && raw.trim()) {
    return raw.split(',').map((s) => {
      const [id, ...rest] = s.trim().split(':');
      const name = rest.join(':') || id;
      return { botId: id, name };
    }).filter((b) => b.botId);
  }
  return [
    { botId: 'secure-aim-x', name: 'SECURE AIM X' },
    { botId: 'aim-music', name: 'AIM MUSIC' },
    { botId: 'aim-stay', name: 'AIM STAY' },
    { botId: 'aim-talks', name: 'AIM TALKS' },
  ];
}

export const BOTS: { botId: string; name: string }[] = parseFleet();

export function heartbeatBot(botId: string, name: string, guildCount: number, latency: number): Promise<void> {
  const { BotStatus } = getModels();
  return BotStatus.upsert({
    botId,
    name,
    online: true,
    lastSeen: new Date(),
    guildCount,
    latency,
    updatedAt: new Date(),
  });
}

export function heartbeatAll(): Promise<void> {
  return Promise.all(BOTS.map((b) => heartbeatBot(b.botId, b.name, 0, 0))).then(() => undefined);
}

/** Start a 30s heartbeat loop for this bot. Call from bootstrap after ClientReady. */
export function startHeartbeat(botId: string, name: string, getSnapshot: () => { guildCount: number; latency: number }): NodeJS.Timeout {
  const beat = () => {
    const { guildCount, latency } = getSnapshot();
    heartbeatBot(botId, name, guildCount, latency).catch(() => undefined);
  };
  beat(); // immediate
  return setInterval(beat, 30000);
}

export { parseFleet };
