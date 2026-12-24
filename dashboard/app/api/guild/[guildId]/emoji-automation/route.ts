export const dynamic = 'force-dynamic';

// language: TypeScript, dashboard — emoji automation API
// NOTE: API keys never exposed. Emoji automation config is guild-scoped.
import { NextRequest, NextResponse } from 'next/server';
import { guardApi, auditAction, jsonError } from '@/lib/api';
import { getModels } from '@legitx/shared';

export async function GET(req: NextRequest, { params }: { params: { guildId: string } }) {
  const g = await guardApi(req, params.guildId);
  if (!g.ok) return g.response;
  const { EmojiAutomation } = getModels();
  const rules = await EmojiAutomation.findAll({ where: { guildId: params.guildId } });
  return NextResponse.json({
    rules: rules.map((r: any) => ({
      id: r.id, userId: r.userId, emoji1: r.emoji1, emoji2: r.emoji2, emoji3: r.emoji3,
      enabled: r.enabled, cooldownSec: r.cooldownSec,
    })),
  });
}

export async function POST(req: NextRequest, { params }: { params: { guildId: string } }) {
  const body = await req.json().catch(() => null) as {
    userId?: string; emoji1?: string; emoji2?: string; emoji3?: string;
    enabled?: boolean; cooldownSec?: number;
  } | null;
  if (!body?.userId || !/^\d{15,21}$/.test(body.userId)) return jsonError('valid userId required', 400);
  const g = await guardApi(req, params.guildId, { mutation: true, body });
  if (!g.ok) return g.response;
  const { EmojiAutomation } = getModels();
  const [rule] = await EmojiAutomation.upsert({
    guildId: params.guildId, userId: body.userId,
    emoji1: body.emoji1 ?? null, emoji2: body.emoji2 ?? null, emoji3: body.emoji3 ?? null,
    enabled: body.enabled ?? true, cooldownSec: body.cooldownSec ?? 5,
  } as never);
  await auditAction(g.session.discordId, params.guildId, 'emoji_automation_update', body.userId);
  return NextResponse.json({ ok: true, id: (rule as unknown as { id: number }).id });
}

export async function DELETE(req: NextRequest, { params }: { params: { guildId: string } }) {
  const body = await req.json().catch(() => null) as { userId?: string } | null;
  if (!body?.userId) return jsonError('userId required', 400);
  const g = await guardApi(req, params.guildId, { mutation: true, body });
  if (!g.ok) return g.response;
  const { EmojiAutomation } = getModels();
  await EmojiAutomation.destroy({ where: { guildId: params.guildId, userId: body.userId } });
  await auditAction(g.session.discordId, params.guildId, 'emoji_automation_delete', body.userId);
  return NextResponse.json({ ok: true });
}
