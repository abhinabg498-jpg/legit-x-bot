export const dynamic = 'force-dynamic';

// language: TypeScript, dashboard — ticket panels API (builder + list)
import { NextRequest, NextResponse } from 'next/server';
import { guardApi, auditAction, jsonError } from '@/lib/api';
import { getModels } from '@legitx/shared';

export async function GET(req: NextRequest, { params }: { params: { guildId: string } }) {
  const g = await guardApi(req, params.guildId);
  if (!g.ok) return g.response;
  const { TicketPanel, TicketCategory, Ticket } = getModels();
  const panels = await TicketPanel.findAll({ where: { guildId: params.guildId } });
  const result = [];
  for (const p of panels) {
    const [categories, openCount] = await Promise.all([
      TicketCategory.findAll({ where: { panelId: p.id }, order: [['priority', 'ASC']] }),
      Ticket.count({ where: { panelId: p.id, status: 'open' } }),
    ]);
    result.push({
      ...p.toJSON(),
      categories: categories.map((c: any) => c.toJSON()),
      openTickets: openCount,
    });
  }
  return NextResponse.json({ panels: result });
}

export async function POST(req: NextRequest, { params }: { params: { guildId: string } }) {
  const body = await req.json().catch(() => null) as Record<string, unknown> | null;
  if (!body) return jsonError('Invalid JSON', 400);
  const g = await guardApi(req, params.guildId, { mutation: true, body });
  if (!g.ok) return g.response;
  const { TicketPanel } = getModels();

  // sanitize inputs
  const name = String(body.name ?? '').slice(0, 80);
  if (!name) return jsonError('name required', 400);
  if (body.color && !/^#[0-9a-fA-F]{6}$/.test(String(body.color))) return jsonError('color must be hex', 400);
  for (const key of ['headerImageUrl', 'thumbnailUrl']) {
    if (body[key] && !/^https:\/\//.test(String(body[key]))) return jsonError(`${key} must be https URL`, 400);
  }

  const panel = await TicketPanel.create({
    guildId: params.guildId, name,
    title: (body.title as string) ?? 'Support Tickets',
    description: (body.description as string) ?? null,
    color: (body.color as string) ?? '#E31B2F',
    headerImageUrl: (body.headerImageUrl as string) ?? null,
    thumbnailUrl: (body.thumbnailUrl as string) ?? null,
    footerText: (body.footerText as string) ?? null,
    useDropdown: (body.useDropdown as boolean) ?? false,
    buttonStyle: (body.buttonStyle as string) ?? 'Primary',
    buttonLabel: (body.buttonLabel as string) ?? 'Open Ticket',
    ticketChannelPrefix: (body.ticketChannelPrefix as string) ?? 'ticket',
    welcomeMessage: (body.welcomeMessage as string) ?? null,
    staffRoleIds: (body.staffRoleIds as string[]) ?? [],
    maxOpenPerUser: (body.maxOpenPerUser as number) ?? 1,
    autoCloseHours: (body.autoCloseHours as number) ?? 48,
    enabled: true,
  } as never);
  await auditAction(g.session.discordId, params.guildId, 'ticket_panel_create', name);
  return NextResponse.json({ ok: true, panel: panel.toJSON() });
}

export async function PATCH(req: NextRequest, { params }: { params: { guildId: string } }) {
  const body = await req.json().catch(() => null) as { id?: number } & Record<string, unknown> | null;
  if (!body?.id) return jsonError('panel id required', 400);
  const g = await guardApi(req, params.guildId, { mutation: true, body });
  if (!g.ok) return g.response;
  const { TicketPanel } = getModels();
  const panel = await TicketPanel.findOne({ where: { id: body.id, guildId: params.guildId } });
  if (!panel) return jsonError('not found', 404);
  const allowed = ['title', 'description', 'color', 'headerImageUrl', 'thumbnailUrl', 'footerText', 'useDropdown', 'buttonStyle', 'buttonLabel', 'buttonEmoji', 'ticketChannelPrefix', 'welcomeMessage', 'staffRoleIds', 'maxOpenPerUser', 'autoCloseHours', 'enabled'];
  const updates: Record<string, unknown> = {};
  for (const k of allowed) if (body[k] !== undefined) updates[k] = body[k];
  await panel.update(updates as never);
  await auditAction(g.session.discordId, params.guildId, 'ticket_panel_update', String(body.id), { keys: Object.keys(updates) });
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: NextRequest, { params }: { params: { guildId: string } }) {
  const body = await req.json().catch(() => null) as { id?: number } | null;
  if (!body?.id) return jsonError('panel id required', 400);
  const g = await guardApi(req, params.guildId, { mutation: true, body });
  if (!g.ok) return g.response;
  const { TicketPanel, TicketCategory } = getModels();
  await TicketCategory.destroy({ where: { panelId: body.id } });
  await TicketPanel.destroy({ where: { id: body.id, guildId: params.guildId } });
  await auditAction(g.session.discordId, params.guildId, 'ticket_panel_delete', String(body.id));
  return NextResponse.json({ ok: true });
}
