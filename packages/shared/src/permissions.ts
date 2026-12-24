// language: TypeScript, package: @legitx/shared
// Discord permission utilities shared by bots and the dashboard API.
import { PermissionsBitField, GuildMember } from 'discord.js';

export const ADMIN = PermissionsBitField.Flags.Administrator;

export function isAdmin(member: GuildMember): boolean {
  return member.permissions.has(ADMIN);
}

/** Dashboard/server-level authorization: owner OR administrator OR has a configured manager role. */
export function canManageGuild(member: GuildMember, managerRoleIds: string[] = []): boolean {
  if (member.id === member.guild.ownerId) return true;
  if (member.permissions.has(ADMIN)) return true;
  return managerRoleIds.some((r) => member.roles.cache.has(r));
}

/** Permission bit names → flags map for config UIs. */
export const DANGEROUS_PERMISSIONS: Record<string, bigint> = {
  Administrator: PermissionsBitField.Flags.Administrator,
  ManageGuild: PermissionsBitField.Flags.ManageGuild,
  ManageRoles: PermissionsBitField.Flags.ManageRoles,
  ManageChannels: PermissionsBitField.Flags.ManageChannels,
  ManageWebhooks: PermissionsBitField.Flags.ManageWebhooks,
  ManageMessages: PermissionsBitField.Flags.ManageMessages,
  KickMembers: PermissionsBitField.Flags.KickMembers,
  BanMembers: PermissionsBitField.Flags.BanMembers,
  MentionEveryone: PermissionsBitField.Flags.MentionEveryone,
};
