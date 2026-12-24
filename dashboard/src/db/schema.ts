// language: TypeScript, dashboard — Drizzle ORM schema (Neon Serverless Postgres)
// Single source of truth for every dashboard table. Coexists with the bots'
// Sequelize models in the same Neon database.
import {
  pgTable,
  serial,
  text,
  varchar,
  boolean,
  integer,
  bigint,
  timestamp,
  jsonb,
  pgEnum,
  unique,
  index,
} from 'drizzle-orm/pg-core';
import { createInsertSchema } from 'drizzle-zod';

// ---------------------------------------------------------------------------
// Enums
// ---------------------------------------------------------------------------

export const botStatusEnum = pgEnum('bot_status', ['online', 'offline', 'degraded']);

export const streamSourceEnum = pgEnum('stream_source', [
  'idle_banner',
  'canvas',
  'rtmp',
  'visualizer',
]);

export const streamResolutionEnum = pgEnum('stream_resolution', ['720p', '1080p', 'source']);

export const streamFpsEnum = pgEnum('stream_fps', ['15', '30', '60']);

export const ticketStatusEnum = pgEnum('ticket_status', ['open', 'claimed', 'closed']);

export const actionTypeEnum = pgEnum('action_type', [
  'security_alert',
  'mass_mention_strike',
  'ticket_transcript',
  'vc_reconnect',
  'screen_share_drop',
  'music_error',
  'groq_rate_limit',
  'admin_login',
  'config_change',
]);

// ---------------------------------------------------------------------------
// Core
// ---------------------------------------------------------------------------

export const users = pgTable(
  'users',
  {
    id: serial('id').primaryKey(),
    discordId: varchar('discord_id', { length: 20 }).notNull().unique(),
    username: varchar('username', { length: 100 }).notNull(),
    globalName: varchar('global_name', { length: 100 }),
    avatarUrl: text('avatar_url'),
    isOwner: boolean('is_owner').notNull().default(false),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index('users_discord_id_idx').on(t.discordId)]
);

export const guilds = pgTable(
  'guilds',
  {
    id: serial('id').primaryKey(),
    guildId: varchar('guild_id', { length: 20 }).notNull().unique(),
    name: varchar('name', { length: 120 }).notNull(),
    iconUrl: text('icon_url'),
    ownerDiscordId: varchar('owner_discord_id', { length: 20 }),
    memberCount: integer('member_count').notNull().default(0),
    protectionScore: integer('protection_score').notNull().default(0),
    isActive: boolean('is_active').notNull().default(true),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index('guilds_guild_id_idx').on(t.guildId)]
);

// ---------------------------------------------------------------------------
// Bot fleet status (heartbeat source of truth)
// ---------------------------------------------------------------------------

