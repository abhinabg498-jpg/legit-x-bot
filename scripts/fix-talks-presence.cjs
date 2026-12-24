// language: JavaScript — patch AIM TALKS presence (one-shot)
const fs = require('fs');
const p = 'apps/aim-talks/src/index.ts';
let s = fs.readFileSync(p, 'utf8');
const re = /presence: \(\) => \(\{ name: '[^']*', type: ActivityType\.Listening \}\),/;
if (re.test(s)) {
  s = s.replace(re, "presence: () => ({ name: 'AI chat \u2014 LEGIT AIM', type: ActivityType.Listening, status: 'online' as const }),");
  fs.writeFileSync(p, s);
  console.log('talks presence patched');
} else console.log('pattern not found');
