// language: TypeScript, package: @legitx/shared
// Bot fleet heartbeat — each bot upserts its online status to Neon every 30s.
// Dashboard reads BotStatus to show live fleet health across all 4 bots.
import { getModels } from './db/models/index.js';

const BOTS = [
  { botId: 'secure-aim-x', name: 'SECURE AIM X' },
  { botId: 'aim-music', name: 'AIM MUSIC' },
  { botId: 'aim-stay', name: 'AIM STAY' },
  { botId: 'aim-talks', name: 'AIM TALKS' },
];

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
  const { client: _ } = null as any;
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

export { BOTS };
