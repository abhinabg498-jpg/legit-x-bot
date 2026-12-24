export const dynamic = 'force-dynamic';

// language: TypeScript, dashboard — AI configuration API
// SECURITY: API keys are write-only. GET never returns them — only
// masked previews. Keys stored encrypted (AES-256-GCM) at rest.
import { NextRequest, NextResponse } from 'next/server';
import { guardApi, auditAction, jsonError } from '@/lib/api';
import { getModels, encryptSecret, decryptSecret, maskSecret } from '@legitx/shared';

export async function GET(req: NextRequest, { params }: { params: { guildId: string } }) {
  const g = await guardApi(req, params.guildId);
  if (!g.ok) return g.response;
  const { AiConfig } = getModels();
  const cfg = await AiConfig.findOne({ where: { guildId: params.guildId } });
  if (!cfg) return NextResponse.json({ configured: false });
  const hasKey = !!cfg.apiKeyEnc && !!decryptSecret(cfg.apiKeyEnc);
  const hasFallback = !!cfg.fallbackApiKeyEnc && !!decryptSecret(cfg.fallbackApiKeyEnc);
  return NextResponse.json({
    configured: true,
    provider: cfg.provider,
    baseUrl: cfg.baseUrl,
    model: cfg.model,
    hasApiKey: hasKey,
    apiKeyPreview: hasKey ? maskSecret(decryptSecret(cfg.apiKeyEnc!)!) : null,
    hasFallback: hasFallback,
    fallbackBaseUrl: cfg.fallbackBaseUrl,
    maxContextMessages: cfg.maxContextMessages,
    requestsPerMinute: cfg.requestsPerMinute,
    analysisIntensity: cfg.analysisIntensity,
    alertChannelId: cfg.alertChannelId,
    temperature: cfg.temperature,
    systemPrompt: cfg.systemPrompt,
    enabled: cfg.enabled,
  });
}

export async function PATCH(req: NextRequest, { params }: { params: { guildId: string } }) {
  const body = await req.json().catch(() => null) as Record<string, unknown> | null;
  if (!body) return jsonError('Invalid JSON', 400);
  const g = await guardApi(req, params.guildId, { mutation: true, body });
  if (!g.ok) return g.response;
  const { AiConfig } = getModels();

  const updates: Record<string, unknown> = {};
  const safeStrings = ['baseUrl', 'fallbackBaseUrl', 'model', 'analysisIntensity', 'alertChannelId', 'systemPrompt'] as const;
  for (const k of safeStrings) if (body[k] !== undefined) updates[k] = body[k];
  for (const k of ['maxContextMessages', 'requestsPerMinute', 'temperature', 'enabled'] as const) {
    if (body[k] !== undefined) updates[k] = body[k];
  }
  // write-only secrets
  if (typeof body.apiKey === 'string' && body.apiKey.length > 8) updates.apiKeyEnc = encryptSecret(body.apiKey);
  if (typeof body.fallbackApiKey === 'string' && body.fallbackApiKey.length > 8) updates.fallbackApiKeyEnc = encryptSecret(body.fallbackApiKey);

  await AiConfig.upsert({ guildId: params.guildId, ...updates } as never);
  await auditAction(g.session.discordId, params.guildId, 'ai_config_update', null, { keys: Object.keys(updates).filter((k) => !k.includes('Key')) });
  return NextResponse.json({ ok: true });
}
