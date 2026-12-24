// language: JavaScript — verify detection overhaul against real messages
import { detectLanguage } from '../packages/shared/dist/ai/language.js';

const cases = [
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
];

let pass = 0;
for (const [text, expected] of cases) {
  const got = detectLanguage(text);
  const ok = got === expected;
  if (ok) pass++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${JSON.stringify(text).padEnd(38)} got=${got}  want=${expected}`);
}
console.log(`\n${pass}/${cases.length} passed`);
