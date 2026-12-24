# language: PowerShell — LEGIT X bot guardian: 24/7 daemon, never exits
# Runs as a background service: checks every 15s, restarts any dead bot.
# All 4 bots forced online permanently: SECURE AIM X, AIM MUSIC, AIM STAY, AIM TALKS.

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

function Write-GuardianLog($msg) {
    $ts = Get-Date -Format 'yyyy-MM-dd HH:mm:ss'
    "$ts | $msg" | Out-File -FilePath (Join-Path $root 'logs\guardian.log') -Append
    Write-Host "$ts | $msg"
}

Write-GuardianLog '[guardian] 24/7 DAEMON STARTED — all bots forced online'

while ($true) {
    foreach ($bot in $bots) {
        $alive = Test-BotAlive $bot.Name
        if (-not $alive) {
            Write-GuardianLog "[guardian] $($bot.Name) is DOWN — restarting"
            try {
                Start-Process -FilePath $nodeExe `
                    -ArgumentList "`"$tsxPath`"", "`"$(Join-Path $root $bot.Script)`"" `
                    -WorkingDirectory $root `
                    -WindowStyle Hidden `
                    -RedirectStandardOutput (Join-Path $root "logs\$($bot.Name).log") `
                    -RedirectStandardError (Join-Path $root "logs\$($bot.Name).err.log")
                Write-GuardianLog "[guardian] $($bot.Name) restarted successfully"
            } catch {
                Write-GuardianLog "[guardian] FAILED to start $($bot.Name): $_"
            }
        }
    }
    Start-Sleep -Seconds 15
}
