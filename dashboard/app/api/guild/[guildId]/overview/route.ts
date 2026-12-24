export const dynamic = 'force-dynamic';

// language: TypeScript, dashboard — guild overview (real data)
import { NextResponse } from 'next/server';
import { guardApi, jsonError } from '@/lib/api';
import { getModels } from '@legitx/shared';
import { Op } from 'sequelize';

export async function GET(req: Request, { params }: { params: { guildId: string } }) {
  const guildId = params.guildId;
  if (!guildId) return jsonError('guildId required', 400);
  const g = await guardApi(req, guildId);
  if (!g.ok) return g.response;

  const { Guild, GuildConfig, SecurityEvent, SecurityIncident, Ticket, ModerationCase, AiUsage } = getModels();
  const [guild, cfg] = await Promise.all([
    Guild.findOne({ where: { guildId } }),
    GuildConfig.findOne({ where: { guildId } }),
  ]);
  if (!guild) return jsonError('Bot not in this guild yet — invite it first', 404);

  const day24 = new Date(Date.now() - 24 * 3600_000);
  const week = new Date(Date.now() - 7 * 24 * 3600_000);

  const [events24, incidentsWeek, openIncidents, openTickets, recentEvents, recentMods, aiCalls] = await Promise.all([
    SecurityEvent.count({ where: { guildId, createdAt: { [Op.gte]: day24 } as never } }),
    SecurityIncident.count({ where: { guildId, createdAt: { [Op.gte]: week } as never } }),
    SecurityIncident.count({ where: { guildId, status: 'open' } }),
    Ticket.count({ where: { guildId, status: 'open' } }),
    SecurityEvent.findAll({ where: { guildId }, order: [['createdAt', 'DESC']], limit: 15 }),
    ModerationCase.findAll({ where: { guildId }, order: [['createdAt', 'DESC']], limit: 10 }),
    AiUsage.count({ where: { guildId, createdAt: { [Op.gte]: week } } as never }),
  ]);

  return NextResponse.json({
    guild: {
      id: guild.guildId, name: guild.name, memberCount: guild.memberCount,
      protectionScore: guild.protectionScore, iconUrl: guild.iconUrl,
    },
    modules: {
      antinuke: cfg?.antinukeEnabled ?? false,
      antiraid: cfg?.antiraidEnabled ?? false,
      antispam: cfg?.antispamEnabled ?? false,
    },
    stats: {
      events24h: events24, incidents7d: incidentsWeek, openIncidents,
      openTickets, moderationActions: recentMods.length, aiCalls7d: aiCalls,
    },
    recentEvents: recentEvents.map((e: any) => ({
      id: e.id, type: e.type, severity: e.severity, actor: e.actorId,
      risk: e.riskScore, action: e.actionTaken, at: e.createdAt,
    })),
    recentModActions: recentMods.map((m: any) => ({
      id: m.id, action: m.action, user: m.userTag ?? m.userId, mod: m.moderatorId,
      reason: m.reason, at: m.createdAt,
    })),
  });
}
