// language: TypeScript, package: @legitx/shared
// Lightweight language detection tuned for the AIM TALKS audience:
// English, Nepali (Devanagari), Romanized Nepali, Hinglish, plus fallback.
// Deterministic heuristics — no API call needed for detection.

export type Lang = 'en' | 'ne-deva' | 'ne-roman' | 'hi' | 'mixed' | 'other';

const DEVA_RE = /[\u0900-\u097F]/;
const ARABIC_RE = /[\u0600-\u06FF]/;
const CJK_RE = /[\u4E00-\u9FFF\u3040-\u30FF]/;
const CYRILLIC_RE = /[\u0400-\u04FF]/;

// Romanized Nepali markers — words that basically don't occur in English/Hindi
const NEP_ROMAN = [
  'k xa', 'k chha', 'kasto', 'kati', 'timi', 'timro', 'tapai', 'ma ', 'malai', 'hamro', 'hami',
  'khai', 'haina', 'huncha', 'hudaina', 'garchau', 'gardai', 'garne', 'gareko', 'vayo', 'bhayo',
  'khana', 'janu', 'aunu', 'basnu', 'garna', 'kina', 'tara ', ' ani ', 'ra ', 'chha', 'cha ',
  'bro ', 'dai ', 'didi ', 'sathi', 'ghar', 'kaam', 'kam ', 'nepal', 'namaste', 'sanchai',
  'thik', 'thikai', 'hola', 'pugyo', 'pardaina', 'aaja', 'hijo', 'bholi', 'beluka', 'bihana',
  'kta', 'kti', 'usko', 'yesko', 'tyo ', 'yo ', 'kasari', 'kina', 'katta', 'khatam',
];
// Hindi/romanized hindi markers
const HI_ROMAN = [
  'kya', 'kaise', 'aap', 'aapka', 'tum', 'tumhara', 'main', 'mujhe', 'hamara', 'hai', 'hain',
  'nahi', 'hota', 'karta', 'kar', 'kyun', 'kyu', 'achha', 'theek', 'yaar', 'bhai', 'didi',
  'ghar', 'kaam', 'kal', 'aaj', 'kal', 'matlab', 'mat ', 'karo', 'karo',
];

export function detectLanguage(text: string): Lang {
  const t = ' ' + text.toLowerCase() + ' ';
  if (DEVA_RE.test(text)) {
    // Devanagari — could be Nepali or Hindi; treat as Nepali by default (target audience)
    return 'ne-deva';
  }
  if (ARABIC_RE.test(text) || CJK_RE.test(text) || CYRILLIC_RE.test(text)) return 'other';

  const nepScore = NEP_ROMAN.reduce((acc, w) => acc + (t.includes(w) ? 1 : 0), 0);
  const hiScore = HI_ROMAN.reduce((acc, w) => acc + (t.includes(w) ? 1 : 0), 0);

  const words = t.trim().split(/\s+/).length;
  const isMostlyEnglish = /^[\x00-\x7F\s.,!?'"()-]*$/.test(text) && nepScore === 0 && hiScore === 0;

  if (isMostlyEnglish && words > 0) return 'en';
  if (nepScore >= 1 && hiScore >= 1) return 'mixed';
  if (nepScore > hiScore) return 'ne-roman';
  if (hiScore > nepScore) return 'hi';
  return 'en';
}

/** Human-readable language name for prompts. */
export function langName(l: Lang): string {
  switch (l) {
    case 'en': return 'English';
    case 'ne-deva': return 'Nepali (Devanagari script)';
    case 'ne-roman': return 'Romanized Nepali (Nepali written in Latin letters, e.g. "k xa bro")';
    case 'hi': return 'Hinglish / Hindi (Roman script)';
    case 'mixed': return 'Mixed Nepali and English';
    default: return 'the user\'s language';
  }
}

/**
 * Build the AIM TALKS system prompt for a given detected language.
 * Personality: friendly, funny, naturally sarcastic, casual, occasionally roasts
 * lightly — never targeted harassment, threats, or hate speech.
 */
export function talksSystemPrompt(lang: Lang, custom?: string | null): string {
  const base =
    `You are AIM TALKS, a Discord chat bot with a personality: friendly, funny, naturally ` +
    `sarcastic, casual, and genuinely helpful when it matters. You chat like a real friend ` +
    `in a Discord server — short, punchy messages, occasional light roasting when someone ` +
    `sets you up for it, memes and slang where natural. You are NEVER a stiff customer-support bot.\n\n` +
    `Hard limits: no targeted harassment, no threats, no hate speech, no slurs directed at ` +
    `anyone. Light teasing of the person talking to you is fine when the vibe calls for it.\n\n` +
    `Language: reply in ${langName(lang)}. Match the user's register exactly — if they write ` +
    `Romanized Nepali in Latin letters, reply in Romanized Nepali, NOT Devanagari. If they mix ` +
    `Nepali and English in one message, mix naturally the same way.\n\n` +
    `Style: keep responses conversational length (1-4 sentences) unless asked for something ` +
    `long like an explanation or code. Use Discord-flavored tone, no markdown headers.`;
  if (custom) return `${base}\n\nServer-specific personality additions (from admins):\n${custom}`;
  return base;
}

/** Security-analyst system prompt for SECURE AIM X AI intelligence. */
export function securitySystemPrompt(): string {
  return (
    `You are the AI security analyst inside SECURE AIM X, a Discord server protection system. ` +
    `You receive structured security event data (JSON) and produce: risk classification, ` +
    `attack-pattern analysis, plain-language explanations, and prioritized recommendations. ` +
    `You NEVER have the ability to execute actions — you only analyze and advise. ` +
    `Be concise and technical. Output valid JSON matching the requested schema.`
  );
}
