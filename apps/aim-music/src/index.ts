// language: TypeScript, bot: AIM MUSIC — entrypoint
// Player: DisTube (pure JS, in-process) — no Lavalink, no Java, no external node.
import { bootstrapBot, GatewayIntentBits } from '@legitx/shared';
import { Partials, ActivityType } from 'discord.js';
import { DisTube } from 'distube';
import { YouTubePlugin } from '@distube/youtube';
import { registerMusicCommands } from './commands.js';
import { registerMusicEvents } from './events.js';
// AI chat on the music bot too — every member talks to it by mentioning @AIM MUSIC
import { registerTalksHandlers } from '@legitx/talks-handlers';

export let distube: DisTube;

await bootstrapBot({
  name: 'aim-music',
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildVoiceStates,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
  ],
  partials: [Partials.Message, Partials.Channel],
  presence: () => ({ name: '🎵 THE BEST MUSIC BY LEGIT AIM', type: ActivityType.Listening, state: '🎧 /play · /search · /skip · /stop · /queue · /volume · /loop · /shuffle · /nowplaying | YouTube streaming | Dashboard: legit-x-dashboard.vercel.app', status: 'online' as const }),
  heartbeat: { botId: 'aim-music', name: 'AIM MUSIC' },
  setup: async ({ client, log }) => {
    distube = new DisTube(client, {
      plugins: [new YouTubePlugin()],
      emitNewSongOnly: true,
      savePreviousSongs: true,
      nsfw: true,
      ffmpeg: {
        path: process.env.FFMPEG_PATH
          ? process.env.FFMPEG_PATH + '\\ffmpeg.exe'
          : 'ffmpeg',
      },
    });

    registerMusicCommands(client, distube);
    registerMusicEvents(client, distube);
    log.info('AIM MUSIC ready (DisTube)');
  },
});
