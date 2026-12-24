# ============================================================
# LEGIT X BOT — Windows startup script
# Run:  .\start.ps1        (all bots + dashboard)
#       .\start.ps1 -Bot secure-aim-x   (single bot)
# ============================================================
param(
  [Parameter(Position=0)]
  [ValidateSet('all', 'secure-aim-x', 'aim-music', 'aim-stay', 'aim-talks', 'dashboard', 'migrate')]
  [string]$Target = 'all'
)

$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot

if (-not (Test-Path '.env')) {
  Write-Host '❌ .env not found — run: npm run setup' -ForegroundColor Red
  exit 1
}

switch ($Target) {
  'migrate'     { npm run db:migrate }
  'secure-aim-x' { npm run start:secure }
  'aim-music'    { npm run start:music }
  'aim-stay'     { npm run start:stay }
  'aim-talks'    { npm run start:talks }
  'dashboard'    { npm run start:dashboard }
  'all' {
    Write-Host '🚀 Starting all LEGIT X bots (supervised)…' -ForegroundColor Cyan
    npm run start:all
  }
}
