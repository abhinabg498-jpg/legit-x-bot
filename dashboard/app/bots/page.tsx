// language: TypeScript, dashboard — Bot Selector Hub (/bots) with real status
import { useState, useEffect } from 'react';
import { getSession } from '@/lib/session';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Zap, Music, Users, Bot, Wifi } from 'lucide.react';

const BOTS = [
  {
    id: 'secure-aim-x',
    name: 'SECURE AIM X',
    icon: Zap,
    color: 'text-accent',
    desc: 'AI security guard — mass-mention protection, anti-nuke, auto-mod, tickets',
    route: '/dashboard/secure-aim-x',
  },
  {
    id: 'aim-stays',
    name: 'AIM STAYS',
    icon: Users,
    color: 'text-emerald-400',
    desc: '24/7 voice presence & screen share — never leaves your VC',
    route: '/dashboard/aim-stays',
  },
  {
    id: 'aim-music',
    name: 'AIM MUSIC',
    icon: Music,
    color: 'text-purple-400',
    desc: '24/7 music player — queues, filters, DJ controls, radio mode',
    route: '/dashboard/aim-music',
  },
  {
    id: 'aim-talks',
    name: 'AIM TALKS',
    icon: Bot,
    color: 'text-blue-400',
    desc: 'Trilingual AI chatbot — EN / हिंदी / नेपाली with roast-back',
    route: '/dashboard/aim-talks',
  },
];

export default async function BotsHub() {
  let session;
  try {
    session = await getSession();
  } catch {
    session = { isLoggedIn: false };
  }
  if (!session?.isLoggedIn) redirect('/login');

  const [botStatus, setBotStatus] = useState<Record<string, { online: boolean }>>({});

  useEffect(() => {
    let cancelled = false;
    fetch('/api/bots')
      .then((r) => r.json())
      .then((data: any) => {
        if (!cancelled && data.bots) {
          const map: Record<string, { online: boolean }> = {};
          data.bots.forEach((b: any) => { map[b.botId] = { online: b.online }; });
          setBotStatus(map);
        }
      })
      .catch(() => { /* silent */ });
    return () => { cancelled = true; };
  }, []);

  return (
    <div className="min-h-screen bg-[#0a0a0f]">
      <div className="ml-0">
        <header className="border-b border-white/10 bg-[#0a0a0f]/90 backdrop-blur sticky top-0 z-20">
          <div className="flex items-center justify-between px-6 py-4 max-w-7xl mx-auto">
            <div>
              <h1 className="font-bold text-xl">Bot Hub</h1>
              <p className="text-white/60 text-sm">Select a bot to manage — all four LEGIT X bots are listed below.</p>
            </div>
            <Link
              href="/api/auth/logout"
              className="px-4 py-2 rounded-lg border border-white/20 text-white/80 text-[13px] font-medium hover:bg-white/5 transition-colors"
            >
              Logout
            </Link>
          </div>
        </header>

        <main className="p-6 max-w-7xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {BOTS.map((bot) => {
              const isOnline = botStatus[bot.id]?.online ?? false;
              return (
                <Link
                  key={bot.id}
                  href={bot.route}
                  className="card p-6 hover:border-accent/60 transition-colors group block"
                >
                  <div className={`w-12 h-12 rounded-xl ${bot.color}/20 flex items-center justify-center mb-5 group-hover:${bot.color} transition-colors border border-white/10`}>
                    <bot.icon size={22} className={`${bot.color}`} />
                  </div>
                  <h3 className="font-bold text-lg mb-1">{bot.name}</h3>
                  <p className="text-[12px] text-white/60 leading-relaxed mb-5">{bot.desc}</p>
                  <div className="grid grid-cols-2 gap-3">
                    <button className="btn-secondary w-full text-xs">
                      Open Dashboard
                    </button>
                    <span className="flex items-center justify-center gap-1 text-[10px]">
                      <Wifi size={10} className={isOnline ? 'text-[#30C98B]' : 'text-[#F04452]'}/>
                      <span className={`text-[10px] font-bold ${isOnline ? 'text-[#30C98B]' : 'text-[#F04452]'}`}>
                        {isOnline ? 'Online' : 'Offline'}
                      </span>
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>

          <div className="mt-12 card p-6 border-t-0">
            <h2 className="font-bold text-lg mb-4">How to add a bot</h2>
            <ol className="list-decimal list-inside text-white/60 text-sm space-y-2">
              <li>You're already logged in — select any bot card above to open its dashboard.</li>
              <li>To add a bot to a new server, use the <strong>Invite</strong> button inside each bot's dashboard.</li>
              <li>Each bot has its own dedicated route: /dashboard/secure-aim-x, /dashboard/aim-stays, /dashboard/aim-music, /dashboard/aim-talks.</li>
            </ol>
          </div>
        </main>
      </div>
    </div>
  );
}
