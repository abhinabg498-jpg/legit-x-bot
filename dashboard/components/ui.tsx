// language: TypeScript, dashboard — premium UI kit: toast, modal, confirm, skeleton, empty, error, spinner
'use client';
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X, CheckCircle2, AlertTriangle, XCircle, Info, Loader2 } from 'lucide-react';

/* ---------------- toast system ---------------- */

type ToastKind = 'success' | 'error' | 'warning' | 'info';
interface Toast { id: number; kind: ToastKind; title: string; desc?: string }

const ToastCtx = createContext<{ push: (kind: ToastKind, title: string, desc?: string) => void }>({ push: () => {} });
export const useToast = () => useContext(ToastCtx);

const toastIcon: Record<ToastKind, typeof CheckCircle2> = { success: CheckCircle2, error: XCircle, warning: AlertTriangle, info: Info };
const toastColor: Record<ToastKind, string> = {
  success: 'text-success', error: 'text-danger', warning: 'text-warning', info: 'text-info',
};

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const idRef = useRef(0);

  const push = useCallback((kind: ToastKind, title: string, desc?: string) => {
    const id = ++idRef.current;
    setToasts((t) => [...t, { id, kind, title, desc }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4200);
  }, []);

  return (
    <ToastCtx.Provider value={{ push }}>
      {children}
      <div className="fixed bottom-4 right-4 z-[100] space-y-2 w-[340px] max-w-[calc(100vw-2rem)]">
        <AnimatePresence>
          {toasts.map((t) => {
            const Icon = toastIcon[t.kind];
            return (
              <motion.div key={t.id}
                initial={{ opacity: 0, y: 12, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 8, scale: 0.97 }}
                transition={{ duration: 0.18, ease: 'easeOut' }}
                className="card !bg-elevated shadow-pop p-3 flex gap-2.5 items-start">
                <Icon size={16} className={`${toastColor[t.kind]} mt-0.5 shrink-0`} />
                <div className="min-w-0 flex-1">
                  <div className="text-[13px] font-medium leading-snug">{t.title}</div>
                  {t.desc && <div className="text-xs text-text-secondary mt-0.5 leading-snug">{t.desc}</div>}
                </div>
                <button onClick={() => setToasts((x) => x.filter((y) => y.id !== t.id))} className="text-text-muted hover:text-text-primary transition-colors"><X size={13} /></button>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </ToastCtx.Provider>
  );
}

/* ---------------- modal + confirm ---------------- */

export function Modal({ open, onClose, title, children, wide }: {
  open: boolean; onClose: () => void; title: string; children: React.ReactNode; wide?: boolean;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    if (open) window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center p-4">
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/65" onClick={onClose} />
          <motion.div initial={{ opacity: 0, scale: 0.96, y: 8 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.97, y: 4 }}
            transition={{ duration: 0.16, ease: 'easeOut' }}
            className={`relative card !bg-elevated shadow-pop w-full ${wide ? 'max-w-2xl' : 'max-w-md'} max-h-[85vh] flex flex-col`}>
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-border">
              <div className="font-display font-semibold text-[15px]">{title}</div>
              <button onClick={onClose} className="text-text-muted hover:text-text-primary transition-colors"><X size={16} /></button>
            </div>
            <div className="p-5 overflow-y-auto">{children}</div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

export function ConfirmDialog({ open, onClose, onConfirm, title, body, confirmLabel = 'Confirm', danger, loading }: {
  open: boolean; onClose: () => void; onConfirm: () => void;
  title: string; body: string; confirmLabel?: string; danger?: boolean; loading?: boolean;
}) {
  return (
    <Modal open={open} onClose={loading ? () => {} : onClose} title={title}>
      <p className="text-sm text-text-secondary leading-relaxed">{body}</p>
      <div className="flex gap-2 justify-end mt-5">
        <button className="btn-secondary" onClick={onClose} disabled={loading}>Cancel</button>
        <button className={danger ? 'btn-danger !bg-danger !text-white hover:!bg-danger/90' : 'btn-primary'} onClick={onConfirm} disabled={loading}>
          {loading && <Loader2 size={13} className="animate-spin" />}{loading ? 'Working…' : confirmLabel}
        </button>
      </div>
    </Modal>
  );
}

/* ---------------- states ---------------- */

export function Skeleton({ className = '' }: { className?: string }) {
  return <div className={`skeleton ${className}`} />;
}

export function Spinner({ size = 14 }: { size?: number }) {
  return <Loader2 size={size} className="animate-spin text-text-muted" />;
}

export function EmptyState({ icon: Icon, title, desc, action }: {
  icon: typeof LayoutPlaceholder; title: string; desc: string; action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center py-14 text-center">
      <div className="w-11 h-11 rounded-xl bg-elevated border border-border flex items-center justify-center mb-3">
        <Icon size={18} className="text-text-muted" />
      </div>
      <div className="text-sm font-medium mb-1">{title}</div>
      <div className="text-xs text-text-muted max-w-[320px] leading-relaxed mb-4">{desc}</div>
      {action}
    </div>
  );
}
const LayoutPlaceholder = Info;

export function ErrorState({ message, retry }: { message: string; retry?: () => void }) {
  return (
    <div className="card p-5 border-danger/30">
      <div className="flex items-start gap-3">
        <XCircle size={17} className="text-danger mt-0.5 shrink-0" />
        <div className="flex-1 min-w-0">
          <div className="text-sm font-medium text-danger">Something broke</div>
          <div className="text-xs text-text-secondary mt-1 leading-relaxed break-words">{message}</div>
          {retry && <button className="btn-secondary btn-sm mt-3" onClick={retry}>Retry</button>}
        </div>
      </div>
    </div>
  );
}

/* ---------------- primitives ---------------- */

export function Toggle({ checked, onChange, disabled, label }: {
  checked: boolean; onChange: (v: boolean) => void; disabled?: boolean; label?: string;
}) {
  return (
    <button role="switch" aria-checked={checked} aria-label={label} disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`w-9 h-5 rounded-full transition-colors duration-150 relative shrink-0 disabled:opacity-40 ${checked ? 'bg-accent' : 'bg-border-strong'}`}>
      <span className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform duration-150 ${checked ? 'translate-x-[18px]' : 'translate-x-0.5'}`} />
    </button>
  );
}

export function PageHeader({ title, desc, actions }: { title: string; desc?: string; actions?: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 mb-6">
      <div className="min-w-0">
        <h1 className="font-display font-bold text-xl tracking-tight">{title}</h1>
        {desc && <p className="text-[13px] text-text-secondary mt-1">{desc}</p>}
      </div>
      {actions && <div className="flex gap-2 shrink-0">{actions}</div>}
    </div>
  );
}

export function StatCard({ label, value, sub, icon: Icon, tone }: {
  label: string; value: string | number; sub?: string; icon: typeof Info; tone?: 'default' | 'danger' | 'success' | 'warning';
}) {
  const toneCls = tone === 'danger' ? 'text-danger' : tone === 'success' ? 'text-success' : tone === 'warning' ? 'text-warning' : 'text-text-secondary';
  return (
    <div className="card card-hover p-4">
      <div className="flex items-center justify-between mb-2">
        <span className="text-2xs font-medium uppercase tracking-wider text-text-muted">{label}</span>
        <Icon size={15} className={toneCls} />
      </div>
      <div className="font-display font-bold text-2xl leading-none tabular-nums">{value}</div>
      {sub && <div className="text-2xs text-text-muted mt-1.5">{sub}</div>}
    </div>
  );
}

export function SeverityBadge({ severity }: { severity: string }) {
  const map: Record<string, string> = { low: 'badge-gray', medium: 'badge-amber', high: 'badge-red', critical: 'badge-red !bg-danger/20' };
  return <span className={map[severity] ?? 'badge-gray'}>{severity}</span>;
}

export function timeAgo(iso: string | Date): string {
  const d = typeof iso === 'string' ? new Date(iso) : iso;
  const s = Math.floor((Date.now() - d.getTime()) / 1000);
  if (s < 60) return `${s}s ago`;
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
}
