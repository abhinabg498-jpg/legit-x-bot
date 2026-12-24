export const dynamic = 'force-dynamic';

// language: TypeScript, dashboard — anti-nuke rules API (per-event thresholds/punishments)
import { NextRequest, NextResponse } from 'next/server';
import { guardApi, auditAction, jsonError } from '@/lib/api';
import { getModels } from '@legitx/shared';

// Mirrors MONITORED_EVENTS / DEFAULT_THRESHOLDS in apps/secure-aim-x/src/security/antinuke.ts.
const DEFAULTS: Record<string, { threshold: number; windowSec: number; punishment: string; severity: string }> = {
  channel_delete: { threshold: 2, windowSec: 10, punishment: 'strip_roles', severity: 'high' },
  channel_create: { threshold: 5, windowSec: 10, punishment: 'strip_roles', severity: 'medium' },
  category_delete: { threshold: 2, windowSec: 10, punishment: 'strip_roles', severity: 'high' },
  role_delete: { threshold: 2, windowSec: 10, punishment: 'strip_roles', severity: 'high' },
  role_create: { threshold: 5, windowSec: 10, punishment: 'strip_roles', severity: 'medium' },
  role_update: { threshold: 4, windowSec: 10, punishment: 'strip_roles', severity: 'medium' },
  permission_update: { threshold: 3, windowSec: 10, punishment: 'strip_roles', severity: 'high' },
  admin_grant: { threshold: 1, windowSec: 10, punishment: 'strip_roles', severity: 'critical' },
  webhook_create: { threshold: 3, windowSec: 10, punishment: 'strip_roles', severity: 'high' },
  webhook_delete: { threshold: 3, windowSec: 10, punishment: 'strip_roles', severity: 'medium' },
  webhook_update: { threshold: 3, windowSec: 10, punishment: 'strip_roles', severity: 'medium' },
  bot_add: { threshold: 1, windowSec: 10, punishment: 'kick', severity: 'critical' },
  ban_add: { threshold: 4, windowSec: 10, punishment: 'strip_roles', severity: 'critical' },
  kick_add: { threshold: 4, windowSec: 10, punishment: 'strip_roles', severity: 'high' },
  prune_add: { threshold: 1, windowSec: 10, punishment: 'strip_roles', severity: 'critical' },
  guild_update: { threshold: 3, windowSec: 30, punishment: 'strip_roles', severity: 'high' },
  vanity_update: { threshold: 1, windowSec: 30, punishment: 'strip_roles', severity: 'high' },
  integration_create: { threshold: 2, windowSec: 30, punishment: 'strip_roles', severity: 'high' },
  integration_delete: { threshold: 2, windowSec: 30, punishment: 'strip_roles', severity: 'medium' },
  emoji_delete: { threshold: 6, windowSec: 10, punishment: 'strip_roles', severity: 'medium' },
  sticker_delete: { threshold: 6, windowSec: 10, punishment: 'strip_roles', severity: 'medium' },
};
const PUNISHMENTS = ['none', 'strip_roles', 'timeout', 'kick', 'ban'];

export async function GET(req: NextRequest, { params }: { params: { guildId: string } }) {
  const g = await guardApi(req, params.guildId);
  if (!g.ok) return g.response;
  const { AntinukeRule } = getModels();
  const rows = await AntinukeRule.findAll({ where: { guildId: params.guildId } });
  const byEvent = new Map(rows.map((r: any) => [r.event as string, r]));
  const rules = Object.entries(DEFAULTS).map(([event, d]) => {
    const r: any = byEvent.get(event);
    return {
      event,
      severity: d.severity,
      threshold: r?.threshold ?? d.threshold,
      windowSec: r?.windowSec ?? d.windowSec,
      punishment: r?.punishment ?? d.punishment,
      enabled: r ? r.enabled : true,
      notifyChannelId: r?.notifyChannelId ?? null,
      customized: !!r,
    };
  });
  return NextResponse.json({ rules, punishments: PUNISHMENTS });
}

export async function PATCH(req: NextRequest, { params }: { params: { guildId: string } }) {
  const body = await req.json().catch(() => null) as {
    event?: string; threshold?: number; windowSec?: number;
    punishment?: string; enabled?: boolean; notifyChannelId?: string | null;
  } | null;
  if (!body?.event || !(body.event in DEFAULTS)) return jsonError('valid event required', 400);
  const g = await guardApi(req, params.guildId, { mutation: true, body });
  if (!g.ok) return g.response;

  const def = DEFAULTS[body.event]!;
  const threshold = Number.isInteger(body.threshold) ? Math.min(50, Math.max(1, body.threshold!)) : def.threshold;
  const windowSec = Number.isInteger(body.windowSec) ? Math.min(600, Math.max(1, body.windowSec!)) : def.windowSec;
  const punishment = body.punishment && PUNISHMENTS.includes(body.punishment) ? body.punishment : def.punishment;
  const enabled = typeof body.enabled === 'boolean' ? body.enabled : true;
  const notifyChannelId = typeof body.notifyChannelId === 'string' && /^\d{15,21}$/.test(body.notifyChannelId)
    ? body.notifyChannelId : null;

  const { AntinukeRule } = getModels();
  await AntinukeRule.upsert({
    guildId: params.guildId, event: body.event, threshold, windowSec, punishment, enabled, notifyChannelId,
  } as never);
  await auditAction(g.session.discordId, params.guildId, 'antinuke_rule_update', body.event, { threshold, windowSec, punishment, enabled });
  return NextResponse.json({ ok: true });
}
