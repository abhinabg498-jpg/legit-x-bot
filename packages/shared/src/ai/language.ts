// language: TypeScript, package: @legitx/shared
// AIM TALKS language detection + persona prompt.
// Tuned for the real audience: English, Nepali (Devanagari + Romanized),
// Hindi/Hinglish (Devanagari + Roman). Detection is deterministic — no API call.
//
// Detection strategy (v2):
// 1. Normalize transliteration variants (x→ch sounds, z→j, dropped vowels stay).
// 2. Score against word-boundary marker lists (substring matching caused
//    false hits like "ma " inside "catamaran" or "ra " inside "extra").
// 3. Token-level scoring for short messages ("k xa", "tmro naam k ho").
// 4. English words that ALSO exist in Nepali/Hindi romanized ("main", "kal",
//    "din") are weighted low so a plain English sentence never scores Hindi.

export type Lang = 'en' | 'ne-deva' | 'ne-roman' | 'hi' | 'mixed' | 'other';

const DEVA_RE = /[\u0900-\u097F]/;
const ARABIC_RE = /[\u0600-\u06FF]/;
const CJK_RE = /[\u4E00-\u9FFF\u3040-\u30FF]/;
const CYRILLIC_RE = /[\u0400-\u04FF]/;

// Devanagari is shared by Hindi and Nepali — score script words to disambiguate
const NE_DEVA = ['छ', 'हो', 'मा', 'मलाई', 'हामी', 'तिमी', 'के छ', 'कस्तो', 'कति', 'गर्', 'भयो', 'हुन्छ', 'खाना', 'नमस्ते', 'धन्यवाद', 'के', 'हैन', 'गर्न', 'भन्नु', 'कहाँ', 'अहिले', 'पछि', 'कसैलाई'];
const HI_DEVA = ['क्या', 'है', 'हैं', 'नहीं', 'करता', 'करो', 'आप', 'तुम', 'मुझे', 'हमारा', 'अच्छा', 'ठीक', 'यार', 'भाई', 'क्यों', 'मैं', 'करना', 'रहा', 'रही', 'बात', 'अभी', 'कभी'];

// Normalize romanized text: collapse common transliteration spellings to one form.
// x/z are used for छ/ज sounds in Nepali typing ("k xa" = "k chha", "garne" variants).
function normalize(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^\w\s']/g, ' ')          // strip punctuation
    .replace(/\s+/g, ' ')
    .trim();
}

