// language: TypeScript, bot: SECURE AIM X — AI threat classification engine
// Architecture: heuristic pre-filter (cheap, deterministic) → AI classifier
// (advisory structured output) → deterministic policy gate (decides whether
// any action is allowed). AI NEVER executes actions and NEVER triggers
// kick/ban. High-impact actions are impossible from an AI result alone.
import { type Client, Events, type Message } from 'discord.js';
import { createHash } from 'node:crypto';
import { createLogger, getModels, AiProvider, loadAiConfig, rateLimit } from '@legitx/shared';

const log = createLogger('threat-engine');

export type RiskLevel = 'safe' | 'low' | 'medium' | 'high' | 'critical';
export const RISK_LEVELS: RiskLevel[] = ['safe', 'low', 'medium', 'high', 'critical'];

export interface ThreatAnalysis {
  category: string;              // e.g. phishing, scam, impersonation, spam, raid, social_engineering, none
  riskLevel: RiskLevel;
  riskScore: number;             // 0-100
  confidence: number;            // 0-1
  explanation: string;
  evidence: string[];
  recommendedAction: 'ignore' | 'log' | 'warn' | 'delete' | 'timeout' | 'review';
  requiresHumanReview: boolean;
}

export interface AiPolicySettings {
  aiEnabled?: boolean;
  autoDelete?: boolean;       // default true, only high/critical with high confidence
  autoTimeout?: boolean;      // default false — opt-in only
  minConfidenceToAct?: number; // default 0.85
  reviewThreshold?: number;    // default 0.6
}

export type PolicyAction = 'ignore' | 'log' | 'review' | 'delete_warn' | 'delete_timeout';

export interface PolicyDecision {
  action: PolicyAction;
  requiresHumanReview: boolean;
  reason: string;
}

// ---------------------------------------------------------------------------
// 1. Heuristic pre-filter — only suspicious messages reach the AI
// ---------------------------------------------------------------------------
const SHORTENERS = /(?:bit\.ly|tinyurl\.com|t\.co|goo\.gl|is\.gd|rb\.gy|cut\.ly|cutt\.ly|shorturl\.at|tiny\.cc|rebrand\.ly)/i;
const SUSPICIOUS_TLD = /https?:\/\/[^\s/]*\.(?:ru|xyz|top|gq|tk|ml|cf|click|link|live|buzz|icu|rest|cyou|sbs)\b/i;
const SCAM_WORDS = /\b(?:free\s+nitro|nitro\s+gift|airdrop|claim\s+your|verify\s+your\s+account|account\s+(?:suspended|locked)|steam\s*gift|gift\s+card|double\s+your|crypto\s+giveaway|seed\s+phrase|connect\s+wallet|screening\s+check)\b/i;
const URL_RE = /https?:\/\/[^\s]+/gi;
const INVITE_RE = /(?:discord\.gg|discord(?:app)?\.com\/invite)\/[a-z0-9-]+/i;
const ROLE_MENTION_RE = /<@&\d+>/g;

export interface HeuristicResult { score: number; signals: string[]; }

export function heuristicSuspicion(content: string, meta: { accountAgeDays?: number; mentionCount?: number } = {}): HeuristicResult {
  const signals: string[] = [];
  let score = 0;
  const urls = content.match(URL_RE) ?? [];
  if (urls.length > 0) { score += 12; signals.push('contains_url'); }
  if (SHORTENERS.test(content)) { score += 22; signals.push('url_shortener'); }
  if (SUSPICIOUS_TLD.test(content)) { score += 16; signals.push('suspicious_tld'); }
  if (INVITE_RE.test(content)) { score += 18; signals.push('discord_invite'); }
  if (SCAM_WORDS.test(content)) { score += 28; signals.push('scam_keywords'); }
  if (/@everyone|@here/.test(content)) { score += 22; signals.push('mass_ping'); }
  if ((content.match(ROLE_MENTION_RE) ?? []).length >= 3 || (meta.mentionCount ?? 0) >= 5) { score += 18; signals.push('mass_mentions'); }
  if (content.length > 0 && content === content.toUpperCase() && content.length >= 20) { score += 6; signals.push('all_caps'); }
  if ((meta.accountAgeDays ?? 999) < 7) { score += 14; signals.push('young_account'); }
  if (/(?:https?:\/\/[^\s]+){3,}/i.test(content)) { score += 12; signals.push('many_links'); }
  return { score: Math.min(100, score), signals };
}

// ---------------------------------------------------------------------------
// 2. AI classifier — structured JSON, validated, cached, rate-limited
// ---------------------------------------------------------------------------
interface CacheEntry { analysis: ThreatAnalysis; ts: number; }
const cache = new Map<string, CacheEntry>();
const CACHE_TTL_MS = 10 * 60_000;
const CACHE_MAX = 500;

