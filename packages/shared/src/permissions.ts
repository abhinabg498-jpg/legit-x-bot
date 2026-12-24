// language: TypeScript, package: @legitx/shared
// Discord permission utilities shared by bots and the dashboard API.
// discord.js is imported lazily — the dashboard stubs discord.js and must
// not crash on module load (it only uses DANGEROUS_PERMISSIONS metadata).

export const ADMIN = 1n << 3n; // Administrator bit

type MemberLike = {
  id: string;
  permissions: { has: (p: bigint | string) => boolean };
  guild?: { ownerId: string };
  roles?: { cache: { has: (id: string) => boolean } };
};

export function isAdmin(member: MemberLike): boolean {
  return member.permissions.has(ADMIN);
}

/** Dashboard/server-level authorization: owner OR administrator OR has a configured manager role. */
export function canManageGuild(member: MemberLike, managerRoleIds: string[] = []): boolean {
  if (member.guild && member.id === member.guild.ownerId) return true;
  if (member.permissions.has(ADMIN)) return true;
  return managerRoleIds.some((r) => member.roles?.cache.has(r));
}

/** Permission bit names → flags map for config UIs (stable Discord values). */
export const DANGEROUS_PERMISSIONS: Record<string, bigint> = {
  Administrator: 1n << 3n,
  ManageGuild: 1n << 5n,
  ManageRoles: 1n << 28n,
  ManageChannels: 1n << 4n,
  ManageWebhooks: 1n << 29n,
  ManageMessages: 1n << 13n,
  KickMembers: 1n << 1n,
  BanMembers: 1n << 2n,
  MentionEveryone: 1n << 17n,
};
