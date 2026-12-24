// language: JavaScript — inspect @discordjs/voice internals for screenshare
const fs = require('fs');
const src = fs.readFileSync('node_modules/@discordjs/voice/dist/index.mjs', 'utf8');

// Find connectionData structure
const cdIdx = src.indexOf('connectionData:');
if (cdIdx !== -1) {
  console.log('=== connectionData ===');
  console.log(src.slice(cdIdx - 200, cdIdx + 500));
}

// Find where state is set to ready
const readyIdx = src.indexOf('status: "ready"');
if (readyIdx !== -1) {
  console.log('=== ready state ===');
  console.log(src.slice(readyIdx - 300, readyIdx + 500));
}

// Find where socket is created in Networking
const sockIdx = src.indexOf('createSocket');
if (sockIdx !== -1) {
  console.log('=== createSocket ===');
  console.log(src.slice(sockIdx - 200, sockIdx + 500));
}

// Find send method on VoiceConnection
const sendIdx = src.indexOf('send(buffer)');
if (sendIdx !== -1) {
  console.log('=== send method ===');
  console.log(src.slice(sendIdx - 200, sendIdx + 300));
}
