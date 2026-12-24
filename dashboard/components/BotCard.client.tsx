// language: TypeScript, dashboard — Bot card client component (inline SVGs, clickable)
'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';

const ICON_SVG: Record<string, string> = {
  zap: `<svg className="w-22 h-22" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>`,
  music: `<svg className="w-22 h-22" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2" /></svg>`,
  users: `<svg className="w-22 h-22" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" /></svg>`,
  bot: `<svg className="w-22 h-22" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>`,
};

interface BotCardProps {
  id: string;
  name: string;
  iconKey: string;
  color: string;
  desc: string;
  route: string;
}

export default function BotCard({ id, name, iconKey, color, desc, route }: BotCardProps) {
  const [isOnline, setIsOnline] = useState<boolean | null>(null);
  const iconSvg = ICON_SVG[iconKey] || ICON_SVG.zap;

  useEffect(() => {
    let cancelled = false;
    fetch('/api/bots')
      .then((r) => r.json())
      .then((data: any) => {
        if (!cancelled && data.bots) {
          const b = data.bots.find((x: any) => x.botId === id);
          setIsOnline(b ? Boolean(b.online) : false);
        }
      })
      .catch(() => setIsOnline(false));
    return () => { cancelled = true; };
  }, [id]);

  const status = isOnline === null ? '—' : isOnline ? 'Online' : 'Offline';
  const statusColor = isOnline ? 'text-[#30C98B]' : 'text-[#F04452]';
  const dotColor = isOnline ? 'bg-[#30C98B]' : 'bg-[#F04452]';

  return (
    <a
      href={route}
      className="card p-6 hover:border-accent/60 transition-colors group block"
    >
      <div className={`w-12 h-12 rounded-xl ${color}/20 flex items-center justify-center mb-5 group-hover:${color} transition-colors border border-white/10`}>
        <div dangerouslySetInnerHTML={{ __html: iconSvg }} />
      </div>
      <h3 className="font-bold text-lg mb-1">{name}</h3>
      <p className="text-[12px] text-white/60 leading-relaxed mb-5">{desc}</p>
      <div className="grid grid-cols-2 gap-3">
        <button className="btn-secondary w-full text-xs">
          Open Dashboard
        </button>
        <span className="flex items-center justify-center gap-1 text-[10px]">
          <span className={`w-1.5 h-1.5 rounded-full ${dotColor}`} />
          <span className={`text-[10px] font-bold ${statusColor}`}>{status}</span>
        </span>
      </div>
    </a>
  );
}
