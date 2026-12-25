// language: TypeScript, dashboard — login page with BOTH Discord OAuth and Admin email/password
'use client';
// Client component — the admin form uses onSubmit; a server component here crashed /login with HTTP 500.

export default function Login() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#0a0a0f]">
      <div className="w-full max-w-md p-6">
        <div className="text-center mb-10">
          <div className="w-16 h-16 rounded-2xl bg-accent flex items-center justify-center font-bold text-white text-2xl mx-auto mb-4 shadow-accent-glow">
            LX
          </div>
          <h1 className="font-display font-bold text-3xl text-text-primary">LEGIT X</h1>
          <p className="text-text-muted text-sm mt-2">Sign in to your dashboard</p>
        </div>

        <div className="space-y-4">
          {/* Discord OAuth */}
          <div className="border-t border-border pt-6">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-text-muted mb-4 text-center">
              Or continue with Discord
            </p>
            <a
              href="/api/auth/login"
              className="w-full flex items-center justify-center gap-3 bg-[#5865F2] hover:bg-[#4752c4] text-white font-medium py-3.5 rounded-xl transition-colors"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M20.32 4.37a19.8 19.8 0 0 0-4.93-1.51 13.78 13.78 0 0 0-.64 1.28 18.27 18.27 0 0 0-5.5 0 12.64 12.64 0 0 0-.64-1.28h-.05A19.74 19.74 0 0 0 3.64 4.4 20.15 20.15 0 0 0 .11 18.06a19.9 19.9 0 0 0 6.04 3.03c.46-.62.87-1.28 1.22-1.97a12.8 12.8 0 0 1-1.93-.92c.16-.12.32-.24.47-.37a14.17 14.17 0 0 0 12.18 0c.15.13.31.25.47.37-.6.36-1.25.67-1.93.92.35.69.76 1.35 1.22 1.97a19.84 19.84 0 0 0 6.04-3.03 20.1 20.1 0 0 0-3.57-13.66ZM8.02 15.33c-1.18 0-2.16-1.08-2.16-2.42 0-1.33.95-2.42 2.16-2.42 1.21 0 2.18 1.1 2.16 2.42 0 1.34-.95 2.42-2.16 2.42Zm7.96 0c-1.18 0-2.16-1.08-2.16-2.42 0-1.33.95-2.42 2.16-2.42 1.21 0 2.18 1.1 2.16 2.42 0 1.34-.95 2.42-2.16 2.42Z"/></svg>
              Login with Discord
            </a>
            <p className="text-[11px] text-text-muted text-center mt-3">
              Shows only servers where you have Manage Server or Administrator.
            </p>
          </div>

          <div className="border-t border-border pt-6">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-text-muted mb-4 text-center">
              Admin Portal
            </p>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const form = e.currentTarget as HTMLFormElement;
                const fd = new FormData(form);
                const email = fd.get('email') as string;
                const password = fd.get('pass') as string;
                const r = await fetch('/api/auth/admin-login', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ email, password }),
                });
                if (r.ok) {
                  window.location.href = '/bots';
                } else {
                  const errEl = document.getElementById('admin-error');
                  if (errEl) errEl.textContent = 'Invalid email or password';
                }
              }}
              className="space-y-3"
            >
              <div className="flex flex-col gap-1.5">
                <label className="text-[11px] font-medium text-text-secondary">Email</label>
                <input
                  name="email"
                  type="email"
                  placeholder="you@example.com"
                  required
                  className="w-full px-3 py-2.5 rounded-lg bg-[#0a0a0f] border border-border text-text-primary focus:border-accent focus:outline-none transition-colors"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-[11px] font-medium text-text-secondary">Password</label>
                <input
                  name="pass"
                  type="password"
                  placeholder="••••••••"
                  required
                  className="w-full px-3 py-2.5 rounded-lg bg-[#0a0a0f] border border-border text-text-primary focus:border-accent focus:outline-none transition-colors"
                />
              </div>
              <p id="admin-error" className="text-[10px] text-danger"></p>
              <button
                type="submit"
                className="w-full py-3.5 rounded-lg bg-accent text-[#0a0a0f] font-bold uppercase tracking-wider text-[11px] hover:bg-accent-hover transition-colors shadow-accent-glow"
              >
                Sign in as Admin
              </button>
            </form>
            <p className="text-[11px] text-text-muted text-center mt-2">
              Root access for the dashboard owner. Full control across all servers.
            </p>
          </div>

          <a
            href="https://discord.gg/xc4vCKXdUN"
            target="_blank"
            rel="noopener noreferrer"
            className="w-full flex items-center justify-center gap-2.5 py-3 rounded-xl border border-[#5865F2]/60 bg-[#5865F2]/10 text-[#a5b4fc] hover:bg-[#5865F2]/20 hover:border-[#5865F2] transition-colors text-sm font-semibold"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M20.32 4.37a19.8 19.8 0 0 0-4.93-1.51 13.78 13.78 0 0 0-.64 1.28 18.27 18.27 0 0 0-5.5 0 12.64 12.64 0 0 0-.64-1.28h-.05A19.74 19.74 0 0 0 3.64 4.4 20.15 20.15 0 0 0 .11 18.06a19.9 19.9 0 0 0 6.04 3.03c.46-.62.87-1.28 1.22-1.97a12.8 12.8 0 0 1-1.93-.92c.16-.12.32-.24.47-.37a14.17 14.17 0 0 0 12.18 0c.15.13.31.25.47.37-.6.36-1.25.67-1.93.92.35.69.76 1.35 1.22 1.97a19.84 19.84 0 0 0 6.04-3.03 20.1 20.1 0 0 0-3.57-13.66ZM8.02 15.33c-1.18 0-2.16-1.08-2.16-2.42 0-1.33.95-2.42 2.16-2.42 1.21 0 2.18 1.1 2.16 2.42 0 1.34-.95 2.42-2.16 2.42Zm7.96 0c-1.18 0-2.16-1.08-2.16-2.42 0-1.33.95-2.42 2.16-2.42 1.21 0 2.18 1.1 2.16 2.42 0 1.34-.95 2.42-2.16 2.42Z"/></svg>
            Join our Discord Server
          </a>
        </div>

        <p className="mt-8 text-[10px] text-text-muted text-center">
          LEGIT X BOTS · Dashboard hosted on Vercel + Neon
        </p>
      </div>
    </div>
  );
}
