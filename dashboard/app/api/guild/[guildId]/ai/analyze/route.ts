export const dynamic = 'force-dynamic';

// language: TypeScript, dashboard — AI analysis trigger (self-contained, no bot imports)
import { NextRequest, NextResponse } from 'next/server';
import { guardApi, jsonError } from '@/lib/api';
import { getModels, AiProvider, loadAiConfig, securitySystemPrompt } from '@legitx/shared';
import { Op } from 'sequelize';

/** POST: run an AI analysis for the guild. */
export async function POST(req: NextRequest, { params }: { params: { guildId: string } }) {
  const g = await guardApi(req, params.guildId, { mutation: true, body: {} });
  if (!g.ok) return g.response;

  const cfg = await loadAiConfig(params.guildId);
  if (!cfg) return jsonError('AI analysis unavailable — configure an AI provider first', 503);

  const { SecurityEvent } = getModels();
  const events: any[] = await SecurityEvent.findAll({
    where: { guildId: params.guildId, createdAt: { [Op.gte]: new Date(Date.now() - 7 * 86400_000) } as never },
    order: [['createdAt', 'DESC']],
    limit: 40,
  });
  if (!events.length) return NextResponse.json({ analysis: null, note: 'No security events in the last 7 days.' });

  const data = events.map((e: any) => ({
    type: e.type, severity: e.severity, actor: e.actorId,
    riskScore: e.riskScore, action: e.actionTaken,
    time: e.createdAt, details: e.details,
  }));

  const provider = new AiProvider({ ...cfg, model: cfg.model, temperature: 0.2 }, 'secure-aim-x', params.guildId);
  const res = await provider.chat([
    { role: 'system', content: securitySystemPrompt() },
    { role: 'user', content: `Analyze these security events from Discord guild ${params.guildId} and produce a JSON analysis with keys: riskLevel (low|medium|high|critical), pattern, explanation, recommendations (array of strings), priority (1-10).\n\nEvents:\n${JSON.stringify(data, null, 2).slice(0, 8000)}` },
  ]);
  if (!res.ok || !res.content) return jsonError('AI request failed — check provider config and key', 502);

  let analysis: unknown = res.content;
  try { analysis = JSON.parse(res.content.replace(/```json|```/g, '').trim()); } catch { /* raw text fallback */ }
  return NextResponse.json({ analysis });
}
