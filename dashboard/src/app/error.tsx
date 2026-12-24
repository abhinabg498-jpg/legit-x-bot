// language: TypeScript, dashboard — Next.js error boundary (App Router)
// Renders when a route throws unexpectedly. Never leaks internals to the client.
'use client';

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-bg text-text-primary">
      <div className="card max-w-md w-full p-8 text-center border border-danger/30">
        <div className="w-10 h-10 rounded-full bg-danger/10 flex items-center justify-center mx-auto mb-4 text-danger">
          ⚠️
        </div>
        <h2 className="font-display font-bold text-lg mb-2">Something went wrong</h2>
        <p className="text-text-secondary text-sm mb-6">
          We hit an unexpected error. You can try refreshing the page.
        </p>
        <button
          onClick={() => reset()}
          className="w-full py-3 rounded-lg bg-accent text-[#0a0a0f] font-bold hover:bg-accent-hover transition-colors"
        >
          Try again
        </button>
        <button
          onClick={() => window.location.href = '/'}
          className="mt-3 w-full py-2 rounded-lg border border-border text-text-secondary hover:bg-elevated transition-colors text-sm"
        >
          Go home
        </button>
        {process.env.NODE_ENV === 'development' && error?.message && (
          <pre className="mt-6 text-[10px] text-text-muted text-left bg-[#0a0a0f] p-3 rounded overflow-x-auto">
            {error.message}
          </pre>
        )}
      </div>
    </div>
  );
}