function cacheKey(content: string): string {
  return createHash('sha256').update(content.trim().toLowerCase()).digest('hex');
}

/** Validate/normalize raw model JSON into ThreatAnalysis. Returns null on invalid shape. */
export function normalizeAnalysis(raw: unknown): ThreatAnalysis | null {
  if (!raw || typeof raw !== 'object') return null;
  const o = raw as Record<string, unknown>;
  const level = String(o.riskLevel ?? '').toLowerCase();
  if (!RISK_LEVELS.includes(level as RiskLevel)) return null;
  const conf = Number(o.confidence);
  if (!Number.isFinite(conf)) return null;
  const score = Math.max(0, Math.min(100, Number(o.riskScore) || 0));
  const action = String(o.recommendedAction ?? 'review').toLowerCase();
  const allowed = ['ignore', 'log', 'warn', 'delete', 'timeout', 'review'];
  return {
    category: String(o.category ?? 'none').slice(0, 48),
    riskLevel: level as RiskLevel,
    riskScore: Math.round(score),
    confidence: Math.max(0, Math.min(1, conf)),
    explanation: String(o.explanation ?? '').slice(0, 600),
    evidence: Array.isArray(o.evidence) ? o.evidence.slice(0, 8).map((e) => String(e).slice(0, 200)) : [],
    recommendedAction: (allowed.includes(action) ? action : 'review') as ThreatAnalysis['recommendedAction'],
    requiresHumanReview: o.requiresHumanReview === true || level === 'high' || level === 'critical',
  };
}

export interface ClassifyInput {
  content: string;
  guildId: string;
  accountAgeDays?: number;
  channelId?: string;
}

/** Advisory AI classification. Returns null on any failure (bot stays deterministic). */
export async function classifyMessage(input: ClassifyInput): Promise<ThreatAnalysis | null> {
  const key = cacheKey(input.content);
  const hit = cache.get(key);
  if (hit && Date.now() - hit.ts < CACHE_TTL_MS) return hit.analysis;

  const cfg = await loadAiConfig(input.guildId).catch(() => null);
  if (!cfg) return null;

  const rl = await rateLimit(`threat-ai:${input.guildId}`, 20, 60).catch(() => ({ ok: true }));
  if (!rl.ok) return null;

  const provider = new AiProvider({ ...cfg, temperature: 0.1 }, 'secure-aim-x', input.guildId);
  const prompt =
    `Classify this Discord message for server security. Respond ONLY with JSON matching:\n` +
    `{"category":"phishing|scam|impersonation|spam|social_engineering|raid|none","riskLevel":"safe|low|medium|high|critical",` +
    `"riskScore":0-100,"confidence":0-1,"explanation":"short plain-language reason","evidence":["quoted signal"],` +
    `"recommendedAction":"ignore|log|warn|delete|timeout|review","requiresHumanReview":true|false}\n` +
    `Rules: be conservative; ordinary jokes/arguments are safe; only flag real security threats. Never suggest kick/ban.\n\n` +
    `Account age (days): ${input.accountAgeDays ?? 'unknown'}\nMessage:\n"""${input.content.slice(0, 1500)}"""`;

  const result = await provider.chat(
    [
      { role: 'system', content: 'You are a Discord threat classifier. Output strict JSON only. No prose, no markdown.' },
      { role: 'user', content: prompt },
    ],
    { json: true, maxTokens: 450 },
  );
  if (!result.ok) { log.warn('classification failed', { error: result.error }); return null; }

  let parsed: unknown;
  try { parsed = JSON.parse(result.content); } catch { return null; }
  const analysis = normalizeAnalysis(parsed);
  if (!analysis) return null;

  cache.set(key, { analysis, ts: Date.now() });
  if (cache.size > CACHE_MAX) {
    const oldest = cache.keys().next().value;
    if (oldest) cache.delete(oldest);
  }
  return analysis;
}

