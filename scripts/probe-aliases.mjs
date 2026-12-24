// language: JavaScript — probe prod edge cache state + all aliases after alias reassignment
const bases = [
  'https://legit-x-dashboard.vercel.app',
  'https://legit-x-dashboard-dragoos-projects-0e6a5eed.vercel.app',
  'https://legit-x-dashboard-git-master-dragoos-projects-0e6a5eed.vercel.app',
];
for (const base of bases) {
  try {
    const r = await fetch(base + '/?v=' + Math.random().toString(36).slice(2), { redirect: 'follow', headers: { 'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' } });
    const h = await r.text();
    const hashes = [...new Set([...h.matchAll(/css\/([a-f0-9]+)\.css/g)].map((m) => m[1]))];
    const sso = h.includes('_vercel_sso') || h.includes('vercel.com/login');
    console.log(base.slice(8, 52), '→', r.status, '| sso:', sso, '| css:', JSON.stringify(hashes), '| cache:', r.headers.get('x-vercel-cache'));
  } catch (e) {
    console.log(base.slice(8, 52), 'ERR', String(e.cause?.code ?? e).slice(0, 50));
  }
}
