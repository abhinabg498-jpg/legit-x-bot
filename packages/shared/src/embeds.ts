// language: TypeScript, package: @legitx/shared
// Brand-consistent embed factory for all LEGIT X bots.
import { EmbedBuilder, EmbedData } from 'discord.js';

export const BRAND = {
  name: 'LEGIT X',
  color: 0xE31B2F,
  success: 0x35C98A,
  warning: 0xF0B44D,
  danger: 0xE31B2F,
  info: 0x5865F2,
};

export function brandEmbed(data: EmbedData = {}): EmbedBuilder {
  return new EmbedBuilder({ ...data, color: data.color ?? BRAND.color }).setTimestamp();
}

export function successEmbed(title: string, description?: string): EmbedBuilder {
  return brandEmbed({ title, description, color: BRAND.success });
}

export function errorEmbed(title: string, description?: string): EmbedBuilder {
  return brandEmbed({ title, description, color: BRAND.danger });
}

export function warnEmbed(title: string, description?: string): EmbedBuilder {
  return brandEmbed({ title, description, color: BRAND.warning });
}
