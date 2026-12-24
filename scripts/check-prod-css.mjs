// language: JavaScript — verify prod dashboard serves the fixed CSS build
const base = 'https://legit-x-dashboard.vercel.app';
const r = await fetch(base + '/?cb=' + Math.random(), { redirect: 'follow' });
const h = await r.text();
const hashes = [...new Set([...h.matchAll(/css\/([a-f0-9]+)\.css/g)].map((m) => m[1]))];
console.log('home status:', r.status, '| css hashes:', JSON.stringify(hashes), '| cache:', r.headers.get('x-vercel-cache'));
for (const hash of hashes) {
  const c = await fetch(`${base}/_next/static/css/${hash}.css`);
  const b = await c.text();
  console.log(hash, '→', c.status, '|', b.length, 'bytes | .flex{:', b.includes('.flex{'), '| nav-item:', b.includes('nav-item'), '| card:', b.includes('.card'));
}
console.log('NEW build css (6fdcdff0):', (await fetch(base + '/_next/static/css/6fdcdff091df818a.css')).status);
