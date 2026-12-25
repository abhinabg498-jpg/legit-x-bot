import { detectLanguage, detectGaali } from '../packages/shared/dist/index.js';
const cases = [
  'tero mukh ma lado haldim',
  'fuck you bitch',
  'k xa bro',
  'tmro naam k ho',
  'k gariraxa yrr',
  'lado chusaidim',
  'timi gandu hau',
  'hello how are you',
  'के छ यार',
  'तिम्रो नाम के हो',
  'chup kar bsdk',
  'gandu ko ban',
  'chu sa',
  'lund',
  'bhenchod',
  'madarchod',
  'gadha',
  'kutta',
  'bitch',
  'asshole',
  'you are stupid',
  'kasto ramro xa',
  'malai khandaina',
  'what is the weather today',
];
for (const c of cases) {
  const l = detectLanguage(c);
  const g = detectGaali(c);
  console.log(`${JSON.stringify(c)} -> lang=${l} gaali=${g.hasGaali} (${g.count}) galiLang=${g.lang}`);
}
