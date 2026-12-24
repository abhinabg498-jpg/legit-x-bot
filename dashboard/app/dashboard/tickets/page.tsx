// language: TypeScript, dashboard — tickets picker
'use client';
import { useGuildJump, GuildPicker } from '../GuildPicker';

export default function Page() {
  const { guilds } = useGuildJump('tickets');
  return <GuildPicker guilds={guilds} section={'tickets'} />;
}