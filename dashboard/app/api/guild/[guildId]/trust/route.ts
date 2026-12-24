export const dynamic = 'force-dynamic';

// language: TypeScript, dashboard — trusted users/bots/roles API
import { NextRequest, NextResponse } from 'next/server';
import { guardApi, auditAction, jsonError } from '@/lib/api';
import { getModels } from '@legitx/shared';

export async function GET(req: NextRequest, { params }: { params: { guildId: string } }) {
  const g = await guardApi(req, params.guildId);
  if (!g.ok) return g.response;
  const { TrustedUser, TrustedBot, WhitelistedRole } = getModels();
  const [users, bots, roles] = await Promise.all([
    TrustedUser.findAll({ where: { guildId: params.guildId } }),
    TrustedBot.findAll({ where: { guildId: params.guildId } }),
    WhitelistedRole.findAll({ where: { guildId: params.guildId } }),
  ]);
  return NextResponse.json({
    users: users.map((u: any) => ({ userId: u.userId, addedBy: u.addedBy, note: u.note, at: u.createdAt })),
    bots: bots.map((b: any) => ({ botId: b.botId, addedBy: b.addedBy, at: b.createdAt })),
    roles: roles.map((r: any) => ({ roleId: r.roleId, addedBy: r.addedBy, at: r.createdAt })),
  });
}

export async function POST(req: NextRequest, { params }: { params: { guildId: string } }) {
  const body = await req.json().catch(() => null) as { type?: string; id?: string; note?: string } | null;
  if (!body?.type || !body?.id) return jsonError('type and id required', 400);
  if (!/^\d{15,21}$/.test(body.id)) return jsonError('invalid Discord ID', 400);
  const g = await guardApi(req, params.guildId, { mutation: true, body });
  if (!g.ok) return g.response;
  const { TrustedUser, TrustedBot, WhitelistedRole } = getModels();
  if (body.type === 'user') {
    await TrustedUser.findOrCreate({ where: { guildId: params.guildId, userId: body.id }, defaults: { addedBy: g.session.discordId, note: body.note ?? null } });
  } else if (body.type === 'bot') {
    await TrustedBot.findOrCreate({ where: { guildId: params.guildId, botId: body.id }, defaults: { addedBy: g.session.discordId } });
  } else if (body.type === 'role') {
    await WhitelistedRole.findOrCreate({ where: { guildId: params.guildId, roleId: body.id }, defaults: { addedBy: g.session.discordId } });
  } else return jsonError('type must be user|bot|role', 400);
  await auditAction(g.session.discordId, params.guildId, `trust_add_${body.type}`, body.id);
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: NextRequest, { params }: { params: { guildId: string } }) {
  const body = await req.json().catch(() => null) as { type?: string; id?: string } | null;
  if (!body?.type || !body?.id) return jsonError('type and id required', 400);
  const g = await guardApi(req, params.guildId, { mutation: true, body });
  if (!g.ok) return g.response;
  const { TrustedUser, TrustedBot, WhitelistedRole } = getModels();
  if (body.type === 'user') await TrustedUser.destroy({ where: { guildId: params.guildId, userId: body.id } });
  else if (body.type === 'bot') await TrustedBot.destroy({ where: { guildId: params.guildId, botId: body.id } });
  else if (body.type === 'role') await WhitelistedRole.destroy({ where: { guildId: params.guildId, roleId: body.id } });
  else return jsonError('type must be user|bot|role', 400);
  await auditAction(g.session.discordId, params.guildId, `trust_remove_${body.type}`, body.id);
  return NextResponse.json({ ok: true });
}
