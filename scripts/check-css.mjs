// language: JavaScript — check live dashboard CSS delivery
(async () => {
  const r = await fetch('https://legit-x-dashboard.vercel.app/dashboard/servers');
  const html = await r.text();
  const css = [...html.matchAll(/href="(\/_next\/[^"]+\.css[^"]*)"/g)].map((m) => m[1]);
  console.log('css links:', css.length ? css : 'NONE - CSS not linked!');
  if (css.length) {
    const c = await fetch('https://legit-x-dashboard.vercel.app' + css[0]);
    const body = await c.text();
    console.log('css size:', body.length, '| has .card rule:', body.includes('.card'), '| has bg token:', body.includes('08090B'));
  }
  // also check globals.css source locally compiled?
  console.log('html head snippet:', html.slice(html.indexOf('<head'), html.indexOf('</head>') > 0 ? html.indexOf('</head>') : 600).slice(0, 500));
})();
