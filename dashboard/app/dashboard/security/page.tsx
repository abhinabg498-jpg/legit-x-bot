// language: TypeScript, dashboard — security picker
'use client';
import { useGuildJump, GuildPicker } from '../GuildPicker';

export default function Page() {
  const { guilds } = useGuildJump('security');
  return <GuildPicker guilds={guilds} section={'security'} />;
}