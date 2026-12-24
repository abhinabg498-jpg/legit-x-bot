# language: PowerShell â€” LEGIT X bot guardian: starts all 4 bots, restarts on crash, logs to logs/
# Register once as a Scheduled Task (SYSTEM, at boot) â€” see infra\install-autostart.ps1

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
$env:Path = "$env:Path;$bin"
$nodeExe = (Get-Command node.exe).Source
$tsxPath = Join-Path $root 'node_modules\tsx\dist\cli.mjs'

foreach ($bot in $bots) {
    if (Test-BotAlive $bot.Name) { continue }  # already running â€” never double-start

    # quote every path â€” 'E:\LEGIT X' has a space; unquoted, node splits argv on it
    Start-Process -FilePath $nodeExe `
        -ArgumentList "`"$tsxPath`"", "`"$(Join-Path $root $bot.Script)`"" `
        -WorkingDirectory $root `
        -WindowStyle Hidden `
        -RedirectStandardOutput (Join-Path $root "logs\$($bot.Name).log") `
        -RedirectStandardError (Join-Path $root "logs\$($bot.Name).err.log")
}

Write-Host "[guardian] all 4 bots ensured at $(Get-Date -Format 'HH:mm:ss')"
