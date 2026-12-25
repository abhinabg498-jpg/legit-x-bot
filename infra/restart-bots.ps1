# language: PowerShell - one-shot: kill all bot node processes; the guardian restarts them fresh (loads new code)
$pat = 'aim-talks|aim-music|aim-stay|secure-aim-x'
Get-CimInstance Win32_Process -Filter "Name='node.exe'" -ErrorAction SilentlyContinue |
    Where-Object { $_.CommandLine -and ($_.CommandLine -match $pat) } |
    ForEach-Object {
        try { Stop-Process -Id $_.ProcessId -Force -ErrorAction Stop; "killed $($_.ProcessId)" }
        catch { "failed $($_.ProcessId): $_" }
    }
