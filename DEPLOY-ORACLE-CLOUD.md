# LEGIT X BOTS — Oracle Cloud Free Tier Deployment

Deploy all 4 Discord bots (SECURE AIM X, AIM MUSIC, AIM STAY, AIM TALKS) to Oracle Cloud Free Tier so they run 24/7 without your local PC.

## Prerequisites

1. **Oracle Cloud account** — https://cloud.oracle.com/
2. **Credit card** (for identity verification only — always-free tier is $0/month)
3. **GitHub repo** — `https://github.com/abhinabg498-jpg/legit-x-bot.git` (already pushed)
4. **Neon Postgres** — `DATABASE_URL` and `DATABASE_URL_UNPOOLED` from Neon dashboard
5. **Discord bot tokens** — 4 bot applications from Discord Developer Portal

---

## Step 1: Create Oracle Cloud VM

1. Log in to Oracle Cloud Console
2. Go to **Compute → Instances**
3. Click **Create instance**
4. Configure:
   - **Name:** `legit-x-bots`
   - **Placement:** Choose any available region
   - **Image:** Canonical Ubuntu (latest LTS, e.g. 22.04)
   - **Shape:** **Ampere A1 Compute** (ARM64) — this is the free tier
     - OCPUs: up to 4
     - Memory: up to 24 GB
   - **Networking:** VCN with public subnet
   - **SSH keys:** Generate new or upload existing
5. Click **Create**

## Step 2: Connect via SSH

```bash
ssh -i your-key.pem ubuntu@<your-instance-public-ip>
```

## Step 3: Run the Deploy Script

```bash
# Download and run the deploy script
wget https://raw.githubusercontent.com/abhinabg498-jpg/legit-x-bot/master/deploy-oracle-cloud.sh
chmod +x deploy-oracle-cloud.sh
./deploy-oracle-cloud.sh
```

The script will:
- Install Node.js 20 LTS, FFmpeg, Git, PM2
- Clone the repository
- Install all workspace dependencies
- Create a `.env` file (you must edit it with real values)
- Start all 4 bots via PM2
- Configure PM2 to start on boot

## Step 4: Configure Environment Variables

Edit the `.env` file with your real values:

```bash
nano /home/ubuntu/legit-x-bot/.env
```

Required values:
| Variable | Source |
|----------|--------|
| `DATABASE_URL` | Neon dashboard → Connection string |
| `DATABASE_URL_UNPOOLED` | Neon dashboard → Direct connection |
| `SECURE_AIM_X_TOKEN` | Discord Developer Portal → Bot token |
| `SECURE_AIM_X_CLIENT_ID` | Discord Developer Portal → Application ID |
| `SECURE_AIM_X_CLIENT_SECRET` | Discord Developer Portal → Client secret |
| `AIM_MUSIC_TOKEN` | Discord Developer Portal → Bot token |
| `AIM_MUSIC_CLIENT_ID` | Discord Developer Portal → Application ID |
| `AIM_MUSIC_CLIENT_SECRET` | Discord Developer Portal → Client secret |
| `AIM_STAY_TOKEN` | Discord Developer Portal → Bot token |
| `AIM_STAY_CLIENT_ID` | Discord Developer Portal → Application ID |
| `AIM_STAY_CLIENT_SECRET` | Discord Developer Portal → Client secret |
| `AIM_TALKS_TOKEN` | Discord Developer Portal → Bot token |
| `AIM_TALKS_CLIENT_ID` | Discord Developer Portal → Application ID |
| `AIM_TALKS_CLIENT_SECRET` | Discord Developer Portal → Client secret |
| `DASHBOARD_SESSION_SECRET` | 32+ random characters |
| `ADMIN_EMAIL` | `aayussh560@gmail.com` |
| `ADMIN_PASSWORD_HASH` | Scrypt `salt:key` hash |
| `BOT_SYNC_SECRET` | `legitx_sync_7f3a9c2e1b8d4f6a9c2e1b8d4f6a9c2e_prod` |
| `GROQ_API_KEY` | Groq Cloud → API key |
| `GROQ_API_KEY_BACKUP` | Groq Cloud → Backup API key |
| `FFMPEG_PATH` | `/usr/bin` |

After editing, restart all bots:

```bash
cd /home/ubuntu/legit-x-bot
pm2 restart all
```

## Step 5: Verify All Bots Online

```bash
pm2 list
```

You should see all 4 bots with status `online`:

```
┌──────────┬──────────┬──────────┬─────┬─────────┬──────────┬──────────┐
│ app name │ id │ mode │ pid │ status │ restart │ uptime │ memory   │
├──────────┼──────────┼──────────┼─────┼─────────┼──────────┼──────────┤
│ secure-aim-x │ 0 │ fork │ .... │ online │ 0 │ 1h:0m:s │ 45 MB   │
│ aim-music │ 1 │ fork │ .... │ online │ 0 │ 1h:0m:s │ 38 MB   │
│ aim-stay │ 2 │ fork │ .... │ online │ 0 │ 1h:0m:s │ 42 MB   │
│ aim-talks │ 3 │ fork │ .... │ online │ 0 │ 1h:0m:s │ 40 MB   │
└──────────┴──────────┴──────────┴─────┴─────────┴──────────┴──────────┘
```

View logs:

```bash
pm2 logs              # all bots
pm2 logs aim-talks    # specific bot
```

## Step 6: Verify Dashboard

Open `https://legit-x-dashboard.vercel.app` — all 4 bots should now show **Online** status.

## Maintenance Commands

```bash
# View all bot status
pm2 list

# View logs for specific bot
pm2 logs aim-talks --lines 50

# Restart all bots
pm2 restart all

# Restart specific bot
pm2 restart aim-stay

# Stop a bot
pm2 stop aim-music

# Delete a bot from PM2
pm2 delete aim-music

# Update from GitHub and restart
cd /home/ubuntu/legit-x-bot
git pull origin master
npm install
npm run build:shared
pm2 restart all
```

## Troubleshooting

| Problem | Solution |
|---------|----------|
| Bot won't start | Check `pm2 logs <bot-name>` for errors |
| Database connection fails | Verify `DATABASE_URL` in `.env` |
| Bot not in voice | Check `FFMPEG_PATH` and Discord voice permissions |
| AIM TALKS not replying | Verify `GROQ_API_KEY` is set |
| PM2 not starting on boot | Run `sudo pm2 startup systemd -u ubuntu --hp /home/ubuntu` |

## Cost

| Resource | Cost |
|----------|------|
| Oracle Cloud Ampere A1 (4 OCPU, 24GB RAM) | $0/month (Always-Free) |
| Neon Postgres (free tier) | $0/month |
| Vercel Dashboard (hobby) | $0/month |
| **Total monthly cost** | **$0** |

---

## Files in this deployment

- `deploy-oracle-cloud.sh` — One-click deploy script
- `ecosystem.config.js` — PM2 configuration for all 4 bots
- `.env` — Environment variables (create locally, never commit)
