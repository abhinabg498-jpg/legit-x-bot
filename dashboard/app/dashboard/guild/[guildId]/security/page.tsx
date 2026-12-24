// language: TypeScript, dashboard — security center
'use client';
import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { ShieldCheck, AlertTriangle, Users, List } from 'lucide-react';

interface Cfg {
  antinukeEnabled: boolean;
  antiraidEnabled: boolean;
  antispamEnabled: boolean;
  massMentionEnabled: boolean;
  massMentionThreshold: number;
  massMentionTimeoutHours: number;
  massMentionWhitelistRoles: string[];
  massMentionWhitelistChannels: string[];
  strikes: Array<{ userId: string; count: number }>;
  watches: Array<{ userId: string; emoji: string; enabled: boolean }>;
}

export default function SecurityCenter() {
  const params = useParams<{ guildId: string }>();
  const guildId = params.guildId;
  const [cfg, setCfg] = useState<Cfg | null>(null);

  useEffect(() => {
    fetch(`/api/guild/${guildId}/security`).then((r) => r.json()).then(setCfg);
  }, [guildId]);

  if (!cfg) {
    return <div className="text-text-muted py-10 text-center">Loading...</div>;
  }

  return (
    <div className="space-y-6 p-6">
      <h1 className="text-2xl font-semibold mb-1">Security Center</h1>
      <p className="text-text-muted text-sm mb-6">Master switches and enforcement rules.</p>
      <div className="bg-surface border border-border rounded-xl p-5 max-w-3xl">
        <ShieldCheck size={20} className="text-accent" />
        <h2 className="font-display font-bold text-lg">Protection Modules</h2>
      </div>
    </div>
  );
}
