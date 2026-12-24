# LEGIT X BOT — GitHub Repo Setup
# Run this after creating the GitHub repo (via web UI):
#   git remote add origin https://github.com/YOUR_USERNAME/REPO-NAME.git
#   .\push.ps1 -Remote origin -Branch main -Message "Initial LEGIT X ecosystem"
param(
  [string]$Remote = 'origin',
  [string]$Branch = 'main',
  [string]$Message = 'Update LEGIT X BOT ecosystem'
)

$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot

git add -A
$hasChanges = git diff --cached --quiet; if ($LASTEXITCODE -eq 0) {
  Write-Host 'No changes to commit.' -ForegroundColor Yellow
  exit 0
}
git commit -m $Message
git push -u $Remote $Branch
Write-Host "✓ pushed to $Remote/$Branch" -ForegroundColor Green
