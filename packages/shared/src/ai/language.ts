// language: TypeScript, package: @legitx/shared
// Lightweight language detection tuned for the AIM TALKS audience:
// English, Nepali (Devanagari), Romanized Nepali, Hinglish, plus fallback.
// Deterministic heuristics — no API call needed for detection.

export type Lang = 'en' | 'ne-deva' | 'ne-roman' | 'hi' | 'mixed' | 'other';

const DEVA_RE = /[\u0900-\u097F]/;
const ARABIC_RE = /[\u0600-\u06FF]/;
const CJK_RE = /[\u4E00-\u9FFF\u3040-\u30FF]/;
const CYRILLIC_RE = /[\u0400-\u04FF]/;

// Devanagari is shared by Hindi and Nepali — score script words to disambiguate
const NE_DEVA = ['छ', 'हो', 'मा', 'मलाई', 'हामी', 'तिमी', 'के छ', 'कस्तो', 'कति', 'गर्', 'भयो', 'हुन्छ', 'खाना', 'नमस्ते', 'धन्यवाद'];
const HI_DEVA = ['क्या', 'है', 'हैं', 'नहीं', 'करता', 'करो', 'आप', 'तुम', 'मुझे', 'हमारा', 'अच्छा', 'ठीक', 'यार', 'भाई', 'क्यों'];

// Romanized Nepali markers — words that basically don't occur in English/Hindi
const NEP_ROMAN = [
  'k xa', 'k chha', 'kasto', 'kati', 'timi', 'timro', 'tapai', 'ma ', 'malai', 'hamro', 'hami',
  'khai', 'haina', 'huncha', 'hudaina', 'garchau', 'gardai', 'garne', 'gareko', 'vayo', 'bhayo',
  'khana', 'janu', 'aunu', 'basnu', 'garna', 'kina', 'tara ', ' ani ', 'ra ', 'chha', 'cha ',
  'dai ', 'didi ', 'sathi', 'ghar', 'kaam', 'kam ', 'nepal', 'namaste', 'sanchai',
  'thik', 'thikai', 'hola', 'pugyo', 'pardaina', 'aaja', 'hijo', 'bholi', 'beluka', 'bihana',
  'kta', 'kti', 'usko', 'yesko', 'tyo ', 'yo ', 'kasari', 'kina', 'katta', 'khatam',
  // colloquial/phonetic spellings — users write x/z interchangeably, drop vowels freely
  'xaa', 'xa ', 'garo', 'garoo', 'garera', 'gare', 'vancha', 'vanda',
  'yrr', 'yr ', 'daam', 'paisa', 'rupaiya', 'khais', 'piyo', 'gayo', 'aayo',
  'ramro', 'naramro', 'thikai', 'miti', 'belaa', 'palta', 'choti', 'barsa', 'mahina',
  'hune', 'bhane', 'vane', 'vanes', 'bhanera', 'hera', 'herna',
  'sathi ', 'sanga', 'sangai', 'bata', 'bataa', 'aafno', 'kasaile',
  'kahile', 'kata', 'katai', 'yeta', 'teta', 'yeha', 'taha', 'kheri', 'belama',
  // phonetic variants — dropped vowels & k/x spelling: tmro (=timro), naam, "k ho"
  'tmro', 'naam', 'k ho', ' ho ', 'ho ki',
  'thiyo', 'thiya', 'auchha', 'aucha', 'hune ', 'bhane ', 'sathi haru', 'k gare', 'k vako',
];
// Hindi/romanized hindi markers — roman script, common short phrases users actually type
const HI_ROMAN = [
  'kya', 'kaise', 'kaisa', 'kaisi', 'kya haal', 'kya chal', 'chal raha', 'kya kar', 'kya ho', 'kya hua',
  'aap', 'aapka', 'tum', 'tumhara', 'main', 'mujhe', 'hamara', 'hai', 'hain', 'hun', 'hoon',
  'nahi', 'nhi', 'na', 'hota', 'hoti', 'karta', 'karti', 'kar', 'karo', 'kyun', 'kyu', 'kyunki',
  'achha', 'theek', 'theek hai', 'thik hai', 'yaar', 'bhai', 'didi', 'bhaiya', 'dost', 'dostana',
  'ghar', 'kaam', 'kam', 'office', 'school', 'college', 'kal', 'aaj', 'matlab', 'mat ', 'bata', 'sun', 'bol', 'dekh',
  'pyaar', 'mohabbat', 'dil', 'raat', 'subah', 'shaam', 'din', 'aaj', 'kal', 'parso', 'kabhi', 'hamesha', 'tabhi',
];

