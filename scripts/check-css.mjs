// language: JavaScript — check live dashboard CSS delivery (v2, follows prod alias)
(async () => {
  const base = 'https://legit-x-dashboard.vercel.app';
  const r = await fetch(base + '/dashboard/servers', { redirect: 'follow' });
  const html = await r.text();
  const links = [...html.matchAll(/href="(\/_next\/static\/css\/[^"]+\.css)"/g)].map((m) => m[1]);
  console.log('css files:', JSON.stringify(links));
  for (const p of links) {
    const c = await fetch(base + p);
    const b = await c.text();
    console.log(p.slice(-30), 'size:', b.length, '| .flex{:', b.includes('.flex{'), '| nav-item:', b.includes('nav-item'), '| card:', b.includes('.card'));
  }
  // deployment protection check
  console.log('final url:', r.url, '| status:', r.status);
})();
