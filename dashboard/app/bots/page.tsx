// language: TypeScript, dashboard — Bot Selector Hub (/bots)
import { getSession } from '@/lib/session';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Zap, Music, Users, Bot, Wifi } from 'lucide-react';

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

  return (
    <div className="min-h-screen bg-bg">
      <div className="ml-64">
        <header className="border-b border-border bg-surface sticky top-0 z-20">
          <div className="flex items-center justify-between px-6 py-4">
            <div>
              <h1 className="font-display font-bold text-xl">Bot Hub</h1>
              <p className="text-text-muted text-sm">Add bots to your servers and manage each one from its dedicated dashboard.</p>
            </div>
            <Link
              href="/api/auth/login"
              className="px-4 py-2 rounded-lg bg-accent text-[#0a0a0f] font-bold text-sm hover:bg-accent-hover transition-colors"
            >
              Add Bot via Discord OAuth
            </Link>
          </div>
        </header>

        <main className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {BOTS.map((bot) => (
              <Link
                key={bot.id}
                href={bot.route}
                className="card p-5 hover:border-accent/50 transition-all group"
              >
                <div className={`w-12 h-12 rounded-xl ${bot.color}/20 flex items-center justify-center mb-5 group-hover:${bot.color} transition-colors`}>
                  <bot.icon size={22} className={`${bot.color}`} />
                </div>
                <h3 className="font-display font-bold text-lg mb-1">{bot.name}</h3>
                <p className="text-[12px] text-text-secondary leading-relaxed mb-5">{bot.desc}</p>
                <div className="grid grid-cols-2 gap-3">
                  <button className="btn btn-secondary text-xs w-full">
                    Open Dashboard
                  </button>
                  <span className="flex items-center justify-center gap-1 text-[10px]">
                    <Wifi size={10} className="text-success" />
                    <span className="text-success font-bold">Online</span>
                  </span>
                </div>
              </Link>
            ))}
          </div>

          <div className="mt-10 card p-6 border-t-0">
            <h2 className="font-display font-bold text-lg mb-4">How to add a bot</h2>
            <ol className="list-decimal list-inside text-text-secondary text-sm space-y-2">
              <li>Click <strong>Add Bot via Discord OAuth</strong> above.</li>
              <li>Select the server where you have <strong>Manage Server</strong> permission.</li>
              <li>Authorize the bot — it will appear in your server immediately.</li>
              <li>Return here and click <strong>Open Dashboard</strong> on any bot card to configure it.</li>
            </ol>
          </div>
        </main>
      </div>
    </div>
  );
}
