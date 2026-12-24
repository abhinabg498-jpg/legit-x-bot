# language: PowerShell — LEGIT X bot guardian: starts all 4 bots, restarts on crash, loops forever
# Register once as a Scheduled Task (SYSTEM, at boot) — see infra\install-autostart.ps1
# Runs as a background service: checks every 30s, restarts any dead bot.

$root = 'E:\LEGIT X'
$bots = @(
    @{ Name = 'SECURE-AIM-X'; Script = 'apps\secure-aim-x\src\index.ts' },
    @{ Name = 'AIM-MUSIC';    Script = 'apps\aim-music\src\index.ts' },
    @{ Name = 'AIM-STAY';     Script = 'apps\aim-stay\src\index.ts' },
    @{ Name = 'AIM-TALKS';    Script = 'apps\aim-talks\src\index.ts' }
)

function Test-BotAlive($name) {
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" -ErrorAction SilentlyContinue |
        Where-Object { $_.CommandLine -match [regex]::Escape($name) } |
        Select-Object -First 1
}

$env:FFMPEG_PATH = 'C:\Users\Admin\AppData\Local\Microsoft\WinGet\Packages\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\ffmpeg-9.1-full_build\bin'
$nodeExe = (Get-Command node.exe).Source
$tsxPath = Join-Path $root 'node_modules\tsx\dist\cli.mjs'

Write-Host "[guardian] starting loop — will restart dead bots every 30s"

while ($true) {
    foreach ($bot in $bots) {
        $alive = Test-BotAlive $bot.Name
        if (-not $alive) {
            Write-Host "[guardian] $($bot.Name) is DOWN — restarting at $(Get-Date -Format 'HH:mm:ss')"
            try {
                Start-Process -FilePath $nodeExe `
                    -ArgumentList "`"$tsxPath`"", "`"$(Join-Path $root $bot.Script)`"" `
                    -WorkingDirectory $root `
                    -WindowStyle Hidden `
                    -RedirectStandardOutput (Join-Path $root "logs\$($bot.Name).log") `
                    -RedirectStandardError (Join-Path $root "logs\$($bot.Name).err.log")
            } catch {
                Write-Host "[guardian] failed to start $($bot.Name): $_"
            }
        }
    }
    Start-Sleep -Seconds 30
}
