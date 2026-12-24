#!/usr/bin/env bash
# LEGIT X — Linux startup script
# Usage: ./start.sh [all|secure-aim-x|aim-music|aim-stay|aim-talks|dashboard|migrate]
set -euo pipefail
cd "$(dirname "$0")"

if [ ! -f .env ]; then
  echo "❌ .env not found — run: npm run setup"
  exit 1
fi

TARGET="${1:-all}"
case "$TARGET" in
  migrate)      npm run db:migrate ;;
  secure-aim-x) npm run start:secure ;;
  aim-music)    npm run start:music ;;
  aim-stay)     npm run start:stay ;;
  aim-talks)    npm run start:talks ;;
  dashboard)    npm run start:dashboard ;;
  all)          npm run start:all ;;
  *) echo "Unknown target: $TARGET"; exit 1 ;;
esac
