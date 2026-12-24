// language: TypeScript, dashboard — Next.js not-found page (App Router)
import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#0a0a0f] text-text-primary">
      <div className="card max-w-md w-full p-8 text-center border border-border/50">
        <div className="w-12 h-12 rounded-full bg-surface flex items-center justify-center mx-auto mb-4 text-text-muted">
          404
        </div>
        <h2 className="font-display font-bold text-lg mb-2">Page not found</h2>
        <p className="text-text-secondary text-sm mb-6">
          The page you're looking for doesn't exist. Head back to the dashboard.
        </p>
        <Link
          href="/"
          className="w-full py-3 rounded-lg bg-accent text-[#0a0a0f] font-bold hover:bg-accent-hover transition-colors"
        >
          Go home
        </Link>
      </div>
    </div>
  );
}
