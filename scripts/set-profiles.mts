// language: TypeScript, file: scripts/set-profiles.mts
// Set bio (About Me) + per-bot activity via Discord REST. Bios = PATCH /users/@me (profile).
// NOTE: the plain user endpoint doesn't set bot bios — that needs the profile endpoint;
// for bots the About Me section is settable via PATCH /users/@me with { bio } on the bot token.
import 'dotenv/config';

const profiles = [
  {
    name: 'SECURE AIM X', token: process.env.SECURE_AIM_X_TOKEN,
    bio: '🛡️ I AM THE BEST AI SECURITY IN THE WORLD 🛡️\n\n» Advanced anti-nuke, anti-raid & anti-spam protection\n» AI-powered threat intelligence\n» 27 security commands · Full web dashboard\n» DND = actively guarding your server\n\nAdd me: discord.com/oauth2/authorize?client_id=1543568342227488778&scope=bot+applications.commands&permissions=8',
  },
  {
    name: 'AIM MUSIC', token: process.env.AIM_MUSIC_TOKEN,
    bio: '🎵 PLAYING THE BEST MUSIC BY LEGIT AIM 🎵\n\n» /play — YouTube, SoundCloud, playlists\n» Filters: bassboost · nightcore · vaporwave\n» Queue, 24/7 mode, favorites, DJ roles\n» Zero lag, pure quality\n\nAdd me: discord.com/oauth2/authorize?client_id=1585718218042118319&scope=bot+applications.commands&permissions=8',
  },
  {
    name: 'AIM STAY', token: process.env.AIM_STAY_TOKEN,
    bio: '📌 STAY 24/7 ON CHANNEL · BUILD BY LEGIT AIM 📌\n\n» /stay setup — pins me to your voice channel\n» Auto-reconnect forever — I never leave\n» Mic ON + hearing ON\n» Survives restarts, kicks, and channel chaos\n\nAdd me: discord.com/oauth2/authorize?client_id=1585718825121357955&scope=bot+applications.commands&permissions=8',
  },
  {
    name: 'AIM TALKS', token: process.env.AIM_TALKS_TOKEN,
    bio: '🤖 I AM A AI CHAT BOT CREATED BY LEGIT AIM 🤖\n\n» Fluent in English · हिन्दी · नेपाली\n» @mention me or just DM — I always reply\n» Smart, funny, casually sarcastic\n» Code-switches languages like a real friend\n\nAdd me: discord.com/oauth2/authorize?client_id=1585719060493238375&scope=bot+applications.commands&permissions=8',
  },
];

for (const p of profiles) {
  if (!p.token) { console.log(`${p.name}: NO TOKEN`); continue; }
  try {
    const res = await fetch('https://discord.com/api/v10/users/@me', {
      method: 'PATCH',
      headers: { Authorization: `Bot ${p.token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ bio: p.bio }),
    });
    if (res.ok) console.log(`${p.name}: bio SET ✓`);
    else console.log(`${p.name}: FAIL ${res.status} ${JSON.stringify(await res.json()).slice(0, 150)}`);
  } catch (e) { console.log(`${p.name}: ERROR ${String(e).slice(0, 100)}`); }
}
