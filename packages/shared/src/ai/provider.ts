// language: TypeScript, package: @legitx/shared
// OpenAI-compatible AI provider with retry, failover, usage logging.
// Key handling: key comes in decrypted from caller; never logged.
import { createLogger } from '../logger.js';
import { getModels } from '../db/models/index.js';

const log = createLogger('ai-provider');

export interface ChatMessage { role: 'system' | 'user' | 'assistant'; content: string; }

export interface AiProviderConfig {
  baseUrl: string;
  apiKey: string | null;
  model: string;
  temperature?: number;
  maxTokens?: number;
  fallbackBaseUrl?: string | null;
  fallbackApiKey?: string | null;
}

export interface AiResult {
  ok: boolean;
  content: string;
  model: string;
  promptTokens?: number;
  completionTokens?: number;
  error?: string;
  latencyMs: number;
}

export class AiProvider {
  constructor(private cfg: AiProviderConfig, private botName: string, private guildId: string | null) {}

  async chat(messages: ChatMessage[], opts: { temperature?: number; maxTokens?: number; json?: boolean } = {}): Promise<AiResult> {
    const start = Date.now();
    // gpt-oss models are reasoning models — "low" keeps replies fast and avoids empty content.
    const attempt = async (baseUrl: string, apiKey: string | null, model: string): Promise<AiResult> => {
      if (!apiKey) throw new Error('no API key configured');
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 30_000);
      try {
        const res = await fetch(`${baseUrl.replace(/\/$/, '')}/chat/completions`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
          body: JSON.stringify({
            model,
            messages,
            temperature: opts.temperature ?? this.cfg.temperature ?? 0.7,
            max_tokens: opts.maxTokens ?? 1024,
            ...(/gpt-oss/i.test(model) ? { reasoning_effort: 'low' } : {}),
            ...(opts.json ? { response_format: { type: 'json_object' } } : {}),
          }),
          signal: ctrl.signal,
        });
        clearTimeout(t);
        if (!res.ok) {
          const body = await res.text().catch(() => '');
          throw new Error(`upstream ${res.status}: ${body.slice(0, 200)}`);
        }
        const data = (await res.json()) as {
          choices?: { message?: { content?: string } }[];
          usage?: { prompt_tokens?: number; completion_tokens?: number };
        };
        const content = data.choices?.[0]?.message?.content ?? '';
        return {
          ok: true, content, model,
          promptTokens: data.usage?.prompt_tokens,
          completionTokens: data.usage?.completion_tokens,
          latencyMs: Date.now() - start,
        };
      } finally {
        clearTimeout(t);
      }
    };

    let result: AiResult | null = null;
    let lastErr = '';
    // Model fallback: if the primary Groq model is down/rate-limited, try a sibling on the same key.
    const models = [this.cfg.model];
    if (/gpt-oss-120b/i.test(this.cfg.model)) models.push('openai/gpt-oss-20b');
    const keys = [
      [this.cfg.baseUrl, this.cfg.apiKey],
      [this.cfg.fallbackBaseUrl ?? '', this.cfg.fallbackApiKey ?? null],
    ] as const;
    outer: for (const [url, key] of keys) {
      if (!url) continue;
      for (const model of models) {
        for (let attemptNo = 0; attemptNo < 2; attemptNo++) {
          try {
            result = await attempt(url, key, model);
            await this.logUsage(true, result, null);
            return result;
          } catch (e) {
            lastErr = e instanceof Error ? e.message : String(e);
            log.warn('ai attempt failed', { url: hostOf(url), model, attempt: attemptNo, error: lastErr });
            // Rate limits / bad requests won't fix by hammering again — move to the next key.
            const status = Number((/upstream (\d{3})/.exec(lastErr) ?? [])[1] ?? 0);
            if (status >= 400 && status < 500 && status !== 408) continue outer;
            if (attemptNo === 0) await new Promise((r) => setTimeout(r, 800)); // brief backoff
          }
        }
      }
    }
    await this.logUsage(false, null, lastErr);
    return { ok: false, content: '', model: this.cfg.model, error: lastErr || 'all attempts failed', latencyMs: Date.now() - start };
  }

  private async logUsage(ok: boolean, r: AiResult | null, err: string | null) {
    try {
      const { model } = await import('../db/models/index.js');
      const AiUsage = model('AiUsage');
      await AiUsage.create({
        guildId: this.guildId, bot: this.botName, model: this.cfg.model,
        promptTokens: r?.promptTokens ?? 0, completionTokens: r?.completionTokens ?? 0,
        ok, error: err,
      });
    } catch { /* usage logging must never break the request path */ }
  }
}

function hostOf(url: string): string {
  try { return new URL(url).host; } catch { return url; }
}

/** Load per-guild (or global) AI config from DB and decrypt keys. */
export async function loadAiConfig(guildId: string | null, fallback = true): Promise<AiProviderConfig | null> {
  const { model: getModelByName } = await import('../db/models/index.js');
  const { getModels } = await import('../db/models/index.js');
  const AiConfig = getModelByName('AiConfig') ?? getModels().AiConfig;
  const { decryptSecret } = await import('../crypto.js');
  const { optionalEnv } = await import('../config.js');
  let row = guildId ? await AiConfig.findOne({ where: { guildId } }) : null;
  if (!row) row = await AiConfig.findOne({ where: { guildId: null } });
  const env = optionalEnv.openai();

  const baseUrl = row?.baseUrl ?? env.baseUrl;
  const model = row?.model ?? env.model;
  let apiKey: string | null = row?.apiKeyEnc ? decryptSecret(row.apiKeyEnc) : env.apiKey ?? null;
  let fallbackBaseUrl = row?.fallbackBaseUrl ?? env.fallbackUrl ?? null;
  let fallbackApiKey = row?.fallbackApiKeyEnc ? decryptSecret(row.fallbackApiKeyEnc) : env.fallbackKey ?? null;

  if (fallback && !apiKey && env.fallbackKey) {
    apiKey = env.fallbackKey; fallbackBaseUrl = env.fallbackUrl ?? null; fallbackApiKey = null;
  }
  if (!apiKey && !fallbackApiKey) return null;
  return {
    baseUrl, apiKey, model,
    temperature: row?.temperature ?? 0.7,
    fallbackBaseUrl, fallbackApiKey,
  };
}
