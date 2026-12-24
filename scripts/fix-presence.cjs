// language: JavaScript — fix mangled presence lines + add status support (one-shot)
const fs = require('fs');

const fixes = [
  ['apps/secure-aim-x/src/index.ts', /presence: \(\) => \(\{[^}]*?\}\),/s,
   "presence: () => ({ name: 'over the server \u{1F6E1}\uFE0F', type: ActivityType.Watching, status: 'dnd' as const }),"],
  ['apps/aim-music/src/index.ts', /presence: \(\) => \(\{ name: '[^']*',\s*type: ActivityType\.[A-Za-z]+ \}\),/s,
   "presence: () => ({ name: '\u{1F3B5} /play', type: ActivityType.Listening, status: 'online' as const }),"],
];

for (const [path, re, replacement] of fixes) {
  const s = fs.readFileSync(path, 'utf8');
  if (re.test(s)) { fs.writeFileSync(path, s.replace(re, replacement)); console.log(path, '-> patched'); }
  else console.log(path, '-> pattern not found, skipped');
}

// AIM STAY: note text + always-reconnect
const stay = 'apps/aim-stay/src/index.ts';
let s = fs.readFileSync(stay, 'utf8');
s = s.replace(/presence: \(\) => \(\{[^}]*?\}\),/,
  "presence: () => ({ name: '\u{1F4CD} 24/7 voice — LEGIT AIM', type: ActivityType.Custom, state: 'LEGIT AIM 24/7', status: 'dnd' as const }),");
fs.writeFileSync(stay, s);
console.log('aim-stay presence patched');
