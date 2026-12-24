// language: TypeScript, dashboard — login page
import { redirect } from 'next/navigation';

export const dynamic = 'force-dynamic';

export default async function Login() {
  // session check happens at request time; a missing session secret on a
  // cold preview just means "not logged in"
  let loggedIn = false;
  try {
    const { getSession } = await import('@/lib/session');
    const session = await getSession();
    loggedIn = !!session.isLoggedIn;
  } catch { /* no env configured yet */ }
  if (loggedIn) redirect('/dashboard/servers');

  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <div className="w-14 h-14 rounded-2xl bg-accent flex items-center justify-center font-bold text-white text-lg mx-auto mb-4">LX</div>
          <h1 className="text-2xl font-semibold">LEGIT X</h1>
          <p className="text-text-muted text-sm mt-1">Security Console for SECURE AIM X</p>
        </div>
        <a href="/api/auth/login"
          className="w-full flex items-center justify-center gap-3 bg-[#5865F2] hover:bg-[#4752c4] text-white font-medium py-3 rounded-xl transition-colors">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M20.32 4.37a19.8 19.8 0 0 0-4.93-1.51 13.78 13.78 0 0 0-.64 1.28 18.27 18.27 0 0 0-5.5 0 12.64 12.64 0 0 0-.64-1.28h-.05A19.74 19.74 0 0 0 3.64 4.4 20.15 20.15 0 0 0 .11 18.06a19.9 19.9 0 0 0 6.04 3.03c.46-.62.87-1.28 1.22-1.97a12.8 12.8 0 0 1-1.93-.92c.16-.12.32-.24.47-.37a14.17 14.17 0 0 0 12.18 0c.15.13.31.25.47.37-.6.36-1.25.67-1.93.92.35.69.76 1.35 1.22 1.97a19.84 19.84 0 0 0 6.04-3.03 20.1 20.1 0 0 0-3.57-13.66ZM8.02 15.33c-1.18 0-2.16-1.08-2.16-2.42 0-1.33.95-2.42 2.16-2.42 1.21 0 2.18 1.1 2.16 2.42 0 1.34-.95 2.42-2.16 2.42Zm7.96 0c-1.18 0-2.16-1.08-2.16-2.42 0-1.33.95-2.42 2.16-2.42 1.21 0 2.18 1.1 2.16 2.42 0 1.34-.95 2.42-2.16 2.42Z"/></svg>
          Continue with Discord
        </a>
        <p className="text-xs text-text-muted text-center mt-6">
          Requires Manage Server permission in at least one server.
        </p>
      </div>
    </div>
  );
}
