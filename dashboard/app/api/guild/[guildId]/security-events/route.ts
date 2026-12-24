export const dynamic = 'force-dynamic';

// language: TypeScript, dashboard — security events & incidents API
import { NextRequest, NextResponse } from 'next/server';
import { guardApi, jsonError } from '@/lib/api';
import { getModels } from '@legitx/shared';
import { Op } from 'sequelize';

export async function GET(req: NextRequest, { params }: { params: { guildId: string } }) {
  const url = new URL(req.url);
  const type = url.searchParams.get('type'); // events | incidents
  const limit = Math.min(100, parseInt(url.searchParams.get('limit') ?? '50', 10));
  const g = await guardApi(req, params.guildId);
  if (!g.ok) return g.response;
  const { SecurityEvent, SecurityIncident } = getModels();

  if (type === 'incidents') {
    const incidents = await SecurityIncident.findAll({
      where: { guildId: params.guildId }, order: [['createdAt', 'DESC']], limit,
    });
    return NextResponse.json({
      incidents: incidents.map((i: any) => ({
        id: i.id, kind: i.kind, severity: i.severity, status: i.status,
        actorId: i.actorId, summary: i.summary, timeline: i.timeline,
        aiReport: i.aiReport, createdAt: i.createdAt, resolvedAt: i.resolvedAt,
      })),
    });
  }
  const events = await SecurityEvent.findAll({
    where: { guildId: params.guildId }, order: [['createdAt', 'DESC']], limit,
  });
  return NextResponse.json({
    events: events.map((e: any) => ({
      id: e.id, type: e.event, severity: e.severity, actorId: e.actorId, actorTag: e.actorTag,
      targetType: e.targetType, targetId: e.targetId, details: e.details,
      riskScore: e.riskScore, actionTaken: e.actionTaken, aiAnalysis: e.aiAnalysis, createdAt: e.createdAt,
    })),
  });
}

/** Resolve an incident. */
export async function PATCH(req: NextRequest, { params }: { params: { guildId: string } }) {
  const body = await req.json().catch(() => null) as { incidentId?: number; status?: string } | null;
  if (!body?.incidentId || !body?.status) return jsonError('incidentId and status required', 400);
  if (!['open', 'mitigated', 'resolved', 'false_positive'].includes(body.status)) return jsonError('invalid status', 400);
  const g = await guardApi(req, params.guildId, { mutation: true, body });
  if (!g.ok) return g.response;
  const { SecurityIncident } = getModels();
  const inc = await SecurityIncident.findOne({ where: { id: body.incidentId, guildId: params.guildId } });
  if (!inc) return jsonError('not found', 404);
  await inc.update({ status: body.status, resolvedBy: g.session.discordId, resolvedAt: body.status === 'resolved' ? new Date() : null });
  return NextResponse.json({ ok: true });
}
