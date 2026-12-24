// language: TypeScript, seed admin user into DashboardUser table
import crypto from 'node:crypto';
import { connectDb, getModels } from '@legitx/shared';

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const key = crypto.scryptSync(password, salt, 64).toString('hex');
  return salt + ':' + key;
}

async function main() {
  await connectDb();
  const models = getModels();
  const DashboardUser: any = models.DashboardUser;
  const email = 'aayussh560@gmail.com';
  const password = 'Aayush@123#';
  const hash = hashPassword(password);

  const [admin, created] = await DashboardUser.findOrCreate({
    where: { username: email },
    defaults: {
      discordId: 'admin_owner_001',
      username: email,
      globalName: 'Aayush',
      avatarUrl: null,
      accessTokenEnc: hash,
      refreshTokenEnc: null,
      tokenExpiresAt: null,
      isOwner: true,
    },
  });
  if (!created) {
    await admin.update({ accessTokenEnc: hash, isOwner: true });
    console.log('admin updated:', email);
  } else {
    console.log('admin created:', email);
  }
  process.exit(0);
}
main().catch((e) => { console.error(e); process.exit(1); });
