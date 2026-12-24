export const dynamic = 'force-dynamic';

// language: TypeScript, dashboard — security config API (antinuke/antiraid/antispam/logging/notifications)
import { NextRequest, NextResponse } from 'next/server';
import { guardApi, auditAction, jsonError } from '@/lib/api';
import { getModels } from '@legitx/shared';

interface ConfigBody {
  antinukeEnabled?: boolean;
  antiraidEnabled?: boolean;
  antispamEnabled?: boolean;
  antinukeConfig?: Record<string, unknown>;
  antiraidConfig?: Record<string, unknown>;
  antispamConfig?: Record<string, unknown>;
  loggingConfig?: Record<string, unknown>;
  notificationConfig?: Record<string, unknown>;
  moderationConfig?: Record<string, unknown>;
}

export async function GET(req: NextRequest, { params }: { params: { guildId: string } }) {
  const g = await guardApi(req, params.guildId);
  if (!g.ok) return g.response;
  const { GuildConfig } = getModels();
  let cfg = await GuildConfig.findOne({ where: { guildId: params.guildId } });
  if (!cfg) cfg = await GuildConfig.create({ guildId: params.guildId } as never);
  return NextResponse.json({
    antinukeEnabled: cfg.antinukeEnabled,
    antiraidEnabled: cfg.antiraidEnabled,
    antispamEnabled: cfg.antispamEnabled,
    antinukeConfig: cfg.antinukeConfig,
    antiraidConfig: cfg.antiraidConfig,
    antispamConfig: cfg.antispamConfig,
    loggingConfig: cfg.loggingConfig,
    notificationConfig: cfg.notificationConfig,
    moderationConfig: cfg.moderationConfig,
  });
}

export async function PATCH(req: NextRequest, { params }: { params: { guildId: string } }) {
  const body = await req.json().catch(() => null) as ConfigBody | null;
  if (!body) return jsonError('Invalid JSON body', 400);
  const g = await guardApi(req, params.guildId, { mutation: true, body });
  if (!g.ok) return g.response;

  const { GuildConfig } = getModels();
  await GuildConfig.findOrCreate({ where: { guildId: params.guildId } });

  // only allow known keys — whitelist prevents mass-assignment
  const allowed: Partial<ConfigBody> = {};
  for (const k of ['antinukeEnabled', 'antiraidEnabled', 'antispamEnabled', 'antinukeConfig', 'antiraidConfig', 'antispamConfig', 'loggingConfig', 'notificationConfig', 'moderationConfig'] as const) {
    if (body[k] !== undefined) (allowed as Record<string, unknown>)[k] = body[k];
  }
  await GuildConfig.update(allowed as never, { where: { guildId: params.guildId } });
  await auditAction(g.session.discordId, params.guildId, 'security_config_update', null, { keys: Object.keys(allowed) });
  return NextResponse.json({ ok: true });
}
