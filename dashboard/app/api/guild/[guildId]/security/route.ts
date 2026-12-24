// language: TypeScript, dashboard — security config API (antinuke/antiraid/antispam/mass-mention/admin-mention-watch/logging/notifications)
export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import { guardApi, auditAction, jsonError } from '@/lib/api';
import { getModels } from '@legitx/shared';

interface ConfigBody {
  antinukeEnabled?: boolean;
  antirakeEnabled?: boolean;
  antiraidEnabled?: boolean;
  antispamEnabled?: boolean;
  antinukeConfig?: Record<string, unknown>;
  antirakeConfig?: Record<string, unknown>;
  antiraidConfig?: Record<string, unknown>;
  antispamConfig?: Record<string, unknown>;
  loggingConfig?: Record<string, unknown>;
  notificationConfig?: Record<string, unknown>;
  moderationConfig?: Record<string, unknown>;
  massMentionEnabled?: boolean;
  massMentionThreshold?: number;
  massMentionTimeoutHours?: number;
  massMentionWhitelistRoles?: string[];
  massMentionWhitelistChannels?: string[];
}

export async function GET(req: NextRequest, { params }: { params: { guildId: string } }) {
  const g = await guardApi(req, params.guildId);
  if (!g.ok) return g.response;
  const { GuildConfig, MassMentionStrike, AdminMentionWatch } = getModels();
  let cfg = await GuildConfig.findOne({ where: { guildId: params.guildId } });
  if (!cfg) cfg = await GuildConfig.create({ guildId: params.guildId } as never);

  const strikes = await MassMentionStrike.findAll({ where: { guildId: params.guildId } });
  const watches = await AdminMentionWatch.findAll({ where: { guildId: params.guildId } });

  return NextResponse.json({
    antinukeEnabled: cfg.antinukeEnabled,
    antirakeEnabled: cfg.antirakeEnabled,
    antiraidEnabled: cfg.antiraidEnabled,
    antispamEnabled: cfg.antispamEnabled,
    antinukeConfig: cfg.antinukeConfig,
    antirakeConfig: cfg.antirakeConfig,
    antiraidConfig: cfg.antiraidConfig,
    antispamConfig: cfg.antispamConfig,
    loggingConfig: cfg.loggingConfig,
    notificationConfig: cfg.notificationConfig,
    moderationConfig: cfg.moderationConfig,
    massMentionEnabled: (cfg.massMentionConfig as any)?.enabled ?? true,
    massMentionThreshold: (cfg.massMentionConfig as any)?.threshold ?? 5,
    massMentionTimeoutHours: (cfg.massMentionConfig as any)?.timeoutHours ?? 24,
    massMentionWhitelistRoles: (cfg.massMentionConfig as any)?.whitelistRoles ?? [],
    massMentionWhitelistChannels: (cfg.massMentionConfig as any)?.whitelistChannels ?? [],
    strikes: strikes.map((s: any) => ({ userId: s.userId, count: s.count })),
    watches: watches.map((w: any) => ({ userId: w.userId, emoji: w.emoji, enabled: w.enabled })),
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
  for (const k of [
    'antinukeEnabled', 'antirakeEnabled', 'antiraidEnabled', 'antispamEnabled',
    'antinukeConfig', 'antirakeConfig', 'antiraidConfig', 'antispamConfig',
    'loggingConfig', 'notificationConfig', 'moderationConfig',
    'massMentionEnabled', 'massMentionThreshold', 'massMentionTimeoutHours',
    'massMentionWhitelistRoles', 'massMentionWhitelistChannels',
  ] as const) {
    if (body[k] !== undefined) (allowed as Record<string, unknown>)[k] = body[k];
  }
  await GuildConfig.update(allowed as never, { where: { guildId: params.guildId } });
  await auditAction(g.session.discordId, params.guildId, 'security_config_update', null, { keys: Object.keys(allowed) });
  return NextResponse.json({ ok: true });
}
