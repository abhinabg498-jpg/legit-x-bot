#!/bin/bash
# ---------------------------------------------------------------------------
# LEGIT X BOTS — Oracle Cloud Free Tier deploy script
# Run this ONCE on a fresh Oracle Cloud ARM (Ampere A1) Ubuntu instance.
# It installs Node.js, FFmpeg, clones the repo, configures .env, and starts
# all 4 bots via PM2 with auto-restart.
# ---------------------------------------------------------------------------
set -euo pipefail

echo "============================================================"
echo "  LEGIT X BOTS — Oracle Cloud Free Tier deployment"
echo "============================================================"

# 1. System update
echo "[1/10] Updating system packages..."
sudo apt-get update -y
sudo apt-get upgrade -y

# 2. Install Node.js 20 LTS
echo "[2/10] Installing Node.js 20 LTS..."
if ! command -v node &>/dev/null || [[ "$(node -v)" != v20* ]]; then
  curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
  sudo apt-get install -y nodejs
fi
node --version
npm --version

# 3. Install FFmpeg (needed by AIM MUSIC & AIM STAY)
echo "[3/10] Installing FFmpeg..."
sudo apt-get install -y ffmpeg || {
  # Fallback: static build
  sudo apt-get install -y wget xz-utils
  cd /tmp
  wget -q https://johnvansickle.com/ffmpeg/releases/ffmpeg-release-amd64-static.tar.xz \
    || wget -q https://github.com/BtbN/FFmpeg-Builds/releases/download/autobuild-2024-01-12-12-32/ffmpeg-6.1-amd64-static.tar.xz
  tar -xf ffmpeg-*.tar.xz
  sudo cp ffmpeg-*/ffmpeg /usr/bin/ffmpeg
  sudo cp ffmpeg-*/ffprobe /usr/bin/ffprobe
  ffmpeg -version | head -1
}

# 4. Install Git & PM2
echo "[4/10] Installing Git & PM2..."
sudo apt-get install -y git
sudo npm install -g pm2@latest
pm2 --version

# 5. Clone repository
echo "[5/10] Cloning LEGIT X BOTS repository..."
REPO_URL="https://github.com/abhinabg498-jpg/legit-x-bot.git"
if [[ -d /home/ubuntu/legit-x-bot ]]; then
  cd /home/ubuntu/legit-x-bot
  git pull origin master
else
  git clone "$REPO_URL" /home/ubuntu/legit-x-bot
  cd /home/ubuntu/legit-x-bot
fi

# 6. Install dependencies (monorepo workspaces)
echo "[6/10] Installing Node.js dependencies..."
npm install
npm run build:shared 2>/dev/null || true

# 7. Environment variables — EDIT THESE BEFORE RUNNING
echo "[7/10] Setting up environment files..."
ENV_FILE="/home/ubuntu/legit-x-bot/.env"
if [[ ! -f "$ENV_FILE" ]]; then
  cat > "$ENV_FILE" <<'EOF'
# ============================================================
# LEGIT X BOTS — Oracle Cloud .env  (EDIT THESE VALUES)
# ============================================================

# Neon Serverless Postgres (get from Neon dashboard)
DATABASE_URL=postgresql://user:pass@ep-xxx.us-east-1.aws.neon.tech/dbname?sslmode=require
DATABASE_URL_UNPOOLED=postgresql://user:pass@ep-xxx.us-east-1.aws.neon.tech/dbname?sslmode=require

# Discord bot tokens (from Discord Developer Portal)
SECURE_AIM_X_TOKEN=your_bot_token_here
SECURE_AIM_X_CLIENT_ID=your_app_client_id
SECURE_AIM_X_CLIENT_SECRET=your_app_client_secret

AIM_MUSIC_TOKEN=your_bot_token_here
AIM_MUSIC_CLIENT_ID=your_app_client_id
AIM_MUSIC_CLIENT_SECRET=your_app_client_secret

AIM_STAY_TOKEN=your_bot_token_here
AIM_STAY_CLIENT_ID=your_app_client_id
AIM_STAY_CLIENT_SECRET=your_app_client_secret

AIM_TALKS_TOKEN=your_bot_token_here
AIM_TALKS_CLIENT_ID=your_app_client_id
AIM_TALKS_CLIENT_SECRET=your_app_client_secret

# Dashboard session secret (32+ random chars)
DASHBOARD_SESSION_SECRET=replace_with_32_plus_random_chars

# Admin credentials
ADMIN_EMAIL=aayussh560@gmail.com
ADMIN_PASSWORD_HASH=replace_with_scrypt_salt:key

# Bot-to-dashboard sync secret
BOT_SYNC_SECRET=legitx_sync_7f3a9c2e1b8d4f6a9c2e1b8d4f6a9c2e_prod

# Groq API keys for AIM TALKS
GROQ_API_KEY=your_groq_api_key
GROQ_API_KEY_BACKUP=your_backup_groq_key

# FFmpeg path
FFMPEG_PATH=/usr/bin
EOF
  echo "  WARNING: You MUST edit /home/ubuntu/legit-x-bot/.env with real values!"
  echo "  Then re-run: pm2 restart all"
fi

# Ensure .env is readable
chmod 600 "$ENV_FILE"

# 8. Start all bots with PM2
echo "[8/10] Starting all 4 bots with PM2..."
cd /home/ubuntu/legit-x-bot
pm2 delete all 2>/dev/null || true
pm2 start ecosystem.config.js
pm2 save

# 9. Set PM2 to start on boot
echo "[9/10] Configuring PM2 startup..."
sudo pm2 startup systemd -u ubuntu --hp /home/ubuntu 2>/dev/null || true
sudo systemctl enable pm2-ubuntu 2>/dev/null || true

# 10. Status check
echo "[10/10] Final status..."
sleep 5
pm2 list
echo ""
echo "============================================================"
echo "  DEPLOYMENT COMPLETE"
echo "============================================================"
echo "  Dashboard: https://legit-x-dashboard.vercel.app"
echo "  PM2 status : pm2 list"
echo "  Logs       : pm2 logs <bot-name>"
echo "  Restart    : pm2 restart all"
echo ""
echo "  NEXT STEPS:"
echo "  1. Edit /home/ubuntu/legit-x-bot/.env with your real tokens"
echo "  2. Run: pm2 restart all"
echo "  3. Verify: pm2 list"
echo "============================================================"
