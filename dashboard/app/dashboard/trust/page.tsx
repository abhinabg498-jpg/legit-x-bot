// language: TypeScript, dashboard — trust picker
'use client';
import { useGuildJump, GuildPicker } from '../GuildPicker';

export default function Page() {
  const { guilds } = useGuildJump('trust');
  return <GuildPicker guilds={guilds} section={'trust'} />;
}