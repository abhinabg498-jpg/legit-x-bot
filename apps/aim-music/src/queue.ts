// language: TypeScript, bot: AIM MUSIC — duration helper (queue persistence now handled by DisTube internally)
export function fmtDuration(secs: number): string {
  const s = Math.max(0, Math.floor(secs || 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}` : `${m}:${String(sec).padStart(2, '0')}`;
}

export function progressBar(current: number, total: number, size = 12): string {
  const pct = total > 0 ? Math.min(1, current / total) : 0;
  const filled = Math.round(pct * size);
  return '█'.repeat(filled) + '░'.repeat(size - filled);
}
