// language: TypeScript, dashboard — home redirect + login page
'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function Home() {
  const router = useRouter();
  useEffect(() => {
    // check if logged in → dashboard; otherwise show login
    fetch('/api/guilds').then((r) => {
      if (r.ok) router.push('/dashboard/servers');
      else router.push('/login');
    });
  }, [router]);
  return null;
}
