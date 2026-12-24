// language: JavaScript — extract exact <link rel=stylesheet> tags from prod HTML to see the truth
const r = await fetch('https://legit-x-dashboard.vercel.app/?v=' + Math.random().toString(36).slice(2), { redirect: 'follow' });
const h = await r.text();
const links = [...h.matchAll(/<link[^>]*stylesheet[^>]*>/g)].map((m) => m[0]);
console.log('stylesheet tags:');
for (const l of links) console.log(' ', l);
console.log('cache:', r.headers.get('x-vercel-cache'), '| age:', r.headers.get('age'));
console.log('x-vercel-id:', r.headers.get('x-vercel-id'));
