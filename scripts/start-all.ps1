$ErrorActionPreference = "Stop"
$RootDir = Split-Path -Parent $PSScriptRoot

$NodeExe = "C:\Program Files\nodejs\node.exe"
if (-not (Test-Path $NodeExe)) {
    $NodeExe = "node"
}

Write-Host "[Data Tamagotchi] Starting WebSocket + REST/CSV Telemetry Server on http://localhost:8765 ..."
$WsProc = Start-Process -FilePath $NodeExe -ArgumentList (Join-Path $RootDir "server\ws-telemetry-server\server.js") -PassThru -NoNewWindow

try {
    Start-Sleep -Seconds 1
    Write-Host "[Data Tamagotchi] Starting Grafana on http://localhost:3000 ..."
    & (Join-Path $PSScriptRoot "start-grafana.ps1")
} finally {
    if ($WsProc -and -not $WsProc.HasExited) {
        Write-Host "[Data Tamagotchi] Stopping WebSocket Telemetry Server..."
        Stop-Process -Id $WsProc.Id -Force -ErrorAction SilentlyContinue
    }
}
