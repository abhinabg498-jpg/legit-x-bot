// language: JavaScript — set exact presence text per operator spec (one-shot patcher)
const fs = require('fs');

const patches = [
  // SECURE AIM X — "I AM THE BEST AI SECURITY IN THE WORLD" + DND
  ['apps/secure-aim-x/src/index.ts',
   /presence: \(\) => \(\{[^}]*?\}\),/s,
   "presence: () => ({ name: '🛡️ THE BEST AI SECURITY IN THE WORLD', type: ActivityType.Watching, state: '🛡️ Protecting your server 24/7', status: 'dnd' as const }),"],
  // AIM MUSIC — "PLAYING THE BEST MUSIC BY LEGIT AIM", online
  ['apps/aim-music/src/index.ts',
   /presence: \(\) => \(\{[^}]*?\}\),/s,
   "presence: () => ({ name: '🎵 THE BEST MUSIC BY LEGIT AIM', type: ActivityType.Listening, state: '🎧 /play to start', status: 'online' as const }),"],
  // AIM STAY — "STAY 24/7 ON CHANNEL, BUILD BY LEGIT AIM" + DND
  ['apps/aim-stay/src/index.ts',
   /presence: \(\) => \(\{[^}]*?\}\),/s,
   "presence: () => ({ name: '📌 STAY 24/7 ON CHANNEL · BUILD BY LEGIT AIM', type: ActivityType.Custom, state: '📌 24/7 in your voice channel — I never leave', status: 'dnd' as const }),"],
  // AIM TALKS — "I AM A AI CHAT BOT CREATED BY LEGIT AIM", online
  ['apps/aim-talks/src/index.ts',
   /presence: \(\) => \(\{[^}]*?\}\),/s,
   "presence: () => ({ name: '🤖 AI CHAT BOT CREATED BY LEGIT AIM', type: ActivityType.Playing, state: '💬 @mention or DM me — EN/हिन्दी/नेपाली', status: 'online' as const }),"],
];

for (const [path, re, replacement] of patches) {
  let s = fs.readFileSync(path, 'utf8');
  if (re.test(s)) { fs.writeFileSync(path, s.replace(re, replacement)); console.log(path, '-> patched'); }
  else console.log(path, '-> NOT FOUND');
}