export const botStatuses = pgTable(
  'bot_statuses',
  {
    id: serial('id').primaryKey(),
    botId: varchar('bot_id', { length: 40 }).notNull().unique(),
    name: varchar('name', { length: 80 }).notNull(),
    status: botStatusEnum('status').notNull().default('offline'),
    online: boolean('online').notNull().default(false),
    lastSeen: timestamp('last_seen', { withTimezone: true }).defaultNow().notNull(),
    guildCount: integer('guild_count').notNull().default(0),
    latency: integer('latency').notNull().default(0),
    version: varchar('version', { length: 20 }).notNull().default('1.0.0'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [unique('bot_statuses_bot_id_unique').on(t.botId)]
);

// ---------------------------------------------------------------------------
// Secure Aim X — AI Security & Anti-Nuke
// ---------------------------------------------------------------------------

export const secureAimXConfigs = pgTable(
  'secure_aim_x_configs',
  {
    id: serial('id').primaryKey(),
    guildId: varchar('guild_id', { length: 20 }).notNull().unique(),
    antinukeEnabled: boolean('antinuke_enabled').notNull().default(false),
    antiraidEnabled: boolean('antiraid_enabled').notNull().default(false),
    antispamEnabled: boolean('antispam_enabled').notNull().default(false),
    threatSensitivity: integer('threat_sensitivity').notNull().default(5),
    quarantineRoleId: varchar('quarantine_role_id', { length: 20 }),
    accountAgeGate: boolean('account_age_gate').notNull().default(false),
    minAccountAgeDays: integer('min_account_age_days').notNull().default(7),
    avatarVerificationGate: boolean('avatar_verification_gate').notNull().default(false),
    lockdownActive: boolean('lockdown_active').notNull().default(false),
    modLogChannelId: varchar('mod_log_channel_id', { length: 20 }),
    auditLogChannelId: varchar('audit_log_channel_id', { length: 20 }),
    config: jsonb('config').notNull().default({}),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [unique('secure_aim_x_configs_guild_id_unique').on(t.guildId)]
);

export const massMentionViolations = pgTable(
  'mass_mention_violations',
  {
    id: serial('id').primaryKey(),
    guildId: varchar('guild_id', { length: 20 }).notNull(),
    userId: varchar('user_id', { length: 20 }).notNull(),
    userTag: varchar('user_tag', { length: 120 }),
    strikeCount: integer('strike_count').notNull().default(1),
    lastViolationAt: timestamp('last_violation_at', { withTimezone: true }).defaultNow().notNull(),
    timeoutUntil: timestamp('timeout_until', { withTimezone: true }),
    config: jsonb('config').notNull().default({}),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    index('mass_mention_violations_guild_user_idx').on(t.guildId, t.userId),
    unique('mass_mention_violations_guild_user_unique').on(t.guildId, t.userId),
  ]
);

export const adminMentionWatches = pgTable(
  'admin_mention_watches',
  {
    id: serial('id').primaryKey(),
    guildId: varchar('guild_id', { length: 20 }).notNull(),
    userId: varchar('user_id', { length: 20 }).notNull(),
    emoji: varchar('emoji', { length: 100 }).notNull().default('🛡️'),
    enabled: boolean('enabled').notNull().default(true),
    ignoredChannelIds: jsonb('ignored_channel_ids').notNull().default([]),
    exemptRoleIds: jsonb('exempt_role_ids').notNull().default([]),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    index('admin_mention_watches_guild_idx').on(t.guildId),
    unique('admin_mention_watches_guild_user_unique').on(t.guildId, t.userId),
  ]
);

export const ticketPanels = pgTable(
  'ticket_panels',
  {
    id: serial('id').primaryKey(),
    guildId: varchar('guild_id', { length: 20 }).notNull(),
    name: varchar('name', { length: 80 }).notNull(),
    channelId: varchar('channel_id', { length: 20 }),
    messageId: varchar('message_id', { length: 20 }),
    title: varchar('title', { length: 120 }).notNull().default('Support Tickets'),
    description: text('description'),
    color: varchar('color', { length: 7 }).notNull().default('#E31B2F'),
    headerImageUrl: text('header_image_url'),
    thumbnailUrl: text('thumbnail_url'),
    footerText: varchar('footer_text', { length: 200 }),
    useDropdown: boolean('use_dropdown').notNull().default(false),
    buttonStyle: varchar('button_style', { length: 12 }).notNull().default('Primary'),
    buttonLabel: varchar('button_label', { length: 40 }).notNull().default('Open Ticket'),
    buttonEmoji: varchar('button_emoji', { length: 100 }),
    ticketChannelPrefix: varchar('ticket_channel_prefix', { length: 20 }).notNull().default('ticket'),
    welcomeMessage: text('welcome_message'),
    staffRoleIds: jsonb('staff_role_ids').notNull().default([]),
    maxOpenPerUser: integer('max_open_per_user').notNull().default(1),
    autoCloseHours: integer('auto_close_hours').notNull().default(48),
    enabled: boolean('enabled').notNull().default(true),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index('ticket_panels_guild_id_idx').on(t.guildId)]
);

export const ticketCategories = pgTable(
  'ticket_categories',
  {
    id: serial('id').primaryKey(),
    panelId: integer('panel_id').notNull(),
    guildId: varchar('guild_id', { length: 20 }).notNull(),
    label: varchar('label', { length: 80 }).notNull(),
    description: text('description'),
    emoji: varchar('emoji', { length: 100 }),
    categoryId: varchar('category_id', { length: 20 }),
    staffRoleIds: jsonb('staff_role_ids').notNull().default([]),
    requireModal: boolean('require_modal').notNull().default(false),
    modalQuestions: jsonb('modal_questions').notNull().default([]),
    priority: integer('priority').notNull().default(0),
    enabled: boolean('enabled').notNull().default(true),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index('ticket_categories_panel_id_idx').on(t.panelId)]
);

export const tickets = pgTable(
  'tickets',
  {
    id: serial('id').primaryKey(),
    guildId: varchar('guild_id', { length: 20 }).notNull(),
    panelId: integer('panel_id'),
    categoryId: integer('category_id'),
    channelId: varchar('channel_id', { length: 20 }).notNull().unique(),
    userId: varchar('user_id', { length: 20 }).notNull(),
    userTag: varchar('user_tag', { length: 120 }),
    claimerId: varchar('claimer_id', { length: 20 }),
    status: ticketStatusEnum('status').notNull().default('open'),
    priority: varchar('priority', { length: 12 }).notNull().default('normal'),
    subject: varchar('subject', { length: 200 }),
    transcriptUrl: text('transcript_url'),
    closedBy: varchar('closed_by', { length: 20 }),
    closedAt: timestamp('closed_at', { withTimezone: true }),
    lastActivityAt: timestamp('last_activity_at', { withTimezone: true }).defaultNow().notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    index('tickets_guild_id_status_idx').on(t.guildId, t.status),
    index('tickets_channel_id_unique').on(t.channelId),
  ]
);

export const emojiAutomations = pgTable(
  'emoji_automations',
  {
    id: serial('id').primaryKey(),
    guildId: varchar('guild_id', { length: 20 }).notNull().unique(),
    userId: varchar('user_id', { length: 20 }),
    emoji1: varchar('emoji_1', { length: 100 }),
    emoji2: varchar('emoji_2', { length: 100 }),
    emoji3: varchar('emoji_3', { length: 100 }),
    enabled: boolean('enabled').notNull().default(true),
    cooldownSec: integer('cooldown_sec').notNull().default(5),
    animatedOnly: boolean('animated_only').notNull().default(false),
    roleRestrictionIds: jsonb('role_restriction_ids').notNull().default([]),
    destinationPackId: varchar('destination_pack_id', { length: 20 }),
    skipDuplicates: boolean('skip_duplicates').notNull().default(true),
    stealHistory: jsonb('steal_history').notNull().default([]),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [unique('emoji_automations_guild_id_unique').on(t.guildId)]
);

// ---------------------------------------------------------------------------
// Aim Stays — 24/7 Voice & Screen Share
// ---------------------------------------------------------------------------

export const voicePersists = pgTable(
  'voice_persists',
  {
    id: serial('id').primaryKey(),
    guildId: varchar('guild_id', { length: 20 }).notNull().unique(),
    channelId: varchar('channel_id', { length: 20 }).notNull(),
    enabled: boolean('enabled').notNull().default(true),
    selfDeaf: boolean('self_deaf').notNull().default(false),
    selfMute: boolean('self_mute').notNull().default(false),
    autoReconnect: boolean('auto_reconnect').notNull().default(true),
    maxRetries: integer('max_retries').notNull().default(10),
    backoffBaseMs: integer('backoff_base_ms').notNull().default(1000),
    screenshareEnabled: boolean('screenshare_enabled').notNull().default(true),
    screenshareSource: streamSourceEnum('screenshare_source').notNull().default('canvas'),
    screenshareUrl: text('screenshare_url'),
    screenshareResolution: streamResolutionEnum('screenshare_resolution').notNull().default('720p'),
    screenshareFps: streamFpsEnum('screenshare_fps').notNull().default('30'),
    screenshareBitrateKbps: integer('screenshare_bitrate_kbps').notNull().default(2500),
    streamAutoRestart: boolean('stream_auto_restart').notNull().default(true),
    quietHoursStart: integer('quiet_hours_start'),
    quietHoursEnd: integer('quiet_hours_end'),
    fallbackChannelId: varchar('fallback_channel_id', { length: 20 }),
    alertWebhookUrl: text('alert_webhook_url'),
    configuredBy: varchar('configured_by', { length: 20 }),
    lastStatus: varchar('last_status', { length: 24 }).notNull().default('disabled'),
    lastError: text('last_error'),
    reconnectCount: integer('reconnect_count').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [unique('voice_persists_guild_id_unique').on(t.guildId)]
);

export const screenShareConfigs = pgTable(
  'screen_share_configs',
  {
    id: serial('id').primaryKey(),
    guildId: varchar('guild_id', { length: 20 }).notNull().unique(),
    enabled: boolean('enabled').notNull().default(false),
    source: streamSourceEnum('source').notNull().default('canvas'),
    sourceUrl: text('source_url'),
    resolution: streamResolutionEnum('resolution').notNull().default('720p'),
    fps: streamFpsEnum('fps').notNull().default('30'),
    bitrateKbps: integer('bitrate_kbps').notNull().default(2500),
    autoRestart: boolean('auto_restart').notNull().default(true),
    viewerCount: integer('viewer_count').notNull().default(0),
    ssrc: bigint('ssrc', { mode: 'number' }),
    secretKey: text('secret_key'),
    encryptionMode: varchar('encryption_mode', { length: 32 }).notNull().default('xsalsa20_poly1305'),
    lastStreamAt: timestamp('last_stream_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [unique('screen_share_configs_guild_id_unique').on(t.guildId)]
);

export const streamIncidents = pgTable(
  'stream_incidents',
  {
    id: serial('id').primaryKey(),
    guildId: varchar('guild_id', { length: 20 }).notNull(),
    type: varchar('type', { length: 40 }).notNull(), // 'voice_drop' | 'stream_drop' | 'reconnect'
    severity: varchar('severity', { length: 16 }).notNull().default('low'),
    channelId: varchar('channel_id', { length: 20 }),
    message: text('message'),
    details: jsonb('details').notNull().default({}),
    resolvedAt: timestamp('resolved_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    index('stream_incidents_guild_created_idx').on(t.guildId, t.createdAt),
  ]
);

// ---------------------------------------------------------------------------
// Aim Music — Boogie-Style Playback
// ---------------------------------------------------------------------------

export const aimMusicSettings = pgTable(
  'aim_music_settings',
  {
    id: serial('id').primaryKey(),
    guildId: varchar('guild_id', { length: 20 }).notNull().unique(),
    defaultVolume: integer('default_volume').notNull().default(60),
    djRoleId: varchar('dj_role_id', { length: 20 }),
    djMode: boolean('dj_mode').notNull().default(false),
    requestChannelId: varchar('request_channel_id', { length: 20 }),
    autoplay: boolean('autoplay').notNull().default(true),
    maxQueueLength: integer('max_queue_length').notNull().default(200),
    defaultFilters: jsonb('default_filters').notNull().default([]),
    stay247: boolean('stay_247').notNull().default(false),
    allowedVoiceChannelIds: jsonb('allowed_voice_channel_ids').notNull().default([]),
    blockedVoiceChannelIds: jsonb('blocked_voice_channel_ids').notNull().default([]),
    allowedTextChannelIds: jsonb('allowed_text_channel_ids').notNull().default([]),
    blockedTextChannelIds: jsonb('blocked_text_channel_ids').notNull().default([]),
    voteSkipThreshold: integer('vote_skip_threshold').notNull().default(2),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [unique('aim_music_settings_guild_id_unique').on(t.guildId)]
);

// ---------------------------------------------------------------------------
// Aim Talks — Groq Console AI Bot
// ---------------------------------------------------------------------------

export const aimTalksConfigs = pgTable(
  'aim_talks_configs',
  {
    id: serial('id').primaryKey(),
    guildId: varchar('guild_id', { length: 20 }).notNull().unique(),
    groqApiKeyEnc: text('groq_api_key_enc'),
    groqApiKeyBackupEnc: text('groq_api_key_backup_enc'),
    model: varchar('model', { length: 100 }).notNull().default('openai/gpt-oss-120b'),
    temperature: integer('temperature').notNull().default(90),
    topP: integer('top_p').notNull().default(95),
    maxTokens: integer('max_tokens').notNull().default(1500),
    persona: varchar('persona', { length: 80 }).notNull().default('default'),
    replyOnMention: boolean('reply_on_mention').notNull().default(true),
    replyOnReply: boolean('reply_on_reply').notNull().default(true),
    continueThreadWindowSec: integer('continue_thread_window_sec').notNull().default(300),
    languageMirroring: boolean('language_mirroring').notNull().default(true),
    perUserCooldownSec: integer('per_user_cooldown_sec').notNull().default(10),
    perChannelCooldownSec: integer('per_channel_cooldown_sec').notNull().default(5),
    memoryLength: integer('memory_length').notNull().default(20),
    blockedWords: jsonb('blocked_words').notNull().default([]),
    blockedTopics: jsonb('blocked_topics').notNull().default([]),
    enabled: boolean('enabled').notNull().default(true),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [unique('aim_talks_configs_guild_id_unique').on(t.guildId)]
);

// ---------------------------------------------------------------------------
// Webhooks & Audit
// ---------------------------------------------------------------------------

export const webhookConfigs = pgTable(
  'webhook_configs',
  {
    id: serial('id').primaryKey(),
    guildId: varchar('guild_id', { length: 20 }),
    botId: varchar('bot_id', { length: 40 }),
    name: varchar('name', { length: 100 }).notNull(),
    url: text('url').notNull(),
    username: varchar('username', { length: 80 }),
    avatarUrl: text('avatar_url'),
    embedColor: varchar('embed_color', { length: 7 }).notNull().default('#E31B2F'),
    securityAlerts: boolean('security_alerts').notNull().default(true),
    massMentionStrikes: boolean('mass_mention_strikes').notNull().default(true),
    ticketTranscripts: boolean('ticket_transcripts').notNull().default(true),
    vcReconnects: boolean('vc_reconnects').notNull().default(true),
    screenShareDrops: boolean('screen_share_drops').notNull().default(true),
    musicErrors: boolean('music_errors').notNull().default(true),
    groqRateLimits: boolean('groq_rate_limits').notNull().default(true),
    enabled: boolean('enabled').notNull().default(true),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    index('webhook_configs_guild_id_idx').on(t.guildId),
    index('webhook_configs_bot_id_idx').on(t.botId),
  ]
);

export const auditLogs = pgTable(
  'audit_logs',
  {
    id: serial('id').primaryKey(),
    userId: varchar('user_id', { length: 20 }),
    guildId: varchar('guild_id', { length: 20 }),
    action: varchar('action', { length: 64 }).notNull(),
    target: varchar('target', { length: 120 }),
    details: jsonb('details').notNull().default({}),
    ip: varchar('ip', { length: 64 }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    index('audit_logs_guild_created_idx').on(t.guildId, t.createdAt),
    index('audit_logs_action_idx').on(t.action),
  ]
);

// ---------------------------------------------------------------------------
// Zod insert schemas (for validation)
// ---------------------------------------------------------------------------

export const insertUserSchema = createInsertSchema(users);
export const insertGuildSchema = createInsertSchema(guilds);
export const insertBotStatusSchema = createInsertSchema(botStatuses);
export const insertSecureAimXConfigSchema = createInsertSchema(secureAimXConfigs);
export const insertMassMentionViolationSchema = createInsertSchema(massMentionViolations);
export const insertAdminMentionWatchSchema = createInsertSchema(adminMentionWatches);
export const insertTicketPanelSchema = createInsertSchema(ticketPanels);
export const insertTicketCategorySchema = createInsertSchema(ticketCategories);
export const insertTicketSchema = createInsertSchema(tickets);
export const insertEmojiAutomationSchema = createInsertSchema(emojiAutomations);
export const insertVoicePersistSchema = createInsertSchema(voicePersists);
export const insertScreenShareConfigSchema = createInsertSchema(screenShareConfigs);
export const insertStreamIncidentSchema = createInsertSchema(streamIncidents);
export const insertAimMusicSettingsSchema = createInsertSchema(aimMusicSettings);
export const insertAimTalksConfigSchema = createInsertSchema(aimTalksConfigs);
export const insertWebhookConfigSchema = createInsertSchema(webhookConfigs);
export const insertAuditLogSchema = createInsertSchema(auditLogs);