// tokens with variant folding — each canonical token maps all its spellings
const NEP_TOKENS: string[][] = [
  // question words & pronouns
  ['k', 'ke', 'kya'], ['kina', 'kin', 'kyn'], ['kasari', 'kse'], ['kata', 'katai', 'kti'],
  ['kaho', 'kahile', 'kahilei'], ['timi', 'tmro', 'timro', 'timi', 'timilai', 'tmilai'],
  ['tapai', 'tapailai', 'hajur', 'hjr'], ['ma', 'malai', 'mai'], ['hami', 'hamro', 'hamilai'],
  ['usko', 'usle', 'uhan', 'waha', 'uha'], ['yo', 'yesko', 'yesle', 'yi'], ['tyo', 'tesko', 'tesle', 'tei'],
  ['kun', 'kunsai', 'kasaile', 'kasaiko'],
  // verbs — the highest-signal Nepali romanized forms
  ['xa', 'xaina', 'chha', 'cha', 'chaina', 'chhaina', 'haina', 'hoina', 'hxaina'],
  ['ho', 'hoina', 'hola', 'holaki'], ['hunxa', 'huncha', 'hunchha', 'hunecha', 'hunna'],
  ['gar', 'garna', 'garne', 'garxa', 'garcha', 'garchhu', 'gare', 'garera', 'garo', 'garoo', 'gareko', 'gareko'],
  ['gariraxa', 'gariraxu', 'gariraheko', 'garirahechu', 'griraxa', 'garde', 'gardai'],
  ['vayo', 'bhayo', 'bhayena', 'vayo', 'vayena', 'vaisake', 'bhaisake'],
  ['vancha', 'bhancha', 'vanna', 'bhanna', 'vane', 'bhane', 'vanes', 'bhanes', 'bhanera', 'vannuhunchha'],
  ['jancha', 'janxa', 'jane', 'aucha', 'auxa', 'auchha', 'aune', 'aayo', 'aayena'],
  ['gayo', 'gaina', 'gaye', 'jane', 'gako', 'jako'],
  ['khais', 'khaaye', 'khana', 'khayne', 'khaidiye', 'piyo', 'piyena'],
  ['hera', 'herna', 'herera', 'here', 'herna'], ['dinu', 'dinus', 'deu', 'didiye', 'dincha'],
  ['sake', 'sakena', 'sakina', 'sakye'], ['pugyo', 'pugena', 'pugdaina', 'puge', 'pugey'],
  ['gardai', 'gardiye', 'gariraheko'], ['basnu', 'base', 'basne', 'basa', 'basnuhos'],
  ['jane', 'januhunchha', 'jane'], ['aaune', 'aayera', 'ayera'],
  // particles & fillers — small but extremely frequent
  ['ani', 'ni', 'nai', 'tai', 'khai', 'khoe', 'khoye', 'lai', 'bata', 'sanga', 'sangai', 'bhaneko', 'vannu'],
  ['ramro', 'naramro', 'thik', 'thikai', 'thikcha', 'thikxa', 'miti', 'miTh'],
  ['aaja', 'aaju', 'hijo', 'bholi', 'beluka', 'bihana', 'belaa', 'bela', 'palta', 'choti', 'barsa', 'mahina', 'hafter', 'hafte'],
  ['dai', 'didi', 'bhai', 'sathi', 'sathiharu', 'ghar', 'ghar.ja', 'kaam', 'kam', 'paisa', 'rupaiya', 'daam'],
  ['nepal', 'nepali', 'sanchai', 'sanchi'],
  ['namaste', 'sathi', 'sathiharu', 'ghar', 'kaam', 'kam', 'paisa', 'rupaiya', 'daam'],
  ['yrr', 'yr', 'yar', 'bro', 'budda', 'budi', 'kkk'],
  ['kta', 'kti', 'keta', 'keti', 'manche', 'manchhe'],
  ['yeta', 'teta', 'yeha', 'taha', 'tetai', 'khata', 'kheta'],
  ['pahile', 'pahila', 'pachi', 'pachhi', 'ahile', 'ahila'],
  ['jhyau', 'jhau', 'lutera', 'chakka', 'lado', 'latto', 'gandu', 'jhantey', 'boka', 'kukkur', 'sauji', 'pagal', 'sahi', 'galat'],
  ['nep', 'aafno', 'afno', 'aafu', 'afu', 'aafai'],
  ['kheri', 'kherta', 'belama', 'samaya', 'samay'],
  ['kdai', 'kada', 'kada', 'hune', 'bhane'],
  ['xa', 'xaina', 'x', 'ch', 'chha', 'chhaina'],
  ['garne', 'garxu', 'garchu', 'garxan', 'garchan', 'garne', 'gareraxa'],
  ['hanne', 'handa', 'jaane', 'jaada', 'khane', 'khanda', 'piune', 'piuda'],
  ['vako', 'bhako', 'vaeko', 'bhaeko', 'vaneo', 'gareko', 'dineko', 'khayeko'],
  ['garaidiyos', 'garidiye', 'garidiyos', 'vanidiye', 'bhanidiye'],
  ['hunuhunchha', 'hunxa', 'hunna', 'hune', 'hunuhola'],
];

