// language: JavaScript, file: scripts/check-commands.mjs — verify bot tokens + registered commands
import 'dotenv/config';

const bots = [
  ['SECURE AIM X', process.env.SECURE_AIM_X_TOKEN],
  ['AIM MUSIC', process.env.AIM_MUSIC_TOKEN],
  ['AIM STAY', process.env.AIM_STAY_TOKEN],
  ['AIM TALKS', process.env.AIM_TALKS_TOKEN],
];

for (const [name, token] of bots) {
  if (!token) { console.log(`${name} -> no token in .env`); continue; }
  try {
    const me = await fetch('https://discord.com/api/v10/users/@me', { headers: { Authorization: `Bot ${token}` } }).then((r) => r.json());
    if (!me.id) { console.log(`${name} -> TOKEN INVALID: ${JSON.stringify(me).slice(0, 100)}`); continue; }
    const cmds = await fetch(`https://discord.com/api/v10/applications/${me.id}/commands`, { headers: { Authorization: `Bot ${token}` } }).then((r) => r.json());
    console.log(`${name} -> bot=${me.username} globalCommands=${Array.isArray(cmds) ? cmds.length : '?'} [${Array.isArray(cmds) ? cmds.map((c) => c.name).join(', ') : ''}]`);
  } catch (e) {
    console.log(`${name} -> ERROR ${String(e).slice(0, 120)}`);
  }
}
