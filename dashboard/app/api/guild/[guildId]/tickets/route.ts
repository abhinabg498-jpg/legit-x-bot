export const dynamic = 'force-dynamic';

// language: TypeScript, dashboard — ticket categories + ticket list/stats
import { NextRequest, NextResponse } from 'next/server';
import { guardApi, auditAction, jsonError } from '@/lib/api';
import { getModels } from '@legitx/shared';
import { Op } from 'sequelize';

/** GET: list tickets for the guild, with stats. */
export async function GET(req: NextRequest, { params }: { params: { guildId: string } }) {
  const url = new URL(req.url);
  const view = url.searchParams.get('view'); // tickets | stats
  const g = await guardApi(req, params.guildId);
  if (!g.ok) return g.response;
  const { Ticket, TicketCategory } = getModels();

  if (view === 'stats') {
    const [total, open, closed, rated] = await Promise.all([
      Ticket.count({ where: { guildId: params.guildId } }),
      Ticket.count({ where: { guildId: params.guildId, status: 'open' } }),
      Ticket.count({ where: { guildId: params.guildId, status: 'closed' } }),
      Ticket.findAll({ where: { guildId: params.guildId, feedbackStars: { [Op.ne]: null } as never } }),
    ]);
    const avg = rated.length ? (rated.reduce((a: number, t: any) => a + (t.feedbackStars ?? 0), 0) / rated.length) : null;
    return NextResponse.json({ stats: { total, open, closed, avgRating: avg, ratedCount: rated.length } });
  }

  const status = url.searchParams.get('status');
  const where: Record<string, unknown> = { guildId: params.guildId };
  if (status) where.status = status;
  const tickets = await Ticket.findAll({ where: where as never, order: [['createdAt', 'DESC']], limit: 100 });
  return NextResponse.json({
    tickets: tickets.map((t: any) => ({
      id: t.id, channelId: t.channelId, userId: t.userId, userTag: t.userTag,
      claimerId: t.claimerId, status: t.status, priority: t.priority, subject: t.subject,
      feedbackStars: t.feedbackStars, createdAt: t.createdAt, closedAt: t.closedAt,
    })),
  });
}

/** POST: create a category; PATCH: update; DELETE: remove. */
export async function POST(req: NextRequest, { params }: { params: { guildId: string } }) {
  const body = await req.json().catch(() => null) as Record<string, unknown> | null;
  if (!body?.panelId || !body?.label) return jsonError('panelId and label required', 400);
  const g = await guardApi(req, params.guildId, { mutation: true, body });
  if (!g.ok) return g.response;
  const { TicketCategory } = getModels();
  const cat = await TicketCategory.create({
    panelId: body.panelId as number, guildId: params.guildId,
    label: String(body.label).slice(0, 80),
    description: (body.description as string) ?? null,
    emoji: (body.emoji as string) ?? null,
    categoryId: (body.categoryId as string) ?? null,
    staffRoleIds: (body.staffRoleIds as string[]) ?? [],
    requireModal: (body.requireModal as boolean) ?? false,
    modalQuestions: (body.modalQuestions as unknown[]) ?? [],
    priority: (body.priority as number) ?? 0,
    enabled: true,
  } as never);
  await auditAction(g.session.discordId, params.guildId, 'ticket_category_create', String(body.label));
  return NextResponse.json({ ok: true, category: cat.toJSON() });
}

export async function DELETE(req: NextRequest, { params }: { params: { guildId: string } }) {
  const body = await req.json().catch(() => null) as { id?: number } | null;
  if (!body?.id) return jsonError('id required', 400);
  const g = await guardApi(req, params.guildId, { mutation: true, body });
  if (!g.ok) return g.response;
  const { TicketCategory } = getModels();
  await TicketCategory.destroy({ where: { id: body.id, guildId: params.guildId } });
  await auditAction(g.session.discordId, params.guildId, 'ticket_category_delete', String(body.id));
  return NextResponse.json({ ok: true });
}
