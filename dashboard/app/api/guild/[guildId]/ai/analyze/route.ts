// language: TypeScript, dashboard — AI analysis trigger + account settings
import { NextRequest, NextResponse } from 'next/server';
import { guardApi, jsonError } from '@/lib/api';
import { analyzeEvents } from '@/app/../../apps/secure-aim-x/src/security/ai';

/** POST: run an AI analysis for the guild. */
export async function POST(req: NextRequest, { params }: { params: { guildId: string } }) {
  const g = await guardApi(req, params.guildId, { mutation: true, body: {} });
  if (!g.ok) return g.response;
  const analysis = await analyzeEvents(null as never, params.guildId);
  if (!analysis) return jsonError('AI analysis unavailable — configure an AI provider first', 503);
  return NextResponse.json({ analysis });
}
