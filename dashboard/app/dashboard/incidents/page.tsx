// language: TypeScript, dashboard — incidents picker
'use client';
import { useGuildJump, GuildPicker } from '../GuildPicker';

export default function Page() {
  const { guilds } = useGuildJump('incidents');
  return <GuildPicker guilds={guilds} section={'incidents'} />;
}