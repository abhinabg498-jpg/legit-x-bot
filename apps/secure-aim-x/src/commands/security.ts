// language: TypeScript, bot: SECURE AIM X — security & antinuke & antiraid commands
import { SlashCommandBuilder, ChatInputCommandInteraction, PermissionFlagsBits, EmbedBuilder } from 'discord.js';
import { getModels, brandEmbed, successEmbed, errorEmbed, warnEmbed, BRAND } from '@legitx/shared';
import { Op } from 'sequelize';
import type { Command } from './index.js';
import { DEFAULT_THRESHOLDS, isActorProtected, enforce, type Punishment } from '../security/antinuke.js';
import { lockdown, unlockdown, isLockdownActive } from '../security/lockdown.js';
import { analyzeEvents, generateSecurityReport } from '../security/ai.js';

const adminOnly = (b: any): any => b.setDefaultMemberPermissions(PermissionFlagsBits.Administrator);

const securityCommands: Command[] = [
  // ---------- /security ----------
  {
    data: new SlashCommandBuilder()
      .setName('security')
      .setDescription('SECURE AIM X security controls')
      .addSubcommand((s) => s.setName('setup').setDescription('Initialize security for this server'))
      .addSubcommand((s) => s.setName('status').setDescription('Show current security status'))
      .addSubcommand((s) => s.setName('lockdown').setDescription('Engage emergency lockdown').addStringOption((o) => o.setName('reason').setDescription('Reason').setRequired(true)))
      .addSubcommand((s) => s.setName('unlock').setDescription('Lift lockdown'))
      .addSubcommand((s) => s.setName('scan').setDescription('Run a security scan'))
      .addSubcommand((s) => s.setName('report').setDescription('AI security report for the last 7 days'))
      .addSubcommand((s) => s.setName('whitelist').setDescription('Add a whitelisted role (immune to enforcement)').addRoleOption((o) => o.setName('role').setDescription('Role').setRequired(true)))
      .addSubcommand((s) => s.setName('unwhitelist').setDescription('Remove a whitelisted role').addRoleOption((o) => o.setName('role').setDescription('Role').setRequired(true)))
      .addSubcommand((s) => s.setName('trusted').setDescription('Add a trusted user').addUserOption((o) => o.setName('user').setDescription('User').setRequired(true)))
      .addSubcommand((s) => s.setName('untrusted').setDescription('Remove a trusted user').addUserOption((o) => o.setName('user').setDescription('User').setRequired(true)))
      .addSubcommand((s) => s.setName('incidents').setDescription('List recent security incidents'))
      .addSubcommand((s) => s.setName('history').setDescription('Recent security events for a user').addUserOption((o) => o.setName('user').setDescription('User').setRequired(true)))
      .addSubcommand((s) => s.setName('config').setDescription('Show full security configuration (toggles + JSON configs)'))
      .addSubcommand((s) => s.setName('restore').setDescription('Restore lockdown state or reset security config to defaults')
        .addStringOption((o) => o.setName('what').setDescription('What to restore').setRequired(false)
          .addChoices({ name: 'lift lockdown from snapshot', value: 'lockdown' }, { name: 'reset config to defaults', value: 'defaults' }))),
    execute: async (interaction: ChatInputCommandInteraction) => {
      if (!interaction.guild) return;
      const { GuildConfig, TrustedUser, WhitelistedRole, SecurityIncident, SecurityEvent } = getModels();
      const sub = interaction.options.getSubcommand();
      const guild = interaction.guild;

      // permission gate: admins only for setup/lockdown/config; moderators can view
      const isAdmin = interaction.memberPermissions?.has(PermissionFlagsBits.Administrator) ?? false;
      if (['setup', 'lockdown', 'unlock', 'whitelist', 'unwhitelist', 'trusted', 'untrusted', 'config', 'restore'].includes(sub) && !isAdmin) {
        return void interaction.reply({ embeds: [errorEmbed('⛔ Permission Denied', 'Administrator permission required.')], ephemeral: true });
      }

      switch (sub) {
        case 'setup': {
          await GuildConfig.findOrCreate({ where: { guildId: guild.id } });
          // seed default antinuke rules
          const { AntinukeRule } = getModels();
          for (const [event, def] of Object.entries(DEFAULT_THRESHOLDS)) {
            await AntinukeRule.findOrCreate({
              where: { guildId: guild.id, event },
              defaults: { threshold: def.threshold, windowSec: def.windowSec, punishment: def.punishment },
            });
          }
          await GuildConfig.update({ antinukeEnabled: true, antiraidEnabled: true, antispamEnabled: true }, { where: { guildId: guild.id } });
          await interaction.reply({ embeds: [successEmbed('🛡️ Security Initialized', `Anti-nuke, anti-raid and anti-spam are now **enabled** with default thresholds.\n\nUse \`/security config\`, \`/antinuke config\` and the dashboard to tune.`)], ephemeral: false });
          break;
        }
        case 'status': {
          const cfg = await GuildConfig.findOne({ where: { guildId: guild.id } });
          const lock = await isLockdownActive(guild.id);
          const trusted = await TrustedUser.count({ where: { guildId: guild.id } });
          const em = brandEmbed({
            title: '🛡️ Security Status',
            fields: [
              { name: 'Anti-Nuke', value: cfg?.antinukeEnabled ? '✅ Enabled' : '❌ Disabled', inline: true },
              { name: 'Anti-Raid', value: cfg?.antiraidEnabled ? '✅ Enabled' : '❌ Disabled', inline: true },
              { name: 'Anti-Spam', value: cfg?.antispamEnabled ? '✅ Enabled' : '❌ Disabled', inline: true },
              { name: 'Lockdown', value: lock ? '🚨 ACTIVE' : '✅ Normal', inline: true },
              { name: 'Trusted Users', value: String(trusted), inline: true },
              { name: 'Verification Level', value: guild.verificationLevel.toString(), inline: true },
            ],
          });
          await interaction.reply({ embeds: [em] });
          break;
        }
        case 'lockdown': {
          const reason = interaction.options.getString('reason', true);
          const res = await lockdown(guild, reason, interaction.user.id);
          if (res.ok) await interaction.reply({ embeds: [warnEmbed('🚨 Lockdown Engaged', `**Reason:** ${reason}\n${res.detail}\n\nUse \`/security unlock\` to restore.`)] });
          else await interaction.reply({ embeds: [errorEmbed('Lockdown Failed', res.detail)], ephemeral: true });
          break;
        }
        case 'unlock': {
          const res = await unlockdown(guild, interaction.user.id);
          await interaction.reply({ embeds: [res.ok ? successEmbed('🔓 Lockdown Lifted', res.detail) : errorEmbed('Failed', res.detail)] });
          break;
        }
        case 'scan': {
          await interaction.deferReply();
          const { Guild } = getModels();
          const since = new Date(Date.now() - 24 * 3600_000);
          const events24h = await SecurityEvent.count({ where: { guildId: guild.id, createdAt: { [Op.gte]: since } as never } });
          const highEvents = await SecurityEvent.count({ where: { guildId: guild.id, severity: { [Op.in]: ['high', 'critical'] } as never, createdAt: { [Op.gte]: since } as never } });
          const openIncidents = await SecurityIncident.count({ where: { guildId: guild.id, status: 'open' } });
          // simple heuristics
          const issues: string[] = [];
          if ((guild.verificationLevel as number) === 0) issues.push('Verification level is **None** — raise it to slow raiders.');
          if (guild.members.cache.filter((m) => m.user.bot).size > guild.memberCount * 0.3) issues.push('High bot ratio — audit bot permissions.');
          const adminRoles = guild.roles.cache.filter((r) => r.permissions.has(PermissionFlagsBits.Administrator) && !r.managed && r.members.size > 5);
          if (adminRoles.size > 0) issues.push(`${adminRoles.size} role(s) with Administrator have >5 members: ${adminRoles.map((r) => r.name).join(', ')}`);
          const everyone = guild.roles.everyone;
          if (everyone.permissions.has(PermissionFlagsBits.MentionEveryone)) issues.push('@everyone can mention everyone — consider removing.');
          const score = Math.max(0, 100 - (highEvents * 5) - (openIncidents * 10) - issues.length * 5);
          await Guild.update({ protectionScore: score }, { where: { guildId: guild.id } });
          await interaction.editReply({ embeds: [brandEmbed({
            title: '🔍 Security Scan',
            description: `**Protection Score: ${score}/100**\n\nEvents (24h): ${events24h} (${highEvents} high/critical)\nOpen incidents: ${openIncidents}\n\n${issues.length ? '**Findings:**\n' + issues.map((i) => `• ${i}`).join('\n') : '✅ No issues found.'}`,
            color: score >= 80 ? BRAND.success : score >= 50 ? BRAND.warning : BRAND.danger,
          })] });
          break;
        }
        case 'report': {
          await interaction.deferReply();
          const report = await generateSecurityReport(interaction.client, guild.id);
          if (!report) {
            await interaction.editReply({ embeds: [warnEmbed('🤖 AI Unavailable', 'No AI provider configured. Set one via `/security config ai` or the dashboard → AI Configuration.')] });
            return;
          }
          await interaction.editReply({ embeds: [brandEmbed({ title: '🤖 AI Security Report (7 days)', description: report.slice(0, 4000) })] });
          break;
        }
        case 'whitelist': {
          const role = interaction.options.getRole('role', true);
          await WhitelistedRole.findOrCreate({ where: { guildId: guild.id, roleId: role.id }, defaults: { addedBy: interaction.user.id } });
          await interaction.reply({ embeds: [successEmbed('✅ Role Whitelisted', `<@&${role.id}> members are now immune to anti-nuke enforcement.`)], ephemeral: true });
          break;
        }
        case 'unwhitelist': {
          const role = interaction.options.getRole('role', true);
          await WhitelistedRole.destroy({ where: { guildId: guild.id, roleId: role.id } });
          await interaction.reply({ embeds: [successEmbed('✅ Role Removed', `<@&${role.id}> removed from whitelist.`)], ephemeral: true });
          break;
        }
        case 'trusted': {
          const user = interaction.options.getUser('user', true);
          await TrustedUser.findOrCreate({ where: { guildId: guild.id, userId: user.id }, defaults: { addedBy: interaction.user.id } });
          await interaction.reply({ embeds: [successEmbed('✅ Trusted User Added', `${user} is now trusted — anti-nuke will not act on them.`)], ephemeral: true });
          break;
        }
        case 'untrusted': {
          const user = interaction.options.getUser('user', true);
          await TrustedUser.destroy({ where: { guildId: guild.id, userId: user.id } });
          await interaction.reply({ embeds: [successEmbed('✅ Trusted User Removed', `${user} removed from trusted list.`)], ephemeral: true });
          break;
        }
        case 'incidents': {
          const incidents = await SecurityIncident.findAll({ where: { guildId: guild.id }, order: [['createdAt', 'DESC']], limit: 10 });
          if (!incidents.length) return void interaction.reply({ embeds: [successEmbed('✅ No Incidents', 'No security incidents recorded.')], ephemeral: true });
          const em = brandEmbed({
            title: '🚨 Recent Security Incidents',
            description: incidents.map((i) =>
              `**[${i.severity.toUpperCase()}]** ${i.kind} — <t:${Math.floor(i.createdAt.getTime() / 1000)}:R>\n${(i.summary ?? '').slice(0, 150)}\nStatus: ${i.status}`,
            ).join('\n\n'),
            color: BRAND.warning,
          });
          await interaction.reply({ embeds: [em], ephemeral: true });
          break;
        }
        case 'history': {
          const user = interaction.options.getUser('user', true);
          const events = await SecurityEvent.findAll({ where: { guildId: guild.id, actorId: user.id }, order: [['createdAt', 'DESC']], limit: 15 });
          if (!events.length) return void interaction.reply({ embeds: [successEmbed('✅ Clean Record', `${user.tag} has no security events.`)], ephemeral: true });
          const em = brandEmbed({
            title: `📋 Security History — ${user.tag}`,
            description: events.map((e) => `\`${e.type}\` ${e.severity} — <t:${Math.floor(e.createdAt.getTime() / 1000)}:R> ${e.actionTaken ? `→ ${e.actionTaken}` : ''}`).join('\n'),
            color: BRAND.warning,
          });
          await interaction.reply({ embeds: [em], ephemeral: true });
          break;
        }
        case 'config': {
          const cfg = await GuildConfig.findOne({ where: { guildId: guild.id } });
          const fmt = (v: unknown) => '```json\n' + JSON.stringify(v ?? {}, null, 2).slice(0, 900) + '\n```';
          await interaction.reply({ embeds: [brandEmbed({
            title: '⚙️ Security Configuration',
            fields: [
              { name: 'Anti-Nuke', value: cfg?.antinukeEnabled ? '✅ Enabled' : '❌ Disabled', inline: true },
              { name: 'Anti-Raid', value: cfg?.antiraidEnabled ? '✅ Enabled' : '❌ Disabled', inline: true },
              { name: 'Anti-Spam', value: cfg?.antispamEnabled ? '✅ Enabled' : '❌ Disabled', inline: true },
              { name: 'Anti-Raid Config', value: fmt(cfg?.antiraidConfig), inline: false },
              { name: 'Anti-Spam / AutoMod Config', value: fmt(cfg?.antispamConfig), inline: false },
              { name: 'Notifications', value: fmt(cfg?.notificationConfig), inline: false },
            ],
          })], ephemeral: true });
          break;
        }
        case 'restore': {
          const what = interaction.options.getString('what') ?? 'lockdown';
          if (what === 'defaults') {
            const { AntinukeRule } = getModels();
            for (const [event, def] of Object.entries(DEFAULT_THRESHOLDS)) {
              await AntinukeRule.upsert({
                guildId: guild.id, event, threshold: def.threshold, windowSec: def.windowSec,
                punishment: def.punishment, enabled: true,
              } as never);
            }
            await GuildConfig.upsert({
              guildId: guild.id, antinukeEnabled: true, antiraidEnabled: true, antispamEnabled: true,
              antiraidConfig: {}, antispamConfig: {}, notificationConfig: {}, loggingConfig: {}, moderationConfig: {},
            } as never);
            await interaction.reply({ embeds: [successEmbed('♻️ Security Config Restored', 'Anti-nuke rules and module configs reset to defaults.')], ephemeral: true });
          } else {
            const res = await unlockdown(guild, interaction.user.id);
            await interaction.reply({ embeds: [res.ok ? successEmbed('♻️ Lockdown Restored', res.detail) : warnEmbed('Nothing to Restore', res.detail)], ephemeral: true });
          }
          break;
        }
      }
    },
  },

  // ---------- /antinuke ----------
  {
    data: adminOnly(new SlashCommandBuilder()
      .setName('antinuke')
      .setDescription('Anti-nuke configuration')
      .addSubcommand((s) => s.setName('enable').setDescription('Enable anti-nuke'))
      .addSubcommand((s) => s.setName('disable').setDescription('Disable anti-nuke'))
      .addSubcommand((s) => s.setName('config').setDescription('Show anti-nuke config'))
      .addSubcommand((s) => s.setName('threshold')
        .setDescription('Set threshold for an event')
        .addStringOption((o) => o.setName('event').setDescription('Event type').setRequired(true)
          .addChoices(...Object.keys(DEFAULT_THRESHOLDS).map((k) => ({ name: k.replaceAll('_', ' '), value: k }))))
        .addIntegerOption((o) => o.setName('count').setDescription('Events before action').setRequired(true).setMinValue(1).setMaxValue(50))
        .addIntegerOption((o) => o.setName('window').setDescription('Time window (seconds)').setRequired(false).setMinValue(1).setMaxValue(600))
        .addStringOption((o) => o.setName('punishment').setDescription('Action against violator').setRequired(false)
          .addChoices({ name: 'none', value: 'none' }, { name: 'strip roles', value: 'strip_roles' }, { name: 'timeout', value: 'timeout' }, { name: 'kick', value: 'kick' }, { name: 'ban', value: 'ban' })))
      .addSubcommand((s) => s.setName('logs').setDescription('Recent anti-nuke security events')
        .addIntegerOption((o) => o.setName('limit').setDescription('How many events to show (1-25)').setMinValue(1).setMaxValue(25)))
      .addSubcommand((s) => s.setName('protection').setDescription('View or toggle protection for a monitored event')
        .addStringOption((o) => o.setName('event').setDescription('Event type').setRequired(false)
          .addChoices(...Object.keys(DEFAULT_THRESHOLDS).map((k) => ({ name: k.replaceAll('_', ' '), value: k }))))
        .addBooleanOption((o) => o.setName('enabled').setDescription('Enable or disable protection for this event')))
      .addSubcommand((s) => s.setName('test').setDescription('Verify anti-nuke is armed'))),
    execute: async (interaction: ChatInputCommandInteraction) => {
      if (!interaction.guild) return;
      const { GuildConfig, AntinukeRule } = getModels();
      const sub = interaction.options.getSubcommand();
      const guild = interaction.guild;

      switch (sub) {
        case 'enable':
          await GuildConfig.upsert({ guildId: guild.id, antinukeEnabled: true } as never);
          await interaction.reply({ embeds: [successEmbed('🛡️ Anti-Nuke Enabled', 'All monitored events are now protected.')], ephemeral: true });
          break;
        case 'disable':
          await GuildConfig.update({ antinukeEnabled: false }, { where: { guildId: guild.id } });
          await interaction.reply({ embeds: [warnEmbed('⚠️ Anti-Nuke Disabled', 'Your server is no longer protected against nukes.')], ephemeral: true });
          break;
        case 'config': {
          const rules = await AntinukeRule.findAll({ where: { guildId: guild.id } });
          const em = brandEmbed({
            title: '⚙️ Anti-Nuke Configuration',
            description: rules.length
              ? rules.map((r) => `\`${r.event}\` — ${r.threshold}x in ${r.windowSec}s → **${r.punishment?.replace('_', ' ')}** ${r.enabled ? '✅' : '⏸️'}`).join('\n')
              : 'No rules configured. Run `/security setup` first.',
          });
          await interaction.reply({ embeds: [em], ephemeral: true });
          break;
        }
        case 'threshold': {
          const event = interaction.options.getString('event', true) as keyof typeof DEFAULT_THRESHOLDS;
          const count = interaction.options.getInteger('count', true);
          const windowSec = interaction.options.getInteger('window') ?? DEFAULT_THRESHOLDS[event]?.windowSec ?? 10;
          const punishment = interaction.options.getString('punishment') ?? DEFAULT_THRESHOLDS[event]?.punishment ?? 'strip_roles';
          await AntinukeRule.upsert({ guildId: guild.id, event, threshold: count, windowSec, punishment } as never);
          await interaction.reply({ embeds: [successEmbed('✅ Threshold Updated', `\`${event}\`: **${count}x** in **${windowSec}s** → **${punishment.replace('_', ' ')}**`)], ephemeral: true });
          break;
        }
        case 'logs': {
          const { SecurityEvent } = getModels();
          const limit = interaction.options.getInteger('limit') ?? 15;
          const events = await SecurityEvent.findAll({ where: { guildId: guild.id }, order: [['createdAt', 'DESC']], limit });
          if (!events.length) return void interaction.reply({ embeds: [successEmbed('✅ No Security Events', 'Nothing has been recorded yet.')], ephemeral: true });
          await interaction.reply({ embeds: [brandEmbed({
            title: `📜 Anti-Nuke Logs (latest ${events.length})`,
            description: events.map((e: any) =>
              `**[${String(e.severity).toUpperCase()}]** \`${e.type}\` — ${e.actorId ? `<@${e.actorId}>` : 'unknown actor'} <t:${Math.floor(e.createdAt.getTime() / 1000)}:R>${e.actionTaken ? `\n↳ ${e.actionTaken}` : ''}`,
            ).join('\n').slice(0, 3900),
            color: BRAND.warning,
          })], ephemeral: true });
          break;
        }
        case 'protection': {
          const event = interaction.options.getString('event') as keyof typeof DEFAULT_THRESHOLDS | null;
          const enabledOpt = interaction.options.getBoolean('enabled');
          if (!event) {
            const rules = await AntinukeRule.findAll({ where: { guildId: guild.id } });
            const byEvent = new Map(rules.map((r: any) => [r.event as string, r]));
            const lines = Object.entries(DEFAULT_THRESHOLDS).map(([k, def]) => {
              const r: any = byEvent.get(k);
              const on = r ? r.enabled : true;
              return `${on ? '🟢' : '⚪'} \`${k}\` — ${r?.threshold ?? def.threshold}x/${r?.windowSec ?? def.windowSec}s → ${r?.punishment ?? def.punishment}`;
            });
            await interaction.reply({ embeds: [brandEmbed({ title: '🛡️ Protection Matrix', description: lines.join('\n') })], ephemeral: true });
            break;
          }
          const def = DEFAULT_THRESHOLDS[event];
          if (enabledOpt === null || enabledOpt === undefined) {
            const r = await AntinukeRule.findOne({ where: { guildId: guild.id, event } });
            await interaction.reply({ embeds: [brandEmbed({
              title: `🛡️ Protection — ${event}`,
              fields: [
                { name: 'Enabled', value: (r ? r.enabled : true) ? '🟢 On' : '⚪ Off', inline: true },
                { name: 'Threshold', value: `${r?.threshold ?? def.threshold}x`, inline: true },
                { name: 'Window', value: `${r?.windowSec ?? def.windowSec}s`, inline: true },
                { name: 'Punishment', value: String(r?.punishment ?? def.punishment), inline: true },
              ],
            })], ephemeral: true });
            break;
          }
          await AntinukeRule.upsert({
            guildId: guild.id, event, enabled: enabledOpt, threshold: def.threshold, windowSec: def.windowSec, punishment: def.punishment,
          } as never);
          await interaction.reply({ embeds: [successEmbed(enabledOpt ? '🟢 Protection Enabled' : '⚪ Protection Disabled', `\`${event}\` is now ${enabledOpt ? 'monitored' : 'exempt from anti-nuke'}.`)], ephemeral: true });
          break;
        }
        case 'test': {
          const cfg = await GuildConfig.findOne({ where: { guildId: guild.id } });
          const botPerms = guild.members.me?.permissions;
          const needed = ['ManageRoles', 'ModerateMembers', 'ManageChannels', 'ViewAuditLog'];
          const missing = botPerms ? needed.filter((p) => !botPerms.has(p as never)) : needed;
          await interaction.reply({ embeds: [brandEmbed({
            title: '🧪 Anti-Nuke Self-Test',
            fields: [
              { name: 'Enabled', value: cfg?.antinukeEnabled ? '✅' : '❌ (run /security setup)', inline: true },
              { name: 'Permissions', value: missing.length ? '❌ Missing: ' + missing.join(', ') : '✅ All present', inline: true },
              { name: 'My Role Position', value: `${guild.members.me?.roles.highest.position ?? 0}/${guild.roles.cache.size}`, inline: true },
            ],
            color: missing.length || !cfg?.antinukeEnabled ? BRAND.warning : BRAND.success,
          })], ephemeral: true });
          break;
        }
      }
    },
  },

  // ---------- /antiraid ----------
  {
    data: adminOnly(new SlashCommandBuilder()
      .setName('antiraid')
      .setDescription('Anti-raid configuration')
      .addSubcommand((s) => s.setName('enable').setDescription('Enable anti-raid'))
      .addSubcommand((s) => s.setName('disable').setDescription('Disable anti-raid'))
      .addSubcommand((s) => s.setName('config')
        .setDescription('Configure anti-raid')
        .addIntegerOption((o) => o.setName('join_threshold').setDescription('Joins before raid alert').setMinValue(3).setMaxValue(100))
        .addIntegerOption((o) => o.setName('window').setDescription('Window in seconds').setMinValue(5).setMaxValue(300))
        .addIntegerOption((o) => o.setName('min_account_age').setDescription('Min account age (days)').setMinValue(0).setMaxValue(90))
        .addBooleanOption((o) => o.setName('auto_lockdown').setDescription('Auto-lockdown on raid')))),
    execute: async (interaction: ChatInputCommandInteraction) => {
      if (!interaction.guild) return;
      const { GuildConfig } = getModels();
      const sub = interaction.options.getSubcommand();
      const guild = interaction.guild;
      if (sub === 'enable') {
        await GuildConfig.upsert({ guildId: guild.id, antiraidEnabled: true } as never);
        await interaction.reply({ embeds: [successEmbed('🛡️ Anti-Raid Enabled')], ephemeral: true });
      } else if (sub === 'disable') {
        await GuildConfig.update({ antiraidEnabled: false }, { where: { guildId: guild.id } });
        await interaction.reply({ embeds: [warnEmbed('⚠️ Anti-Raid Disabled')], ephemeral: true });
      } else {
        const cfgRow = await GuildConfig.findOne({ where: { guildId: guild.id } });
        const cfg = { joinThreshold: 10, joinWindowSec: 30, minAccountAgeDays: 7, autoLockdown: true, ...(cfgRow?.antiraidConfig ?? {}) } as Record<string, number | boolean>;
        const jt = interaction.options.getInteger('join_threshold');
        const w = interaction.options.getInteger('window');
        const age = interaction.options.getInteger('min_account_age');
        const al = interaction.options.getBoolean('auto_lockdown');
        if (jt != null) cfg.joinThreshold = jt;
        if (w != null) cfg.joinWindowSec = w;
        if (age != null) cfg.minAccountAgeDays = age;
        if (al != null) cfg.autoLockdown = al;
        await GuildConfig.update({ antiraidConfig: cfg, antiraidEnabled: true }, { where: { guildId: guild.id } });
        await interaction.reply({ embeds: [brandEmbed({
          title: '⚙️ Anti-Raid Configuration',
          fields: [
            { name: 'Join Threshold', value: `${cfg.joinThreshold} joins`, inline: true },
            { name: 'Window', value: `${cfg.joinWindowSec}s`, inline: true },
            { name: 'Min Account Age', value: `${cfg.minAccountAgeDays}d`, inline: true },
            { name: 'Auto Lockdown', value: cfg.autoLockdown ? '✅' : '❌', inline: true },
          ],
        })], ephemeral: true });
      }
    },
  },

  // ---------- /antispam ----------
  {
    data: adminOnly(new SlashCommandBuilder()
      .setName('antispam')
      .setDescription('Anti-spam configuration')
      .addSubcommand((s) => s.setName('enable').setDescription('Enable anti-spam'))
      .addSubcommand((s) => s.setName('disable').setDescription('Disable anti-spam'))
      .addSubcommand((s) => s.setName('config')
        .setDescription('Configure anti-spam')
        .addIntegerOption((o) => o.setName('messages').setDescription('Messages allowed per window').setMinValue(3).setMaxValue(30))
        .addIntegerOption((o) => o.setName('window').setDescription('Window in seconds').setMinValue(1).setMaxValue(60))
        .addIntegerOption((o) => o.setName('timeout').setDescription('Timeout minutes').setMinValue(1).setMaxValue(1440)))),
    execute: async (interaction: ChatInputCommandInteraction) => {
      if (!interaction.guild) return;
      const { GuildConfig } = getModels();
      const sub = interaction.options.getSubcommand();
      const guild = interaction.guild;
      if (sub === 'enable') {
        await GuildConfig.upsert({ guildId: guild.id, antispamEnabled: true } as never);
        await interaction.reply({ embeds: [successEmbed('🛡️ Anti-Spam Enabled')], ephemeral: true });
      } else if (sub === 'disable') {
        await GuildConfig.update({ antispamEnabled: false }, { where: { guildId: guild.id } });
        await interaction.reply({ embeds: [warnEmbed('⚠️ Anti-Spam Disabled')], ephemeral: true });
      } else {
        const cfgRow = await GuildConfig.findOne({ where: { guildId: guild.id } });
        const cfg = { msgThreshold: 7, windowSec: 5, timeoutMinutes: 10, ...(cfgRow?.antispamConfig ?? {}) } as Record<string, number>;
        const m = interaction.options.getInteger('messages');
        const w = interaction.options.getInteger('window');
        const t = interaction.options.getInteger('timeout');
        if (m != null) cfg.msgThreshold = m;
        if (w != null) cfg.windowSec = w;
        if (t != null) cfg.timeoutMinutes = t;
        await GuildConfig.update({ antispamConfig: cfg, antispamEnabled: true }, { where: { guildId: guild.id } });
        await interaction.reply({ embeds: [brandEmbed({
          title: '⚙️ Anti-Spam Configuration',
          description: `**${cfg.msgThreshold} messages** per **${cfg.windowSec}s** → **${cfg.timeoutMinutes} min** timeout`,
        })], ephemeral: true });
      }
    },
  },
];

export { securityCommands };
