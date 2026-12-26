// language: TypeScript, bot: SECURE AIM X — AI security intelligence
// Analyzes security events, classifies risk, produces natural-language
// reports. Advisory only — never executes actions.
import { Client } from 'discord.js';
import { createLogger, getModels, AiProvider, loadAiConfig, securitySystemPrompt } from '@legitx/shared';
import { Op } from 'sequelize';

const log = createLogger('ai-security');

export interface AiAnalysis {
  riskLevel: 'low' | 'medium' | 'high' | 'critical';
  pattern: string;
  explanation: string;
  recommendations: string[];
  priority: number; // 1-10
}

/** Analyze a batch of recent security events for a guild. Returns null if AI unavailable. */
export async function analyzeEvents(client: Client, guildId: string, eventIds?: number[]): Promise<AiAnalysis | null> {
  const cfg = await loadAiConfig(guildId);
  if (!cfg) return null;

  const { SecurityEvent } = getModels();
  const where: Record<string, unknown> = { guildId };
  const events = await SecurityEvent.findAll({
    where,
    order: [['createdAt', 'DESC']],
    limit: 40,
  });
  if (!events.length) return null;

  const data = events.map((e: any) => ({
    type: e.type, severity: e.severity, actor: e.actorId,
    riskScore: e.riskScore, action: e.actionTaken,
    time: e.createdAt, details: e.details,
  }));

  const provider = new AiProvider(
    { ...cfg, model: cfg.model, temperature: 0.2 },
    'secure-aim-x', guildId,
  );

  const result = await provider.chat(
    [
      { role: 'system', content: securitySystemPrompt() },
      { role: 'user', content: `Analyze these recent security events from a Discord guild. Respond ONLY with JSON matching: {"riskLevel":"low|medium|high|critical","pattern":"string","explanation":"string","recommendations":["..."],"priority":1-10}\n\nEvents:\n${JSON.stringify(data, null, 2).slice(0, 6000)}` },
    ],
    { json: true, maxTokens: 800 },
  );

  if (!result.ok) {
    log.warn('ai analysis failed', { error: result.error });
    return null;
  }

  try {
    const parsed = JSON.parse(result.content) as AiAnalysis;
    // Attach analysis to events
    for (const e of events.slice(0, 10)) {
      await e.update({ aiAnalysis: parsed as unknown as Record<string, unknown> }).catch(() => null);
    }
    return parsed;
  } catch (e) {
    log.warn('ai response parse failed', { error: String(e), raw: result.content.slice(0, 200) });
    return null;
  }
}

/** Generate a human-readable security report for /security report. */
export async function generateSecurityReport(client: Client, guildId: string): Promise<string | null> {
  const cfg = await loadAiConfig(guildId);
  if (!cfg) return null;
  const { SecurityEvent, SecurityIncident } = getModels();
  const since = new Date(Date.now() - 7 * 24 * 3600_000);
  const [events, incidents] = await Promise.all([
    SecurityEvent.count({ where: { guildId } }),
    SecurityIncident.count({ where: { guildId, createdAt: { [Op.gte]: since } } }),
  ]);
  const recentIncidents = await SecurityIncident.findAll({ where: { guildId }, order: [['createdAt', 'DESC']], limit: 10 });

  const provider = new AiProvider({ ...cfg, temperature: 0.4 }, 'secure-aim-x', guildId);
  const result = await provider.chat([
    { role: 'system', content: securitySystemPrompt() },
    { role: 'user', content: `Write a concise security report (markdown, max 300 words) for a Discord guild.\nTotal events (all time): ${events}\nIncidents last 7 days: ${incidents}\nRecent incidents: ${JSON.stringify(recentIncidents.map((i: any) => ({ kind: i.kind, severity: i.severity, summary: i.summary, when: i.createdAt })))}` },
  ], { maxTokens: 600 });
  return result.ok ? result.content : null;
}
