// language: JavaScript — check DaveSession encrypt API
const { DaveSession } = require('@snazzah/davey');
const s = new DaveSession();
console.log('encrypt:', typeof s.encrypt);
console.log('encryptOpus:', typeof s.encryptOpus);
try {
  const r = s.encrypt(Buffer.alloc(100));
  console.log('encrypt result:', typeof r, r instanceof Buffer ? 'Buffer length: ' + r.length : r);
} catch(e) {
  console.log('encrypt error:', e.message.slice(0, 200));
}
