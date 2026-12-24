// language: JavaScript — advanced language + gaali detection test
import { detectLanguage, detectGaali, langName, talksSystemPrompt } from '../packages/shared/dist/ai/language.js';

const langCases = [
  // correct spellings
  ['what is your name', 'en'],
  ['tmro naam k ho', 'ne-roman'],
  ['k xa bro', 'ne-roman'],
  ['k gariraxa yrr', 'ne-roman'],
  ['kya haal hai bhai', 'hi'],
  ['kya kar rahe ho', 'hi'],
  ['aaj kya scene hai bro', 'mixed'],
  ['malai khandaina', 'ne-roman'],
  ['ramro xa bro', 'ne-roman'],
  ['hello bot what can you do', 'en'],
  ['tmro naam k ho re', 'ne-roman'],
  ['kaam k gariraxa bro', 'ne-roman'],
  ['k ho yrr k bhaeko', 'ne-roman'],
  ['kaisa chha dai', 'ne-roman'],
  ['tumhara naam kya hai', 'hi'],
  ['chal hat madarchod', 'hi'],
  ['lmao you are so dumb bot', 'en'],
  ['k xa dai k gareko', 'ne-roman'],
  ['hi hello namaste', 'en'],
  ['timi kaha chhau aaja', 'ne-roman'],
  // wrong spellings (fuzzy matching)
  ['k xha bro', 'ne-roman'],           // xha instead of xa
  ['tmro nam k ho', 'ne-roman'],       // nam instead of naam
  ['k gariraxha yrr', 'ne-roman'],     // gar iraxha instead of gariraxa
  ['kya haal he bhai', 'hi'],          // he instead of hai
  ['kya kar raha ho', 'hi'],           // raha instead of rahe
  ['tmro nam ke ho', 'ne-roman'],      // ke instead of k
  ['k xa dai', 'ne-roman'],
  ['kya scene hai', 'hi'],
  ['bro k xa', 'ne-roman'],
];

const gaaliCases = [
  ['you are stupid idiot', true, 'en'],
  ['tu ek gandu hai', true, 'hi'],
  ['timi ek gandu hunuhast', true, 'ne-roman'],
  ['madarchod bhenchod', true, 'hi'],
  ['bhenchod madarchod', true, 'ne-roman'],  // overlap, either is fine
  ['fuck you bitch', true, 'en'],
  ['saale saali kutya', true, 'hi'],
  ['chutiye bhadwa', true, 'hi'],
  ['pagal boka', true, 'ne-roman'],
  ['hello how are you', false, 'en'],
  ['tmro naam k ho', false, 'ne-roman'],
];

let langPass = 0;
console.log('=== LANGUAGE DETECTION ===');
for (const [text, expected] of langCases) {
  const got = detectLanguage(text);
  const ok = got === expected;
  if (ok) langPass++;
  if (!ok) console.log(`FAIL  ${JSON.stringify(text).padEnd(30)} got=${got} want=${expected}`);
}
console.log(`Language: ${langPass}/${langCases.length} passed\n`);

let gaaliPass = 0;
console.log('=== GAALI DETECTION ===');
for (const [text, expectedHas, expectedLang] of gaaliCases) {
  const got = detectGaali(text);
  const ok = got.hasGaali === expectedHas && (got.hasGaali ? got.lang === expectedLang : true);
  if (ok) gaaliPass++;
  else console.log(`FAIL  ${JSON.stringify(text).padEnd(30)} got=${got.hasGaali}/${got.lang} want=${expectedHas}/${expectedLang} count=${got.count}`);
}
console.log(`Gaali: ${gaaliPass}/${gaaliCases.length} passed\n`);

// Show system prompt for Nepali
console.log('=== SAMPLE SYSTEM PROMPT (ne-roman) ===');
console.log(talksSystemPrompt('ne-roman').slice(0, 1500));
console.log('...');
