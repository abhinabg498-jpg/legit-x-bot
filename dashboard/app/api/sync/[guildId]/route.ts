// language: TypeScript, dashboard — bot-to-dashboard sync API
// External Discord bot processes call this with BOT_SYNC_SECRET header to
// push live status heartbeats and pull fresh per-guild config from Neon.
export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import { getModels } from '@legitx/shared';

const SYNC_SECRET = process.env.BOT_SYNC_SECRET;

function authed(req: Request): boolean {
  if (!SYNC_SECRET) return false;
  return req.headers.get('x-bot-sync-secret') === SYNC_SECRET;
}

export async function GET(req: Request, { params }: { params: { guildId: string } }) {
  if (!authed(req)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { GuildConfig, Guild, MusicSettings, VoicePersist, AiConfig } = getModels();
  const guildId = params.guildId;
  const [guild, cfg, music, voice, ai] = await Promise.all([
    Guild.findOne({ where: { guildId } }),
    GuildConfig.findOne({ where: { guildId } }),
    MusicSettings.findOne({ where: { guildId } }),
    VoicePersist.findOne({ where: { guildId } }),
    AiConfig.findOne({ where: { guildId } }),
  ]);
  return NextResponse.json({
    guildId,
    guild: guild ? { name: guild.name, memberCount: guild.memberCount, protectionScore: guild.protectionScore, isActive: guild.isActive } : null,
    config: cfg ?? null,
    music: music ?? null,
    voice: voice ?? null,
    ai: ai ?? null,
  });
}

export async function POST(req: Request, { params }: { params: { guildId: string } }) {
  if (!authed(req)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { Guild, GuildConfig } = getModels();
  const { heartbeat, config } = await req.json().catch(() => ({}));
  const guildId = params.guildId;
  if (heartbeat) {
    await Guild.upsert({
      guildId,
      name: heartbeat.guildName ?? 'Unknown Server',
      memberCount: heartbeat.memberCount ?? 0,
      protectionScore: heartbeat.protectionScore ?? 0,
      isActive: true,
      updatedAt: new Date(),
    });
  }
  if (config) {
    await GuildConfig.upsert({
      guildId,
      ...config,
      updatedAt: new Date(),
    });
  }
  return NextResponse.json({ ok: true });
}
