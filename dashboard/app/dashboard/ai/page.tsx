// language: TypeScript, dashboard — ai picker
'use client';
import { useGuildJump, GuildPicker } from '../GuildPicker';

export default function Page() {
  const { guilds } = useGuildJump('ai');
  return <GuildPicker guilds={guilds} section={'ai'} />;
}