# language: PowerShell — one-time install: registers the guardian as a boot-time Scheduled Task
# Run as Administrator ONCE. After this, all 4 bots auto-start on boot and auto-restart on crash.

$action  = New-ScheduledTaskAction -Execute 'powershell.exe' `
    -Argument '-NoProfile -ExecutionPolicy Bypass -File "E:\LEGIT X\infra\guardian.ps1"' `
    -WorkingDirectory 'E:\LEGIT X'
$trigger = New-ScheduledTaskTrigger -AtStartup
$trigger.Delay = 'PT30S'   # wait 30s after boot for network
$settings = New-ScheduledTaskSettingsSet -RestartCount 999 -RestartInterval (New-TimeSpan -Minutes 1) `
    -StartWhenAvailable -DontStopOnIdleEnd -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries
$principal = New-ScheduledTaskPrincipal -UserId $env:USERNAME -LogonType S4U -RunLevel Highest

Register-ScheduledTask -TaskName 'LEGIT-X-Bot-Guardian' -Action $action -Trigger $trigger `
    -Settings $settings -Principal $principal -Force
Write-Host 'Registered: LEGIT-X-Bot-Guardian (at-boot, crash-restart 999x)'
