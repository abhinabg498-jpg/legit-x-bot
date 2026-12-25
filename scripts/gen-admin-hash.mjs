import crypto from 'node:crypto';
const pw = process.argv[2];
const salt = crypto.randomBytes(16).toString('hex');
const key = crypto.scryptSync(pw, salt, 64).toString('hex');
console.log(`${salt}:${key}`);
