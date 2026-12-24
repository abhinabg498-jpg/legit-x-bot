// language: TypeScript, package: @legitx/shared
// All database models. Normalized: guilds are the anchor; every table
// references guild_id. Synced via scripts/db-migrate.mjs (sequelize.sync
// for dev; see MIGRATION.md for the migration path).
import { Sequelize, DataTypes, Model, InferAttributes, InferCreationAttributes, CreationOptional } from 'sequelize';
import { getSequelize } from './index.js';

// ---------- helpers ----------
const pk = () => ({ type: DataTypes.BIGINT, autoIncrement: true, primaryKey: true });
const gid = () => ({ type: DataTypes.STRING(20), allowNull: false });
const uid = () => ({ type: DataTypes.STRING(20), allowNull: false });
const now = () => ({ type: DataTypes.DATE, defaultValue: DataTypes.NOW });

// ---------- Guilds ----------
export class Guild extends Model<InferAttributes<Guild>, InferCreationAttributes<Guild>> {
  declare id: CreationOptional<number>;
  declare guildId: string;
  declare name: string;
  declare ownerDiscordId: string;
  declare iconUrl: string | null;
  declare memberCount: CreationOptional<number>;
  declare protectionScore: CreationOptional<number>;
  declare isActive: CreationOptional<boolean>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

// ---------- Guild config (per-bot feature toggles live in JSONB columns) ----------
export class GuildConfig extends Model<InferAttributes<GuildConfig>, InferCreationAttributes<GuildConfig>> {
  declare id: CreationOptional<number>;
  declare guildId: string;
  declare antinukeEnabled: CreationOptional<boolean>;
  declare antinukeConfig: CreationOptional<Record<string, unknown>>;
  declare antiraidEnabled: CreationOptional<boolean>;
  declare antiraidConfig: CreationOptional<Record<string, unknown>>;
  declare antispamEnabled: CreationOptional<boolean>;
  declare antispamConfig: CreationOptional<Record<string, unknown>>;
  declare loggingConfig: CreationOptional<Record<string, unknown>>;
  declare moderationConfig: CreationOptional<Record<string, unknown>>;
  declare notificationConfig: CreationOptional<Record<string, unknown>>;
  declare lockdowUntil: Date | null;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

// ---------- Trusted users / bots / roles ----------
export class TrustedUser extends Model<InferAttributes<TrustedUser>, InferCreationAttributes<TrustedUser>> {
  declare id: CreationOptional<number>;
  declare guildId: string;
  declare userId: string;
  declare addedBy: string;
  declare note: string | null;
  declare createdAt: CreationOptional<Date>;
}
export class TrustedBot extends Model<InferAttributes<TrustedBot>, InferCreationAttributes<TrustedBot>> {
  declare id: CreationOptional<number>;
  declare guildId: string;
  declare botId: string;
  declare addedBy: string;
  declare permissions: CreationOptional<Record<string, unknown>>;
  declare createdAt: CreationOptional<Date>;
}
export class WhitelistedRole extends Model<InferAttributes<WhitelistedRole>, InferCreationAttributes<WhitelistedRole>> {
  declare id: CreationOptional<number>;
  declare guildId: string;
  declare roleId: string;
  declare addedBy: string;
  declare createdAt: CreationOptional<Date>;
}

// ---------- Security events & incidents ----------
export class SecurityEvent extends Model<InferAttributes<SecurityEvent>, InferCreationAttributes<SecurityEvent>> {
  declare id: CreationOptional<number>;
  declare guildId: string;
  declare type: string;           // channel_delete, role_create, ban_add, ...
  declare severity: CreationOptional<string>; // low | medium | high | critical
  declare actorId: string | null;
  declare actorTag: string | null;
  declare targetType: string | null;
  declare targetId: string | null;
  declare details: CreationOptional<Record<string, unknown>>;
  declare riskScore: CreationOptional<number>;
  declare actionTaken: CreationOptional<string | null>; // none | timeout | kick | ban | roles_removed | lockdown
  declare aiAnalysis: CreationOptional<Record<string, unknown> | null>;
  declare createdAt: CreationOptional<Date>;
}

export class SecurityIncident extends Model<InferAttributes<SecurityIncident>, InferCreationAttributes<SecurityIncident>> {
  declare id: CreationOptional<number>;
  declare guildId: string;
  declare kind: string;           // nuke_attempt | raid | spam_wave | webhook_abuse | ...
  declare severity: string;
  declare status: CreationOptional<string>; // open | mitigated | resolved | false_positive
  declare actorId: string | null;
  declare summary: string | null;
  declare timeline: CreationOptional<Record<string, unknown>[]>;
  declare aiReport: CreationOptional<Record<string, unknown> | null>;
  declare resolvedBy: string | null;
  declare resolvedAt: Date | null;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

export class LockdownState extends Model<InferAttributes<LockdownState>, InferCreationAttributes<LockdownState>> {
  declare id: CreationOptional<number>;
  declare guildId: string;
  declare active: CreationOptional<boolean>;
  declare reason: string | null;
  declare startedBy: string | null;
  declare snapshot: CreationOptional<Record<string, unknown> | null>;
  declare startedAt: CreationOptional<Date>;
  declare endedAt: Date | null;
}

// ---------- Moderation ----------
export class ModerationCase extends Model<InferAttributes<ModerationCase>, InferCreationAttributes<ModerationCase>> {
  declare id: CreationOptional<number>;
  declare guildId: string;
  declare caseNumber: CreationOptional<number>;
  declare userId: string;
  declare userTag: string | null;
  declare moderatorId: string;
  declare action: string; // ban | unban | kick | timeout | untimeout | warn | lock | unlock | slowmode | nuke | clear
  declare reason: string | null;
  declare durationMs: number | null;
  declare channelId: string | null;
  declare messageId: string | null;
  declare active: CreationOptional<boolean>;
  declare expiresAt: Date | null;
  declare createdAt: CreationOptional<Date>;
}

export class Warning extends Model<InferAttributes<Warning>, InferCreationAttributes<Warning>> {
  declare id: CreationOptional<number>;
  declare guildId: string;
  declare userId: string;
  declare moderatorId: string;
  declare reason: string;
  declare weight: CreationOptional<number>;
  declare createdAt: CreationOptional<Date>;
}

// ---------- Anti-nuke rules ----------
export class AntinukeRule extends Model<InferAttributes<AntinukeRule>, InferCreationAttributes<AntinukeRule>> {
  declare id: CreationOptional<number>;
  declare guildId: string;
  declare event: string;         // channel_delete, role_delete, ban_add, webhook_create, ...
  declare enabled: CreationOptional<boolean>;
  declare threshold: CreationOptional<number>;      // events
  declare windowSec: CreationOptional<number>;      // time window
  declare punishment: CreationOptional<string>;     // none | strip_roles | timeout | kick | ban
  declare notifyChannelId: string | null;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

// ---------- Emoji ----------
export class EmojiAutomation extends Model<InferAttributes<EmojiAutomation>, InferCreationAttributes<EmojiAutomation>> {
  declare id: CreationOptional<number>;
  declare guildId: string;
  declare userId: string;         // triggers when this user is mentioned
  declare emoji1: string | null;
  declare emoji2: string | null;
  declare emoji3: string | null;
  declare enabled: CreationOptional<boolean>;
  declare cooldownSec: CreationOptional<number>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

// ---------- Tickets ----------
export class TicketPanel extends Model<InferAttributes<TicketPanel>, InferCreationAttributes<TicketPanel>> {
  declare id: CreationOptional<number>;
  declare guildId: string;
  declare name: string;
  declare channelId: string | null;      // panel message channel
  declare messageId: string | null;      // panel message with buttons/select
  declare title: CreationOptional<string>;
  declare description: CreationOptional<string | null>;
  declare color: CreationOptional<string>;
  declare headerImageUrl: string | null;
  declare thumbnailUrl: string | null;
  declare footerText: CreationOptional<string | null>;
  declare useDropdown: CreationOptional<boolean>;
  declare buttonStyle: CreationOptional<string>; // Primary/Secondary/Success/Danger
  declare buttonLabel: CreationOptional<string>;
  declare buttonEmoji: string | null;
  declare ticketChannelPrefix: CreationOptional<string>;
  declare welcomeMessage: CreationOptional<string | null>;
  declare staffRoleIds: CreationOptional<string[]>;
  declare maxOpenPerUser: CreationOptional<number>;
  declare autoCloseHours: CreationOptional<number>;
  declare enabled: CreationOptional<boolean>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

export class TicketCategory extends Model<InferAttributes<TicketCategory>, InferCreationAttributes<TicketCategory>> {
  declare id: CreationOptional<number>;
  declare panelId: number;
  declare guildId: string;
  declare label: string;
  declare description: string | null;
  declare emoji: string | null;
  declare categoryId: string | null;   // discord category to create under
  declare staffRoleIds: CreationOptional<string[]>;
  declare requireModal: CreationOptional<boolean>;
  declare modalQuestions: CreationOptional<Record<string, unknown>[]>;
  declare priority: CreationOptional<number>;
  declare enabled: CreationOptional<boolean>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

export class Ticket extends Model<InferAttributes<Ticket>, InferCreationAttributes<Ticket>> {
  declare id: CreationOptional<number>;
  declare guildId: string;
  declare panelId: number | null;
  declare categoryId: number | null;
  declare channelId: string;
  declare userId: string;
  declare userTag: string | null;
  declare claimerId: string | null;
  declare priority: CreationOptional<string>; // low|normal|high|urgent
  declare status: CreationOptional<string>;   // open|closed|deleted
  declare subject: string | null;
  declare transcriptUrl: string | null;
  declare feedbackStars: number | null;
  declare feedbackComment: string | null;
  declare closedBy: string | null;
  declare closedAt: Date | null;
  declare lastActivityAt: CreationOptional<Date>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

export class TicketTranscript extends Model<InferAttributes<TicketTranscript>, InferCreationAttributes<TicketTranscript>> {
  declare id: CreationOptional<number>;
  declare ticketId: number;
  declare guildId: string;
  declare html: string | null;
  declare messageCount: CreationOptional<number>;
  declare generatedBy: string | null;
  declare createdAt: CreationOptional<Date>;
}

export class TicketNote extends Model<InferAttributes<TicketNote>, InferCreationAttributes<TicketNote>> {
  declare id: CreationOptional<number>;
  declare ticketId: number;
  declare authorId: string;
  declare content: string;
  declare createdAt: CreationOptional<Date>;
}

export class TicketLog extends Model<InferAttributes<TicketLog>, InferCreationAttributes<TicketLog>> {
  declare id: CreationOptional<number>;
  declare guildId: string;
  declare ticketId: number;
  declare actorId: string;
  declare action: string;
  declare details: CreationOptional<Record<string, unknown>>;
  declare createdAt: CreationOptional<Date>;
}

// ---------- Dashboard ----------
export class DashboardUser extends Model<InferAttributes<DashboardUser>, InferCreationAttributes<DashboardUser>> {
  declare id: CreationOptional<number>;
  declare discordId: string;
  declare username: string;
  declare globalName: string | null;
  declare avatarUrl: string | null;
  declare accessTokenEnc: string | null;   // encrypted
  declare refreshTokenEnc: string | null;
  declare tokenExpiresAt: Date | null;
  declare isOwner: CreationOptional<boolean>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

export class DashboardAuditLog extends Model<InferAttributes<DashboardAuditLog>, InferCreationAttributes<DashboardAuditLog>> {
  declare id: CreationOptional<number>;
  declare userId: string;
  declare guildId: string | null;
  declare action: string;
  declare target: string | null;
  declare details: CreationOptional<Record<string, unknown>>;
  declare ip: string | null;
  declare createdAt: CreationOptional<Date>;
}

// ---------- AI ----------
export class AiConfig extends Model<InferAttributes<AiConfig>, InferCreationAttributes<AiConfig>> {
  declare id: CreationOptional<number>;
  // guildId null => global default
  declare guildId: string | null;
  declare provider: CreationOptional<string>;   // openai-compatible
  declare baseUrl: CreationOptional<string>;
  declare model: CreationOptional<string>;
  declare apiKeyEnc: string | null;             // encrypted at rest
  declare fallbackBaseUrl: string | null;
  declare fallbackApiKeyEnc: string | null;
  declare maxContextMessages: CreationOptional<number>;
  declare requestsPerMinute: CreationOptional<number>;
  declare analysisIntensity: CreationOptional<string>; // off|low|medium|high
  declare alertChannelId: string | null;
  declare temperature: CreationOptional<number>;
  declare systemPrompt: CreationOptional<string | null>;
  declare enabled: CreationOptional<boolean>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

export class AiConversation extends Model<InferAttributes<AiConversation>, InferCreationAttributes<AiConversation>> {
  declare id: CreationOptional<number>;
  declare guildId: string;
  declare channelId: string;
  declare userId: string;
  declare role: string; // user | assistant | system
  declare content: string;
  declare tokens: CreationOptional<number>;
  declare language: string | null;
  declare createdAt: CreationOptional<Date>;
}

export class AiUsage extends Model<InferAttributes<AiUsage>, InferCreationAttributes<AiUsage>> {
  declare id: CreationOptional<number>;
  declare guildId: string | null;
  declare bot: string;   // which bot consumed
  declare model: string;
  declare promptTokens: CreationOptional<number>;
  declare completionTokens: CreationOptional<number>;
  declare ok: CreationOptional<boolean>;
  declare error: string | null;
  declare createdAt: CreationOptional<Date>;
}

// ---------- Music ----------
export class MusicSettings extends Model<InferAttributes<MusicSettings>, InferCreationAttributes<MusicSettings>> {
  declare id: CreationOptional<number>;
  declare guildId: string;
  declare defaultVolume: CreationOptional<number>;
  declare djRoleId: string | null;
  declare djMode: CreationOptional<boolean>;
  declare requestChannelId: string | null;
  declare autoplay: CreationOptional<boolean>;
  declare maxQueueLength: CreationOptional<number>;
  declare defaultFilters: CreationOptional<string[]>;
  declare stay247: CreationOptional<boolean>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

export class Playlist extends Model<InferAttributes<Playlist>, InferCreationAttributes<Playlist>> {
  declare id: CreationOptional<number>;
  declare guildId: string | null;
  declare userId: string;
  declare name: string;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

export class PlaylistItem extends Model<InferAttributes<PlaylistItem>, InferCreationAttributes<PlaylistItem>> {
  declare id: CreationOptional<number>;
  declare playlistId: number;
  declare title: string;
  declare uri: string;
  declare identifier: string | null;
  declare durationMs: CreationOptional<number>;
  declare addedBy: string;
  declare position: CreationOptional<number>;
  declare createdAt: CreationOptional<Date>;
}

export class Favorite extends Model<InferAttributes<Favorite>, InferCreationAttributes<Favorite>> {
  declare id: CreationOptional<number>;
  declare userId: string;
  declare guildId: string;
  declare title: string;
  declare uri: string;
  declare createdAt: CreationOptional<Date>;
}

// ---------- Voice persistence (AIM STAY) ----------
export class VoicePersist extends Model<InferAttributes<VoicePersist>, InferCreationAttributes<VoicePersist>> {
  declare id: CreationOptional<number>;
  declare guildId: string;
  declare channelId: string;
  declare enabled: CreationOptional<boolean>;
  declare configuredBy: string;
  declare lastStatus: CreationOptional<string>; // connected|reconnecting|channel_missing|permission_denied|disabled
  declare lastError: string | null;
  declare reconnectCount: CreationOptional<number>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

// ---------- registerAll ----------
export function registerAll(seq: Sequelize) {
  const def = (name: string, attrs: Record<string, unknown>, opts: Record<string, unknown> = {}) =>
    seq.define(name, attrs, { ...opts, underscored: false });

  const GuildM = def('Guild', {
    guildId: { ...gid(), unique: true },
    name: { type: DataTypes.STRING(120), allowNull: false },
    ownerDiscordId: uid(),
    iconUrl: DataTypes.STRING(512),
    memberCount: { type: DataTypes.INTEGER, defaultValue: 0 },
    protectionScore: { type: DataTypes.INTEGER, defaultValue: 0 },
    isActive: { type: DataTypes.BOOLEAN, defaultValue: true },
    createdAt: now(), updatedAt: now(),
  }) as unknown as typeof Guild;

  const GuildConfigM = def('GuildConfig', {
    guildId: { ...gid(), unique: true },
    antinukeEnabled: { type: DataTypes.BOOLEAN, defaultValue: false },
    antinukeConfig: { type: DataTypes.JSONB, defaultValue: {} },
    antiraidEnabled: { type: DataTypes.BOOLEAN, defaultValue: false },
    antiraidConfig: { type: DataTypes.JSONB, defaultValue: {} },
    antispamEnabled: { type: DataTypes.BOOLEAN, defaultValue: false },
    antispamConfig: { type: DataTypes.JSONB, defaultValue: {} },
    loggingConfig: { type: DataTypes.JSONB, defaultValue: {} },
    moderationConfig: { type: DataTypes.JSONB, defaultValue: {} },
    notificationConfig: { type: DataTypes.JSONB, defaultValue: {} },
    lockdowUntil: DataTypes.DATE,
    createdAt: now(), updatedAt: now(),
  }) as unknown as typeof GuildConfig;

  const TrustedUserM = def('TrustedUser', {
    guildId: gid(), userId: uid(), addedBy: uid(), note: DataTypes.STRING(255),
    createdAt: now(),
  }) as unknown as typeof TrustedUser;
  const TrustedBotM = def('TrustedBot', {
    guildId: gid(), botId: uid(), addedBy: uid(),
    permissions: { type: DataTypes.JSONB, defaultValue: {} }, createdAt: now(),
  }) as unknown as typeof TrustedBot;
  const WhitelistedRoleM = def('WhitelistedRole', {
    guildId: gid(), roleId: { type: DataTypes.STRING(20), allowNull: false }, addedBy: uid(), createdAt: now(),
  }) as unknown as typeof WhitelistedRole;

  const SecurityEventM = def('SecurityEvent', {
    guildId: gid(), type: { type: DataTypes.STRING(64), allowNull: false },
    severity: { type: DataTypes.STRING(16), defaultValue: 'low' },
    actorId: DataTypes.STRING(20), actorTag: DataTypes.STRING(120),
    targetType: DataTypes.STRING(32), targetId: DataTypes.STRING(32),
    details: { type: DataTypes.JSONB, defaultValue: {} },
    riskScore: { type: DataTypes.INTEGER, defaultValue: 0 },
    actionTaken: DataTypes.STRING(32),
    aiAnalysis: DataTypes.JSONB,
    createdAt: now(),
  }, { indexes: [{ fields: ['guildId', 'createdAt'] }] }) as unknown as typeof SecurityEvent;

  const SecurityIncidentM = def('SecurityIncident', {
    guildId: gid(), kind: { type: DataTypes.STRING(48), allowNull: false },
    severity: { type: DataTypes.STRING(16), allowNull: false },
    status: { type: DataTypes.STRING(16), defaultValue: 'open' },
    actorId: DataTypes.STRING(20), summary: DataTypes.TEXT,
    timeline: { type: DataTypes.JSONB, defaultValue: [] },
    aiReport: DataTypes.JSONB,
    resolvedBy: DataTypes.STRING(20), resolvedAt: DataTypes.DATE,
    createdAt: now(), updatedAt: now(),
  }) as unknown as typeof SecurityIncident;

  const LockdownStateM = def('LockdownState', {
    guildId: gid(), active: { type: DataTypes.BOOLEAN, defaultValue: false },
    reason: DataTypes.TEXT, startedBy: DataTypes.STRING(20),
    snapshot: DataTypes.JSONB,
    startedAt: now(), endedAt: DataTypes.DATE,
  }) as unknown as typeof LockdownState;

  const ModerationCaseM = def('ModerationCase', {
    guildId: gid(),
    caseNumber: { type: DataTypes.INTEGER, autoIncrement: true, unique: true },
    userId: uid(), userTag: DataTypes.STRING(120), moderatorId: uid(),
    action: { type: DataTypes.STRING(24), allowNull: false },
    reason: DataTypes.TEXT, durationMs: DataTypes.BIGINT,
    channelId: DataTypes.STRING(20), messageId: DataTypes.STRING(20),
    active: { type: DataTypes.BOOLEAN, defaultValue: true },
    expiresAt: DataTypes.DATE, createdAt: now(),
  }) as unknown as typeof ModerationCase;

  const WarningM = def('Warning', {
    guildId: gid(), userId: uid(), moderatorId: uid(),
    reason: { type: DataTypes.TEXT, allowNull: false },
    weight: { type: DataTypes.INTEGER, defaultValue: 1 },
    createdAt: now(),
  }) as unknown as typeof Warning;

  const AntinukeRuleM = def('AntinukeRule', {
    guildId: gid(),
    event: { type: DataTypes.STRING(48), allowNull: false },
    enabled: { type: DataTypes.BOOLEAN, defaultValue: true },
    threshold: { type: DataTypes.INTEGER, defaultValue: 3 },
    windowSec: { type: DataTypes.INTEGER, defaultValue: 10 },
    punishment: { type: DataTypes.STRING(24), defaultValue: 'strip_roles' },
    notifyChannelId: DataTypes.STRING(20),
    createdAt: now(), updatedAt: now(),
  }) as unknown as typeof AntinukeRule;

  const EmojiAutomationM = def('EmojiAutomation', {
    guildId: gid(), userId: uid(),
    emoji1: DataTypes.STRING(100), emoji2: DataTypes.STRING(100), emoji3: DataTypes.STRING(100),
    enabled: { type: DataTypes.BOOLEAN, defaultValue: true },
    cooldownSec: { type: DataTypes.INTEGER, defaultValue: 5 },
    createdAt: now(), updatedAt: now(),
  }) as unknown as typeof EmojiAutomation;

  const TicketPanelM = def('TicketPanel', {
    guildId: gid(), name: { type: DataTypes.STRING(80), allowNull: false },
    channelId: DataTypes.STRING(20), messageId: DataTypes.STRING(20),
    title: { type: DataTypes.STRING(120), defaultValue: 'Support Tickets' },
    description: DataTypes.TEXT, color: { type: DataTypes.STRING(7), defaultValue: '#E31B2F' },
    headerImageUrl: DataTypes.STRING(512), thumbnailUrl: DataTypes.STRING(512),
    footerText: DataTypes.STRING(200),
    useDropdown: { type: DataTypes.BOOLEAN, defaultValue: false },
    buttonStyle: { type: DataTypes.STRING(12), defaultValue: 'Primary' },
    buttonLabel: { type: DataTypes.STRING(40), defaultValue: 'Open Ticket' },
    buttonEmoji: DataTypes.STRING(100),
    ticketChannelPrefix: { type: DataTypes.STRING(20), defaultValue: 'ticket' },
    welcomeMessage: DataTypes.TEXT,
    staffRoleIds: { type: DataTypes.JSONB, defaultValue: [] },
    maxOpenPerUser: { type: DataTypes.INTEGER, defaultValue: 1 },
    autoCloseHours: { type: DataTypes.INTEGER, defaultValue: 48 },
    enabled: { type: DataTypes.BOOLEAN, defaultValue: true },
    createdAt: now(), updatedAt: now(),
  }) as unknown as typeof TicketPanel;

  const TicketCategoryM = def('TicketCategory', {
    panelId: { type: DataTypes.INTEGER, allowNull: false },
    guildId: gid(), label: { type: DataTypes.STRING(80), allowNull: false },
    description: DataTypes.TEXT, emoji: DataTypes.STRING(100),
    categoryId: DataTypes.STRING(20),
    staffRoleIds: { type: DataTypes.JSONB, defaultValue: [] },
    requireModal: { type: DataTypes.BOOLEAN, defaultValue: false },
    modalQuestions: { type: DataTypes.JSONB, defaultValue: [] },
    priority: { type: DataTypes.INTEGER, defaultValue: 0 },
    enabled: { type: DataTypes.BOOLEAN, defaultValue: true },
    createdAt: now(), updatedAt: now(),
  }) as unknown as typeof TicketCategory;

  const TicketM = def('Ticket', {
    guildId: gid(), panelId: DataTypes.INTEGER, categoryId: DataTypes.INTEGER,
    channelId: { type: DataTypes.STRING(20), allowNull: false, unique: true },
    userId: uid(), userTag: DataTypes.STRING(120),
    claimerId: DataTypes.STRING(20),
    priority: { type: DataTypes.STRING(12), defaultValue: 'normal' },
    status: { type: DataTypes.STRING(12), defaultValue: 'open' },
    subject: DataTypes.STRING(200),
    transcriptUrl: DataTypes.STRING(512),
    feedbackStars: DataTypes.INTEGER, feedbackComment: DataTypes.TEXT,
    closedBy: DataTypes.STRING(20), closedAt: DataTypes.DATE,
    lastActivityAt: now(),
    createdAt: now(), updatedAt: now(),
  }) as unknown as typeof Ticket;

  const TicketTranscriptM = def('TicketTranscript', {
    ticketId: { type: DataTypes.INTEGER, allowNull: false },
    guildId: gid(), html: DataTypes.TEXT,
    messageCount: { type: DataTypes.INTEGER, defaultValue: 0 },
    generatedBy: DataTypes.STRING(20), createdAt: now(),
  }) as unknown as typeof TicketTranscript;

  const TicketNoteM = def('TicketNote', {
    ticketId: { type: DataTypes.INTEGER, allowNull: false },
    authorId: uid(), content: { type: DataTypes.TEXT, allowNull: false }, createdAt: now(),
  }) as unknown as typeof TicketNote;

  const TicketLogM = def('TicketLog', {
    guildId: gid(), ticketId: { type: DataTypes.INTEGER, allowNull: false },
    actorId: uid(), action: { type: DataTypes.STRING(32), allowNull: false },
    details: { type: DataTypes.JSONB, defaultValue: {} }, createdAt: now(),
  }) as unknown as typeof TicketLog;

  const DashboardUserM = def('DashboardUser', {
    discordId: { ...uid(), unique: true },
    username: { type: DataTypes.STRING(100), allowNull: false },
    globalName: DataTypes.STRING(100), avatarUrl: DataTypes.STRING(512),
    accessTokenEnc: DataTypes.TEXT, refreshTokenEnc: DataTypes.TEXT,
    tokenExpiresAt: DataTypes.DATE,
    isOwner: { type: DataTypes.BOOLEAN, defaultValue: false },
    createdAt: now(), updatedAt: now(),
  }) as unknown as typeof DashboardUser;

  const DashboardAuditLogM = def('DashboardAuditLog', {
    userId: uid(), guildId: { type: DataTypes.STRING(20), allowNull: true },
    action: { type: DataTypes.STRING(64), allowNull: false },
    target: DataTypes.STRING(120),
    details: { type: DataTypes.JSONB, defaultValue: {} },
    ip: DataTypes.STRING(64), createdAt: now(),
  }) as unknown as typeof DashboardAuditLog;

  const AiConfigM = def('AiConfig', {
    guildId: { type: DataTypes.STRING(20), allowNull: true, unique: true },
    provider: { type: DataTypes.STRING(32), defaultValue: 'openai-compatible' },
    baseUrl: { type: DataTypes.STRING(300), defaultValue: 'https://api.openai.com/v1' },
    model: { type: DataTypes.STRING(100), defaultValue: 'gpt-4o-mini' },
    apiKeyEnc: DataTypes.TEXT,
    fallbackBaseUrl: DataTypes.STRING(300), fallbackApiKeyEnc: DataTypes.TEXT,
    maxContextMessages: { type: DataTypes.INTEGER, defaultValue: 20 },
    requestsPerMinute: { type: DataTypes.INTEGER, defaultValue: 10 },
    analysisIntensity: { type: DataTypes.STRING(12), defaultValue: 'medium' },
    alertChannelId: DataTypes.STRING(20),
    temperature: { type: DataTypes.FLOAT, defaultValue: 0.7 },
    systemPrompt: DataTypes.TEXT,
    enabled: { type: DataTypes.BOOLEAN, defaultValue: true },
    createdAt: now(), updatedAt: now(),
  }) as unknown as typeof AiConfig;

  const AiConversationM = def('AiConversation', {
    guildId: gid(), channelId: { type: DataTypes.STRING(20), allowNull: false },
    userId: uid(), role: { type: DataTypes.STRING(12), allowNull: false },
    content: { type: DataTypes.TEXT, allowNull: false },
    tokens: DataTypes.INTEGER, language: DataTypes.STRING(24), createdAt: now(),
  }, { indexes: [{ fields: ['guildId', 'userId', 'createdAt'] }] }) as unknown as typeof AiConversation;

  const AiUsageM = def('AiUsage', {
    guildId: { type: DataTypes.STRING(20), allowNull: true },
    bot: { type: DataTypes.STRING(32), allowNull: false },
    model: { type: DataTypes.STRING(100), allowNull: false },
    promptTokens: DataTypes.INTEGER, completionTokens: DataTypes.INTEGER,
    ok: { type: DataTypes.BOOLEAN, defaultValue: true }, error: DataTypes.TEXT,
    createdAt: now(),
  }) as unknown as typeof AiUsage;

  const MusicSettingsM = def('MusicSettings', {
    guildId: { ...gid(), unique: true },
    defaultVolume: { type: DataTypes.INTEGER, defaultValue: 60 },
    djRoleId: DataTypes.STRING(20), djMode: { type: DataTypes.BOOLEAN, defaultValue: false },
    requestChannelId: DataTypes.STRING(20),
    autoplay: { type: DataTypes.BOOLEAN, defaultValue: true },
    maxQueueLength: { type: DataTypes.INTEGER, defaultValue: 200 },
    defaultFilters: { type: DataTypes.JSONB, defaultValue: [] },
    stay247: { type: DataTypes.BOOLEAN, defaultValue: false },
    createdAt: now(), updatedAt: now(),
  }) as unknown as typeof MusicSettings;

  const PlaylistM = def('Playlist', {
    guildId: { type: DataTypes.STRING(20), allowNull: true },
    userId: uid(), name: { type: DataTypes.STRING(80), allowNull: false },
    createdAt: now(), updatedAt: now(),
  }) as unknown as typeof Playlist;

  const PlaylistItemM = def('PlaylistItem', {
    playlistId: { type: DataTypes.INTEGER, allowNull: false },
    title: { type: DataTypes.STRING(300), allowNull: false },
    uri: { type: DataTypes.STRING(600), allowNull: false },
    identifier: DataTypes.STRING(300),
    durationMs: DataTypes.BIGINT, addedBy: uid(),
    position: { type: DataTypes.INTEGER, defaultValue: 0 }, createdAt: now(),
  }) as unknown as typeof PlaylistItem;

  const FavoriteM = def('Favorite', {
    userId: uid(), guildId: gid(),
    title: { type: DataTypes.STRING(300), allowNull: false },
    uri: { type: DataTypes.STRING(600), allowNull: false },
    createdAt: now(),
  }) as unknown as typeof Favorite;

  const VoicePersistM = def('VoicePersist', {
    guildId: { ...gid(), unique: true },
    channelId: { type: DataTypes.STRING(20), allowNull: false },
    enabled: { type: DataTypes.BOOLEAN, defaultValue: true },
    configuredBy: uid(),
    lastStatus: { type: DataTypes.STRING(24), defaultValue: 'disabled' },
    lastError: DataTypes.TEXT,
    reconnectCount: { type: DataTypes.INTEGER, defaultValue: 0 },
    createdAt: now(), updatedAt: now(),
  }) as unknown as typeof VoicePersist;

  // associations
  TicketPanelM.hasMany(TicketCategoryM, { foreignKey: 'panelId', as: 'categories' });
  TicketCategoryM.belongsTo(TicketPanelM, { foreignKey: 'panelId' });
  TicketPanelM.hasMany(TicketM, { foreignKey: 'panelId', as: 'tickets' });
  TicketM.hasMany(TicketNoteM, { foreignKey: 'ticketId', as: 'notes' });
  TicketM.hasMany(TicketLogM, { foreignKey: 'ticketId', as: 'logs' });
  TicketM.hasOne(TicketTranscriptM, { foreignKey: 'ticketId', as: 'transcript' });
  PlaylistM.hasMany(PlaylistItemM, { foreignKey: 'playlistId', as: 'items' });
  PlaylistItemM.belongsTo(PlaylistM, { foreignKey: 'playlistId' });

  return {
    Guild: GuildM, GuildConfig: GuildConfigM,
    TrustedUser: TrustedUserM, TrustedBot: TrustedBotM, WhitelistedRole: WhitelistedRoleM,
    SecurityEvent: SecurityEventM, SecurityIncident: SecurityIncidentM, LockdownState: LockdownStateM,
    ModerationCase: ModerationCaseM, Warning: WarningM, AntinukeRule: AntinukeRuleM,
    EmojiAutomation: EmojiAutomationM,
    TicketPanel: TicketPanelM, TicketCategory: TicketCategoryM, Ticket: TicketM,
    TicketTranscript: TicketTranscriptM, TicketNote: TicketNoteM, TicketLog: TicketLogM,
    DashboardUser: DashboardUserM, DashboardAuditLog: DashboardAuditLogM,
    AiConfig: AiConfigM, AiConversation: AiConversationM, AiUsage: AiUsageM,
    MusicSettings: MusicSettingsM, Playlist: PlaylistM, PlaylistItem: PlaylistItemM,
    Favorite: FavoriteM, VoicePersist: VoicePersistM,
  };
}

export type Models = ReturnType<typeof registerAll>;

let modelsCache: Models | null = null;
export function getModels(): Models {
  if (!modelsCache) modelsCache = registerAll(getSequelize());
  return modelsCache;
}