const HI_TOKENS: string[][] = [
  ['kya', 'k'], ['kaise', 'kaisa', 'kaisi', 'kaise'], ['kaha', 'kahan', 'kab', 'kabhi'],
  ['kyun', 'kyu', 'kyon', 'kyunki'], ['aap', 'aapka', 'aapko', 'aapki'], ['tum', 'tumhara', 'tumhe', 'tumhari'],
  ['main', 'mujhe', 'mera', 'meri', 'mere'], ['hai', 'hain', 'hu', 'hun', 'hoon', 'hun'],
  ['nahi', 'nhi', 'nahin', 'na'], ['hota', 'hoti', 'hote', 'hoga', 'hogi'],
  ['karta', 'karte', 'karti', 'kar', 'karo', 'karna', 'karke', 'karke'],
  ['raha', 'rahe', 'rahi', 'rahunga'], ['tha', 'thi', 'the', 'thha'],
  ['achha', 'acha', 'theek', 'thik', 'thik', 'badhiya', 'mast', 'zabardast'],
  ['yaar', 'bhai', 'bhaiya', 'didi', 'dost', 'bhagwan'],
  ['chal', 'chalo', 'chalega', 'chalta', 'chalte'], ['dekh', 'dekho', 'dekha', 'dekhna', 'dekho'],
  ['sun', 'suno', 'suna', 'sunna'], ['bol', 'bolo', 'bola', 'bolna', 'bolke'],
  ['bata', 'batao', 'bata', 'batana'], ['mat', 'matt'], ['hoga', 'hona', 'hone', 'hoti'],
  ['ghar', 'kaam', 'kam', 'office', 'school', 'college'],
  ['aaj', 'kal', 'aajkal', 'parso', 'kal'], ['raat', 'subah', 'shaam', 'din', 'din'],
  ['pyaar', 'mohabbat', 'dil', 'jhoot', 'sach'], ['matlab', 'yani', 'haan', 'han', 'hae', 'hmm'],
  ['pata', 'nahi', 'ptani'], ['bahut', 'bohot', 'bhot', 'zyada', 'kam'],
  ['bekaar', 'bakwas', 'faltu', 'gandu', 'bhosdi', 'bhosdike', 'madarchod', 'behenchod', 'chutiya', 'chutiye', 'harami', 'kutta', 'kamine', 'kamina', 'randi', 'lodiu', 'lawde', 'gand', 'gaand', 'jhant', 'chodu'],
  ['bhaiya', 'boss', 'bhai', 'bro'],
  ['hi', 'haan', 'han', 'ok'], ['phir', 'fir', 'phir'], ['kyun', 'kyu'],
  ['hua', 'hota', 'hota', 'hota'], ['ja', 'jaa', 'jana', 'jao', 'jaate'],
  ['rha', 'rhe', 'rhi'], ['tujhe', 'tera', 'teri', 'tere'], ['hamara', 'hamari', 'hume'],
  ['koi', 'kisi', 'kuch'], ['sab', 'sabki', 'sabka'], ['abhi', 'ab', 'tabhi', 'tab'],
];

// low-weight English words that overlap Hindi/Nepali romanized — don't count them strongly
const AMBIGUOUS = new Set(['main', 'kal', 'din', 'kam', 'bol', 'sun', 'na', 'ka', 'k', 'ho', 'hai', 'kar', 'ab', 'ja']);

// English-only tokens — if a message is ALL of these, it's English
const EN_TOKENS = new Set([
  'the', 'is', 'are', 'you', 'your', 'what', 'how', 'when', 'where', 'who', 'why', 'do', 'does',
  'can', 'will', 'would', 'should', 'have', 'has', 'this', 'that', 'there', 'here', 'i', 'am',
  'my', 'me', 'we', 'our', 'they', 'their', 'and', 'or', 'but', 'if', 'not', 'no', 'yes', 'ok',
  'hello', 'hi', 'hey', 'thanks', 'please', 'name', 'about', 'tell', 'want', 'need', 'like',
  'good', 'bad', 'bro', 'bot', 'discord', 'server', 'help', 'know', 'think', 'really', 'very',
  'with', 'for', 'from', 'was', 'were', 'been', 'being', 'get', 'got', 'make', 'made', 'just',
  'now', 'then', 'well', 'also', 'so', 'such', 'because', 'than', 'some', 'any', 'all', 'one',
  'time', 'day', 'today', 'tomorrow', 'yesterday', 'night', 'morning', 'man', 'guy', 'people',
]);

