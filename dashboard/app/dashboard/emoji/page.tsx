// language: TypeScript, dashboard — emoji picker
'use client';
import { useGuildJump, GuildPicker } from '../GuildPicker';

export default function Page() {
  const { guilds } = useGuildJump('emoji');
  return <GuildPicker guilds={guilds} section={'emoji'} />;
}