// ---------------------------------------------------------------------------
// 3. Deterministic policy gate — decides what the bot is allowed to do
// ---------------------------------------------------------------------------
export function decidePolicy(analysis: ThreatAnalysis, settings: AiPolicySettings = {}): PolicyDecision {
  const autoDelete = settings.autoDelete !== false;
  const autoTimeout = settings.autoTimeout === true;
  const minConf = settings.minConfidenceToAct ?? 0.85;
  const reviewAt = settings.reviewThreshold ?? 0.6;

  if (analysis.riskLevel === 'safe' || analysis.riskScore < 15) {
    return { action: 'ignore', requiresHumanReview: false, reason: 'below threat threshold' };
  }
  if (analysis.riskLevel === 'low') {
    return { action: 'log', requiresHumanReview: false, reason: 'low risk — log only' };
  }
  if (analysis.riskLevel === 'medium' || analysis.confidence < reviewAt) {
    return { action: 'review', requiresHumanReview: true, reason: 'medium/uncertain — human review required' };
  }
  // high or critical from here
  if (analysis.confidence < minConf) {
    return { action: 'review', requiresHumanReview: true, reason: `confidence ${analysis.confidence.toFixed(2)} below act threshold ${minConf}` };
  }
  if (autoTimeout && analysis.riskLevel === 'critical' && analysis.confidence >= 0.95) {
    return { action: 'delete_timeout', requiresHumanReview: true, reason: 'critical + very high confidence; timeout enabled by admin' };
  }
  if (autoDelete) {
    return { action: 'delete_warn', requiresHumanReview: analysis.riskLevel === 'high', reason: 'high/critical with sufficient confidence — delete + warn' };
  }
  return { action: 'review', requiresHumanReview: true, reason: 'auto-delete disabled by admin' };
}

// ---------------------------------------------------------------------------
// 4. Gateway integration — suspicious messages only, staff exempt
// ---------------------------------------------------------------------------
export function registerAiThreatEngine(client: Client): void {
  client.on(Events.MessageCreate, async (msg: Message) => {
    try {
      if (!msg.guild || !msg.member || msg.author.bot || !msg.content) return;
      if (msg.member.permissions.has('ManageMessages')) return;

      const { GuildConfig, SecurityEvent } = getModels();
      const cfgRow = await GuildConfig.findOne({ where: { guildId: msg.guild.id } });
      const aiCfg = ((cfgRow?.antispamConfig ?? {}) as Record<string, unknown>).ai as AiPolicySettings | undefined;
      if (aiCfg?.aiEnabled === false) return;

      const accountAgeDays = (Date.now() - msg.author.createdTimestamp) / 86_400_000;
      const heur = heuristicSuspicion(msg.content, {
        accountAgeDays,
        mentionCount: msg.mentions.users.size + msg.mentions.roles.size,
      });
      if (heur.score < 30) return; // ordinary message — no AI call

      const analysis = await classifyMessage({
        content: msg.content, guildId: msg.guild.id,
        accountAgeDays, channelId: msg.channelId,
      });
      if (!analysis) return;

      const decision = decidePolicy(analysis, aiCfg);
      const severity = analysis.riskLevel === 'critical' ? 'critical' : analysis.riskLevel === 'high' ? 'high' : analysis.riskLevel === 'medium' ? 'medium' : 'low';

      let actionTaken = 'none';
      if (decision.action === 'delete_warn') {
        const del = await msg.delete().catch(() => null);
        actionTaken = del ? 'message_deleted' : 'delete_failed';
        if (del) {
          await (msg.channel as { send: (s: string) => Promise<{ delete: () => Promise<unknown> }> }).send(
            `🛡️ ${msg.author}, your message was removed by AI threat protection (${analysis.category}).`,
          ).then((m) => setTimeout(() => m.delete().catch(() => null), 6000)).catch(() => null);
        }
      } else if (decision.action === 'delete_timeout') {
        const del = await msg.delete().catch(() => null);
        await msg.member.timeout(60 * 60_000, `SECURE AIM X AI threat protection: ${analysis.category}`).catch(() => null);
        actionTaken = del ? 'message_deleted+timeout_1h' : 'timeout_1h';
      } else if (decision.action === 'review') {
        actionTaken = 'pending_review';
      } else if (decision.action === 'log') {
        actionTaken = 'logged';
      }

      await SecurityEvent.create({
        guildId: msg.guild.id, type: `ai_${analysis.category}`, severity,
        actorId: msg.author.id, actorTag: msg.author.tag,
        targetType: 'message', targetId: msg.id,
        details: {
          channelId: msg.channelId,
          heuristicScore: heur.score,
          signals: heur.signals,
          confidence: analysis.confidence,
          explanation: analysis.explanation,
          evidence: analysis.evidence,
          recommendedAction: analysis.recommendedAction,
          policyDecision: decision.action,
          policyReason: decision.reason,
          requiresHumanReview: decision.requiresHumanReview,
        },
        riskScore: analysis.riskScore,
        actionTaken,
        aiAnalysis: analysis as unknown as Record<string, unknown>,
      }).catch(() => null);

      if (actionTaken === 'pending_review' || decision.requiresHumanReview) {
        log.warn('threat flagged for human review', {
          guildId: msg.guild.id, userId: msg.author.id, category: analysis.category,
          riskLevel: analysis.riskLevel, confidence: analysis.confidence,
        });
      }
    } catch (e) {
      log.warn('threat engine error', { error: String(e) });
    }
  });

  log.info('AI threat engine registered (heuristic prefilter + advisory classifier + policy gate)');
}