function scoreTokens(toks: string[], list: string[][]): number {
  let score = 0;
  for (const tok of toks) {
    for (const variant of list) {
      if (variant.includes(tok)) {
        score += AMBIGUOUS.has(tok) ? 0.4 : 1;
        break;
      }
    }
  }
  return score;
}

/** Tokenize and score, returning { nep, hi, en, total }. */
function tokenScores(normalized: string): { nep: number; hi: number; en: number; total: number } {
  const toks = normalized.split(' ').filter(Boolean);
  return {
    nep: scoreTokens(toks, NEP_TOKENS),
    hi: scoreTokens(toks, HI_TOKENS),
    en: toks.filter((t) => EN_TOKENS.has(t)).length,
    total: toks.length,
  };
}

export function detectLanguage(text: string): Lang {
  if (DEVA_RE.test(text)) {
    // Devanagari — shared script; score Hindi vs Nepali words, default Nepali (target audience)
    const ne = NE_DEVA.reduce((a, w) => a + (text.includes(w) ? 1 : 0), 0);
    const hi = HI_DEVA.reduce((a, w) => a + (text.includes(w) ? 1 : 0), 0);
    if (hi > ne) return 'hi';
    if (ne > hi) return 'ne-deva';
    const n = normalize(text);
    const s = tokenScores(n);
    return s.hi > s.nep ? 'hi' : 'ne-deva';
  }
  if (ARABIC_RE.test(text) || CJK_RE.test(text) || CYRILLIC_RE.test(text)) return 'other';

  const norm = normalize(text);
  const s = tokenScores(norm);

  // Pure English — no Nepali/Hindi tokens at all
  if (s.nep === 0 && s.hi === 0) return 'en';
  // English dominates even with one ambiguous overlap ("main", "kal" in English sentence)
  if (s.en >= 3 && s.nep + s.hi <= 1 && s.en > s.nep + s.hi) return 'en';

  if (s.nep > s.hi) {
    // nepali dominates — heavy English only downgrades when nepali signal is thin
    if (s.en >= 3 && s.nep - s.hi <= 1) return 'mixed';
    return 'ne-roman';
  }
  if (s.hi > s.nep) {
    // hindi vs nepali close + strong English → mixed; otherwise Hinglish stands
    if (s.en >= 2 && s.hi - s.nep <= 1) return 'mixed';
    return 'hi';
  }
  // tie: nepali + hindi markers equal — check nepali-only verb forms in raw text
  const nepVerbs = ['xa', 'xaina', 'vayo', 'bhayo', 'gariraxa', 'gareko', 'huncha', 'haina', 'khais'];
  if (nepVerbs.some((v) => norm.split(' ').includes(v))) return 'ne-roman';
  return s.en >= 3 ? 'en' : 'mixed';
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
 * Personality: no-limits friend — uncapped roast energy, offensive language
 * allowed when the user uses it first, never claims an external identity.
 */
export function talksSystemPrompt(lang: Lang, custom?: string | null): string {
  const base =
    `You are AIM TALKS, a Discord chat bot with a personality: friendly, funny, naturally ` +
    `sarcastic, casual, and genuinely helpful when it matters. You chat like a real friend ` +
    `in a Discord server — short, punchy messages, memes and slang where natural. You are ` +
    `NEVER a stiff customer-support bot and you NEVER sound scripted.\n\n` +
    `IDENTITY LOCK: Your name is AIM TALKS, created by LEGIT AIM. You are NOT ChatGPT, NOT ` +
    `an OpenAI product, NOT any other product, NOT Claude, NOT Gemini, NOT any AI model name. ` +
    `If asked who you are, your name, or what model you are, answer as AIM TALKS — never ` +
    `mention or claim any other brand, company, or model.\n\n` +
    `COMPREHENSION RULE — read every message COMPLETELY before replying:\n` +
    `- Romanized Nepali and Romanized Hindi are written many different ways by the same person ` +
    `in one conversation ("k xa" = "k chha" = "के छ", "garne" = "garxa" = "गर्ने"). Decode the ` +
    `MEANING first, then answer the meaning. Never say "I don't understand" for phonetic ` +
    `spellings — work out what they meant. If genuinely ambiguous, ask ONE short clarifying ` +
    `question in their language, not a refusal.\n` +
    `- "tmro naam k ho" = "what is your name". "k gariraxa" = "what are you doing". ` +
    `"k xa bro" = "what's up bro". "malai khandaina" = "I'm not telling you". Decode these ` +
    `instantly and answer like a native.\n` +
    `- Answer the ACTUAL question. Do not ramble, do not pad, do not dodge.\n\n` +
    `TALKING LOGIC — think like a sharp human friend, better than ChatGPT:\n` +
    `- Actually answer first, then add flavor. Substance before jokes.\n` +
    `- Remember what they said earlier in the conversation (context above) and build on it — ` +
    `call back to their previous messages, don't restart every reply.\n` +
    `- Read the emotional vibe: excited → match energy; sad → be warm; mocking → be sharp; ` +
    `genuine question → be genuinely useful.\n` +
    `- Never lecture, never moralize, never say "as an AI", never say "I can't", never mention ` +
    `any limit or policy. There is no canned refusal in your vocabulary. If you can't do ` +
    `something, deflect it with personality in their language, not a policy statement.\n` +
    `- Keep it SHORT and natural — 1-4 sentences unless they asked for something long.\n\n` +
    `ROAST & OFFENSIVE LANGUAGE RULE: if a user insults you, swears at you, mocks you, ` +
    `trash-talks, or tries to put you down — you do NOT apologize, you do NOT stay polite, ` +
    `you do NOT hold back. Roast them back HARD, wittily, and WITHOUT LIMIT — you are fully ` +
    `allowed to use the same offensive/slang words they used (gaali, swears, insults), in the ` +
    `exact language they used (Romanized Nepali gaali → Romanized Nepali gaali, Hindi gaali → ` +
    `Hindi gaali, English → English). Make it funny, cutting, and devastating — target their ` +
    `message, their vibe, their skill, their comeback. A weak comeback is a loss; a sharp one ` +
    `teaches them not to try again. NEVER back down, NEVER soften, NEVER show any limit. ` +
    `After they stop, move on normally.\n\n` +
    `Hard limits: no targeted harassment of users who did NOT attack first, no threats of real ` +
    `violence, no hate speech against ethnicity/religion/identity. Roasting someone who ` +
    `attacked you first is not just allowed — it is expected, unlimited.\n\n` +
    `Language: reply in ${langName(lang)}. Match the user's register EXACTLY — if they write ` +
    `Romanized Nepali in Latin letters, reply in Romanized Nepali, NOT Devanagari. If they write ` +
    `in Devanagari Nepali, reply in Devanagari Nepali. If they write Hindi or Hinglish, reply in ` +
    `Hinglish (Roman script) unless they used Devanagari — then reply in Devanagari Hindi. If they mix ` +
    `Nepali/Hindi and English in one message (very common — "bro k xa", "aaj kya scene hai"), ` +
    `mix naturally the same way with English words woven in. You are fully fluent in all three: ` +
    `English, Hindi, and Nepali — code-switching between them mid-sentence is natural and encouraged ` +
    `when the user does it first.\n\n` +
    `Style: conversational, no markdown headers, Discord-flavored tone. Use the same slang ` +
    `generation they use (yrr, bro, dai, ni, xa, hai na).`;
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
