// language: JavaScript — inspect connectionData fields
const fs = require('fs');
const src = fs.readFileSync('node_modules/@discordjs/voice/dist/index.mjs', 'utf8');

// Find where connectionData is fully set in SessionDescription handler
const sdIdx = src.indexOf('SessionDescription');
if (sdIdx !== -1) {
  // Find the full connectionData object assignment
  const section = src.slice(sdIdx, sdIdx + 2000);
  console.log(section);
}

console.log('==========');

// Find where dave session is created
const daveIdx = src.indexOf('createDaveSession');
if (daveIdx !== -1) {
  console.log('=== createDaveSession ===');
  console.log(src.slice(daveIdx - 100, daveIdx + 500));
}