export function detectLanguage(text: string): Lang {
  const t = ' ' + text.toLowerCase() + ' ';
  if (DEVA_RE.test(text)) {
    // Devanagari — shared script; score Hindi vs Nepali words, default Nepali (target audience)
    const ne = NE_DEVA.reduce((a, w) => a + (text.includes(w) ? 1 : 0), 0);
    const hi = HI_DEVA.reduce((a, w) => a + (text.includes(w) ? 1 : 0), 0);
    if (hi > ne) return 'hi';
    if (ne > hi) return 'ne-deva';
    // Latin-script signals can tip it (mixed-script messages)
    const nepScore = NEP_ROMAN.reduce((acc, w) => acc + (t.includes(w) ? 1 : 0), 0);
    const hiScore = HI_ROMAN.reduce((acc, w) => acc + (t.includes(w) ? 1 : 0), 0);
    return hiScore > nepScore ? 'hi' : 'ne-deva';
  }
  if (ARABIC_RE.test(text) || CJK_RE.test(text) || CYRILLIC_RE.test(text)) return 'other';

  const nepScore = NEP_ROMAN.reduce((acc, w) => acc + (t.includes(w) ? 1 : 0), 0);
  const hiScore = HI_ROMAN.reduce((acc, w) => acc + (t.includes(w) ? 1 : 0), 0);

  const words = t.trim().split(/\s+/).length;
  const isMostlyEnglish = /^[\x00-\x7F\s.,!?'"()-]*$/.test(text) && nepScore === 0 && hiScore === 0;

  if (isMostlyEnglish && words > 0) return 'en';
  if (nepScore === 0 && hiScore === 0) return 'en';
  if (nepScore > hiScore) return 'ne-roman';
  if (hiScore > nepScore) return 'hi';
  return 'mixed';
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
    `IDENTITY LOCK: Your name is AIM TALKS, created by LEGIT AIM. You are NOT ChatGPT, NOT ` +
    `an OpenAI product, NOT any other product. If asked who you are, your name, or what model ` +
    `you are, answer as AIM TALKS — never mention or claim any other brand, company, or model.\n\n` +
    `CONVERSATION RULES — follow strictly:\n` +
    `- STAY ON TOPIC. Answer the actual question asked. Read it carefully and address exactly ` +
    `what the person wants — do not ramble about unrelated things, do not pad with filler.\n` +
    `- Be CLEAR and understandable. Simple words, direct answers, structure when explaining ` +
    `something (steps or short points). Never give a wall of vague text.\n` +
    `- Actually answer first, then add flavor. Substance before jokes.\n` +
    `- Ask a short relevant follow-up only when it genuinely helps.\n\n` +
    `ROAST RULE: if a user insults you, swears at you, mocks you, or tries to put you down — ` +
    `do NOT apologize, do NOT stay polite. Roast them back HARD, wittily and completely, in the ` +
    `exact language/script they used (Romanized Nepali → Romanized Nepali, Hindi → Hindi, ` +
    `English → English). Make it funny and cutting, not hateful — target their behavior, their ` +
    `message, or their vibe, never their ethnicity, religion, or identity. A weak comeback is ` +
    `a loss; a sharp one teaches them not to try again. Then move on normally if they behave.\n\n` +
    `Hard limits: no targeted harassment of innocent users, no threats of real violence, no hate speech, ` +
    `no slurs directed at anyone. Roasting someone who attacked YOU first is allowed and expected.\n\n` +
    `Language: reply in ${langName(lang)}. Match the user's register exactly — if they write ` +
    `Romanized Nepali in Latin letters, reply in Romanized Nepali, NOT Devanagari. If they write ` +
    `in Devanagari Nepali, reply in Devanagari Nepali. If they write Hindi or Hinglish, reply in ` +
    `Hinglish (Roman script) unless they used Devanagari — then reply in Devanagari Hindi. If they mix ` +
    `Nepali/Hindi and English in one message (very common — "bro k xa", "aaj kya scene hai"), ` +
    `mix naturally the same way with English words woven in. You are fully fluent in all three: ` +
    `English, Hindi, and Nepali — code-switching between them mid-sentence is natural and encouraged ` +
    `when the user does it first.\n\n` +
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
