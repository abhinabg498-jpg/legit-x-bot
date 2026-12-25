// language: TypeScript, dashboard — Bot Selector Hub (/bots)
import { getSession } from '@/lib/session';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import BotCard from '@/components/BotCard.client';

const BOTS = [
  {
    id: 'secure-aim-x',
    name: 'SECURE AIM X',
    iconKey: 'zap',
    color: 'text-accent',
    desc: 'AI security guard — mass-mention protection, anti-nuke, auto-mod, tickets',
    route: '/dashboard/bots/secure-aim-x',
  },
  {
    id: 'aim-stay',
    name: 'AIM STAY',
    iconKey: 'users',
    color: 'text-emerald-400',
    desc: '24/7 voice presence — stays in your VC and auto-reconnects',
    route: '/dashboard/bots/aim-stay',
  },
  {
    id: 'aim-music',
    name: 'AIM MUSIC',
    iconKey: 'music',
    color: 'text-purple-400',
    desc: '24/7 online music player — queues, filters, DJ controls, radio mode',
    route: '/dashboard/bots/aim-music',
  },
  {
    id: 'aim-talks',
    name: 'AIM TALKS',
    iconKey: 'bot',
    color: 'text-blue-400',
    desc: 'AI chatbot — English, Romanized Nepali & Nepali (Devanagari) with unlimited roast-back',
    route: '/dashboard/bots/aim-talks',
  },
];

export default async function BotsHub() {
  const session = await getSession();
  if (!session?.isLoggedIn) redirect('/login');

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
            {BOTS.map((bot) => (
              <BotCard key={bot.id} {...bot} />
            ))}
          </div>

          <div className="mt-12 card p-6 border-t-0">
            <h2 className="font-bold text-lg mb-4">How to add a bot</h2>
            <ol className="list-decimal list-inside text-white/60 text-sm space-y-2">
              <li>You're already logged in — select any bot card above to open its dashboard.</li>
              <li>To add a bot to a new server, use the <strong>Invite</strong> button inside each bot's dashboard.</li>
              <li>Each bot has its own dashboard: /dashboard/bots/secure-aim-x, /dashboard/bots/aim-stay, /dashboard/bots/aim-music, /dashboard/bots/aim-talks.</li>
            </ol>
          </div>
        </main>
      </div>
    </div>
  );
}
