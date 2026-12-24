// language: TypeScript, package: @legitx/shared
// All database models. Models are typed loosely (Model<any, any>) — the
// attribute definitions below are the source of truth for the schema.
import { Sequelize, DataTypes, Model } from 'sequelize';
import { getSequelize } from '../index.js';

const pk = () => ({ type: DataTypes.BIGINT, autoIncrement: true, primaryKey: true });
const gid = () => ({ type: DataTypes.STRING(20), allowNull: false });
const uid = () => ({ type: DataTypes.STRING(20), allowNull: false });
const now = () => ({ type: DataTypes.DATE, defaultValue: DataTypes.NOW });

export class Guild extends Model {}
export class GuildConfig extends Model {}
export class TrustedUser extends Model {}
export class TrustedBot extends Model {}
export class WhitelistedRole extends Model {}
export class SecurityEvent extends Model {}
export class SecurityIncident extends Model {}
export class LockdownState extends Model {}
export class ModerationCase extends Model {}
export class Warning extends Model {}
export class AntinukeRule extends Model {}
export class EmojiAutomation extends Model {}
export class TicketPanel extends Model {}
export class TicketCategory extends Model {}
export class Ticket extends Model {}
export class TicketTranscript extends Model {}
export class TicketNote extends Model {}
export class TicketLog extends Model {}
export class DashboardUser extends Model {}
export class DashboardAuditLog extends Model {}
export class AiConfig extends Model {}
export class AiConversation extends Model {}
export class AiUsage extends Model {}
export class MusicSettings extends Model {}
export class Playlist extends Model {}
export class PlaylistItem extends Model {}
export class Favorite extends Model {}
export class VoicePersist extends Model {}

