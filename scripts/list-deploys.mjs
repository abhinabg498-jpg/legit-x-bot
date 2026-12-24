// language: JavaScript — list today's deployments with commit SHAs via Vercel CLI
import { execSync } from 'node:child_process';
const raw = execSync('vercel ls --json', { shell: true, maxBuffer: 20 * 1024 * 1024 }).toString();
const j = JSON.parse(raw.slice(raw.indexOf('{')));
for (const d of j.deployments.slice(0, 6)) {
  console.log(
    d.url.slice(8, 48),
    '| sha:', (d.meta?.githubCommitSha ?? '').slice(0, 8),
    '| msg:', (d.meta?.githubCommitMessage ?? '-').slice(0, 50),
    '| current:', d.current,
  );
}
