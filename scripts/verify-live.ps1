$ErrorActionPreference = "Stop"
$RootDir = Split-Path -Parent $PSScriptRoot
$NodeExe = "C:\Program Files\nodejs\node.exe"
$WsProc = $null
$GrafanaProc = $null

try {
    $WsProc = Start-Process -FilePath $NodeExe -ArgumentList (Join-Path $RootDir "server\ws-telemetry-server\server.js") -PassThru -NoNewWindow
    Start-Sleep -Seconds 2

    $wsHealth = Invoke-RestMethod -Uri "http://127.0.0.1:8765/health" -TimeoutSec 5
    Write-Host "[VERIFY] WS Server health: $($wsHealth.status) | $($wsHealth.author)"
    $csvSample = (Invoke-WebRequest -Uri "http://127.0.0.1:8765/api/metrics.csv?scenario=normal&points=5" -UseBasicParsing -TimeoutSec 5).Content
    Write-Host "[VERIFY] REST CSV first line: $(($csvSample -split "`n")[0])"

    $GrafanaProc = Start-Process -FilePath "powershell.exe" -ArgumentList @("-NoProfile", "-ExecutionPolicy", "Bypass", "-File", (Join-Path $RootDir "scripts\start-grafana.ps1")) -PassThru -NoNewWindow

    $ready = $false
    for ($i = 0; $i -lt 30; $i++) {
        Start-Sleep -Seconds 1
        try {
            $gHealth = Invoke-RestMethod -Uri "http://127.0.0.1:3000/api/health" -TimeoutSec 2
            if ($gHealth.database -eq "ok") {
                $ready = $true
                break
            }
        } catch {}
    }

    if (-not $ready) {
        throw "Grafana did not become healthy within 30 seconds."
    }

    Write-Host "[VERIFY] Grafana health: database=$($gHealth.database), version=$($gHealth.version)"

    $plugins = Invoke-RestMethod -Uri "http://127.0.0.1:3000/api/plugins" -TimeoutSec 5
    $ours = $plugins | Where-Object { $_.id -like "sevde-datatamagotchi-*" }
    Write-Host "[VERIFY] Loaded custom plugins count: $($ours.Count)"
    foreach ($p in $ours) {
        Write-Host "  - $($p.id) | type=$($p.type) | name=$($p.name) | enabled=$($p.enabled)"
    }

    $dash = Invoke-RestMethod -Uri "http://127.0.0.1:3000/api/dashboards/uid/data-tamagotchi-showcase" -TimeoutSec 5
    Write-Host "[VERIFY] Provisioned Dashboard loaded: $($dash.dashboard.title) (panels=$($dash.dashboard.panels.Count))"

    $ds = Invoke-RestMethod -Uri "http://127.0.0.1:3000/api/datasources/uid/tamagotchi-ds-uid" -TimeoutSec 5
    Write-Host "[VERIFY] Provisioned Data Source loaded: $($ds.name) | type=$($ds.type)"

    # Verify each plugin's compiled module.js is served by Grafana HTTP server
    foreach ($p in $ours) {
        $modResp = Invoke-WebRequest -Uri "http://127.0.0.1:3000/public/plugins/$($p.id)/module.js" -UseBasicParsing -TimeoutSec 5
        Write-Host "[VERIFY] Served /public/plugins/$($p.id)/module.js -> HTTP $($modResp.StatusCode) ($($modResp.RawContentLength) bytes)"
    }
} finally {
    if ($GrafanaProc -and -not $GrafanaProc.HasExited) {
        Stop-Process -Id $GrafanaProc.Id -Force -ErrorAction SilentlyContinue
    }
    Get-Process -Name "grafana-server" -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue
    if ($WsProc -and -not $WsProc.HasExited) {
        Stop-Process -Id $WsProc.Id -Force -ErrorAction SilentlyContinue
    }
}