export function registerAll(seq: Sequelize) {
  const def = (name: string, attrs: Record<string, unknown>, opts: Record<string, unknown> = {}) =>
    seq.define(name, attrs as never, { ...opts, underscored: false });

  const GuildM = def('Guild', {
    guildId: { ...gid(), unique: true },
    name: { type: DataTypes.STRING(120), allowNull: false },
    ownerDiscordId: uid(),
    iconUrl: DataTypes.STRING(512),
    memberCount: { type: DataTypes.INTEGER, defaultValue: 0 },
    protectionScore: { type: DataTypes.INTEGER, defaultValue: 0 },
    isActive: { type: DataTypes.BOOLEAN, defaultValue: true },
    createdAt: now(), updatedAt: now(),
  }, { modelName: 'Guild' });
  void GuildM;

  def('GuildConfig', {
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
  });

  def('TrustedUser', {
    guildId: gid(), userId: uid(), addedBy: uid(), note: DataTypes.STRING(255),
    createdAt: now(),
  }, { indexes: [{ unique: true, fields: ['guildId', 'userId'] }] });

  def('TrustedBot', {
    guildId: gid(), botId: uid(), addedBy: uid(),
    permissions: { type: DataTypes.JSONB, defaultValue: {} }, createdAt: now(),
  }, { indexes: [{ unique: true, fields: ['guildId', 'botId'] }] });

  def('WhitelistedRole', {
    guildId: gid(), roleId: { type: DataTypes.STRING(20), allowNull: false }, addedBy: uid(),
    createdAt: now(),
  }, { indexes: [{ unique: true, fields: ['guildId', 'roleId'] }] });

  def('SecurityEvent', {
    guildId: gid(), type: { type: DataTypes.STRING(64), allowNull: false },
    severity: { type: DataTypes.STRING(16), defaultValue: 'low' },
    actorId: DataTypes.STRING(20), actorTag: DataTypes.STRING(120),
    targetType: DataTypes.STRING(32), targetId: DataTypes.STRING(32),
    details: { type: DataTypes.JSONB, defaultValue: {} },
    riskScore: { type: DataTypes.INTEGER, defaultValue: 0 },
    actionTaken: DataTypes.STRING(32),
    aiAnalysis: DataTypes.JSONB,
    createdAt: now(),
  }, { indexes: [{ fields: ['guildId', 'createdAt'] }] });

  def('SecurityIncident', {
    guildId: gid(), kind: { type: DataTypes.STRING(48), allowNull: false },
    severity: { type: DataTypes.STRING(16), allowNull: false },
    status: { type: DataTypes.STRING(16), defaultValue: 'open' },
    actorId: DataTypes.STRING(20), summary: DataTypes.TEXT,
    timeline: { type: DataTypes.JSONB, defaultValue: [] },
    aiReport: DataTypes.JSONB,
    resolvedBy: DataTypes.STRING(20), resolvedAt: DataTypes.DATE,
    createdAt: now(), updatedAt: now(),
  }, { indexes: [{ fields: ['guildId', 'createdAt'] }] });

  def('LockdownState', {
    guildId: gid(), active: { type: DataTypes.BOOLEAN, defaultValue: false },
    reason: DataTypes.TEXT, startedBy: DataTypes.STRING(20),
    snapshot: DataTypes.JSONB,
    startedAt: now(), endedAt: DataTypes.DATE,
  });

  def('ModerationCase', {
    guildId: gid(),
    caseNumber: { type: DataTypes.INTEGER, allowNull: true },
    userId: uid(), userTag: DataTypes.STRING(120), moderatorId: uid(),
    action: { type: DataTypes.STRING(24), allowNull: false },
    reason: DataTypes.TEXT, durationMs: DataTypes.BIGINT,
    channelId: DataTypes.STRING(20), messageId: DataTypes.STRING(20),
    active: { type: DataTypes.BOOLEAN, defaultValue: true },
    expiresAt: DataTypes.DATE, createdAt: now(),
  });

  def('Warning', {
    guildId: gid(), userId: uid(), moderatorId: uid(),
    reason: { type: DataTypes.TEXT, allowNull: false },
    weight: { type: DataTypes.INTEGER, defaultValue: 1 },
    createdAt: now(),
  });

  def('AntinukeRule', {
    guildId: gid(),
    event: { type: DataTypes.STRING(48), allowNull: false },
    enabled: { type: DataTypes.BOOLEAN, defaultValue: true },
    threshold: { type: DataTypes.INTEGER, defaultValue: 3 },
    windowSec: { type: DataTypes.INTEGER, defaultValue: 10 },
    punishment: { type: DataTypes.STRING(24), defaultValue: 'strip_roles' },
    notifyChannelId: DataTypes.STRING(20),
    createdAt: now(), updatedAt: now(),
  }, { indexes: [{ unique: true, fields: ['guildId', 'event'] }] });

  def('EmojiAutomation', {
    guildId: gid(), userId: uid(),
    emoji1: DataTypes.STRING(100), emoji2: DataTypes.STRING(100), emoji3: DataTypes.STRING(100),
    enabled: { type: DataTypes.BOOLEAN, defaultValue: true },
    cooldownSec: { type: DataTypes.INTEGER, defaultValue: 5 },
    createdAt: now(), updatedAt: now(),
  }, { indexes: [{ unique: true, fields: ['guildId', 'userId'] }] });

  def('TicketPanel', {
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
  });

  def('TicketCategory', {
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
  });

  def('Ticket', {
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
  }, { indexes: [{ fields: ['guildId', 'status'] }] });

  def('TicketTranscript', {
    ticketId: { type: DataTypes.INTEGER, allowNull: false },
    guildId: gid(), html: DataTypes.TEXT,
    messageCount: { type: DataTypes.INTEGER, defaultValue: 0 },
    generatedBy: DataTypes.STRING(20), createdAt: now(),
  });

  def('TicketNote', {
    ticketId: { type: DataTypes.INTEGER, allowNull: false },
    authorId: uid(), content: { type: DataTypes.TEXT, allowNull: false }, createdAt: now(),
  });

  def('TicketLog', {
    guildId: gid(), ticketId: { type: DataTypes.INTEGER, allowNull: false },
    actorId: uid(), action: { type: DataTypes.STRING(32), allowNull: false },
    details: { type: DataTypes.JSONB, defaultValue: {} }, createdAt: now(),
  });

  def('DashboardUser', {
    discordId: { ...uid(), unique: true },
    username: { type: DataTypes.STRING(100), allowNull: false },
    globalName: DataTypes.STRING(100), avatarUrl: DataTypes.STRING(512),
    accessTokenEnc: DataTypes.TEXT, refreshTokenEnc: DataTypes.TEXT,
    tokenExpiresAt: DataTypes.DATE,
    isOwner: { type: DataTypes.BOOLEAN, defaultValue: false },
    createdAt: now(), updatedAt: now(),
  });

  def('DashboardAuditLog', {
    userId: uid(), guildId: { type: DataTypes.STRING(20), allowNull: true },
    action: { type: DataTypes.STRING(64), allowNull: false },
    target: DataTypes.STRING(120),
    details: { type: DataTypes.JSONB, defaultValue: {} },
    ip: DataTypes.STRING(64), createdAt: now(),
  });

  def('AiConfig', {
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
  });

  def('AiConversation', {
    guildId: gid(), channelId: { type: DataTypes.STRING(20), allowNull: false },
    userId: uid(), role: { type: DataTypes.STRING(12), allowNull: false },
    content: { type: DataTypes.TEXT, allowNull: false },
    tokens: DataTypes.INTEGER, language: DataTypes.STRING(24), createdAt: now(),
  }, { indexes: [{ fields: ['guildId', 'userId', 'createdAt'] }] });

  def('AiUsage', {
    guildId: { type: DataTypes.STRING(20), allowNull: true },
    bot: { type: DataTypes.STRING(32), allowNull: false },
    model: { type: DataTypes.STRING(100), allowNull: false },
    promptTokens: DataTypes.INTEGER, completionTokens: DataTypes.INTEGER,
    ok: { type: DataTypes.BOOLEAN, defaultValue: true }, error: DataTypes.TEXT,
    createdAt: now(),
  });

  def('MassMentionStrike', {
    guildId: gid(), userId: uid(),
    count: { type: DataTypes.INTEGER, defaultValue: 1 }, updatedAt: now(),
  }, { indexes: [{ fields: ['guildId', 'userId'], unique: true }] });

  def('AdminMentionWatch', {
    guildId: gid(), userId: uid(), addedBy: uid(),
    emoji: { type: DataTypes.STRING(100), defaultValue: '🛡️' },
    enabled: { type: DataTypes.BOOLEAN, defaultValue: true },
    createdAt: now(), updatedAt: now(),
  }, { indexes: [{ unique: true, fields: ['guildId', 'userId'] }] });

  def('MusicSettings', {
    guildId: { ...gid(), unique: true },
    defaultVolume: { type: DataTypes.INTEGER, defaultValue: 60 },
    djRoleId: DataTypes.STRING(20), djMode: { type: DataTypes.BOOLEAN, defaultValue: false },
    requestChannelId: DataTypes.STRING(20),
    autoplay: { type: DataTypes.BOOLEAN, defaultValue: true },
    maxQueueLength: { type: DataTypes.INTEGER, defaultValue: 200 },
    defaultFilters: { type: DataTypes.JSONB, defaultValue: [] },
    stay247: { type: DataTypes.BOOLEAN, defaultValue: false },
    createdAt: now(), updatedAt: now(),
  });

  def('Playlist', {
    guildId: { type: DataTypes.STRING(20), allowNull: true },
    userId: uid(), name: { type: DataTypes.STRING(80), allowNull: false },
    createdAt: now(), updatedAt: now(),
  });

  def('PlaylistItem', {
    playlistId: { type: DataTypes.INTEGER, allowNull: false },
    title: { type: DataTypes.STRING(300), allowNull: false },
    uri: { type: DataTypes.STRING(600), allowNull: false },
    identifier: DataTypes.STRING(300),
    durationMs: DataTypes.BIGINT, addedBy: uid(),
    position: { type: DataTypes.INTEGER, defaultValue: 0 }, createdAt: now(),
  });

  def('Favorite', {
    userId: uid(), guildId: gid(),
    title: { type: DataTypes.STRING(300), allowNull: false },
    uri: { type: DataTypes.STRING(600), allowNull: false },
    createdAt: now(),
  });

  def('VoicePersist', {
    guildId: { ...gid(), unique: true },
    channelId: { type: DataTypes.STRING(20), allowNull: false },
    enabled: { type: DataTypes.BOOLEAN, defaultValue: true },
    screenshareEnabled: { type: DataTypes.BOOLEAN, defaultValue: true },
    configuredBy: uid(),
    lastStatus: { type: DataTypes.STRING(24), defaultValue: 'disabled' },
    lastError: DataTypes.TEXT,
    reconnectCount: { type: DataTypes.INTEGER, defaultValue: 0 },
    createdAt: now(), updatedAt: now(),
  });

  def('BotStatus', {
    botId: { ...gid(), unique: true },
    name: { type: DataTypes.STRING(60), allowNull: false },
    online: { type: DataTypes.BOOLEAN, defaultValue: false },
    lastSeen: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    guildCount: { type: DataTypes.INTEGER, defaultValue: 0 },
    latency: { type: DataTypes.INTEGER, defaultValue: 0 },
    version: { type: DataTypes.STRING(20), defaultValue: '1.0.0' },
    createdAt: now(), updatedAt: now(),
  }, { indexes: [{ fields: ['botId'], unique: true }] });

  // ---- associations (by modelName) ----
  const m = seq.models;
  m.TicketPanel.hasMany(m.TicketCategory, { foreignKey: 'panelId', as: 'categories' });
  m.TicketCategory.belongsTo(m.TicketPanel, { foreignKey: 'panelId' });
  m.TicketPanel.hasMany(m.Ticket, { foreignKey: 'panelId', as: 'tickets' });
  m.Ticket.hasMany(m.TicketNote, { foreignKey: 'ticketId', as: 'notes' });
  m.Ticket.hasMany(m.TicketLog, { foreignKey: 'ticketId', as: 'logs' });
  m.Ticket.hasOne(m.TicketTranscript, { foreignKey: 'ticketId', as: 'transcript' });
  m.Playlist.hasMany(m.PlaylistItem, { foreignKey: 'playlistId', as: 'items' });
  m.PlaylistItem.belongsTo(m.Playlist, { foreignKey: 'playlistId' });

  return { ok: true, ...m };
}

export type Models = { ok: boolean } & Record<string, any>;

let modelsCache: Models | null = null;
export function getModels(): Models {
  if (!modelsCache) {
    modelsCache = registerAll(getSequelize()) as Models;
  }
  return modelsCache;
}

/** Access a registered model by name at runtime. */
export function model(name: string): any {
  const seq = getSequelize();
  return (seq.models as Record<string, never>)[name];
}
