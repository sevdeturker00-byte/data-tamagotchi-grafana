$ErrorActionPreference = "Stop"

$RootDir = Split-Path -Parent $PSScriptRoot
$RuntimeDir = Join-Path $RootDir ".grafana-runtime"
$GrafanaHome = Get-ChildItem -Path $RuntimeDir -Directory -Filter "grafana-*" | Select-Object -First 1

if (-not $GrafanaHome) {
    Write-Error "Grafana binary directory not found under $RuntimeDir. Please extract Grafana Windows ZIP into .grafana-runtime first."
    exit 1
}

$PluginsDir = Join-Path $RootDir "dist-plugins"
$DataDir = Join-Path $RuntimeDir "data"
$LogsDir = Join-Path $RuntimeDir "logs"
$ProvDir = Join-Path $RuntimeDir "provisioning"
$ProvDsDir = Join-Path $ProvDir "datasources"
$ProvDashDir = Join-Path $ProvDir "dashboards"

New-Item -ItemType Directory -Force -Path $DataDir, $LogsDir, $ProvDsDir, $ProvDashDir | Out-Null

# Sync provisioning files with Windows-native paths
Copy-Item -Force (Join-Path $RootDir "provisioning\datasources\tamagotchi-datasource.yml") (Join-Path $ProvDsDir "tamagotchi-datasource.yml")
Copy-Item -Force (Join-Path $RootDir "provisioning\dashboards\data-tamagotchi-showcase.json") (Join-Path $ProvDashDir "data-tamagotchi-showcase.json")

$DashboardsPathYaml = ($ProvDashDir -replace "\\", "/")
@"
apiVersion: 1

providers:
  - name: 'Data Tamagotchi Showcase'
    orgId: 1
    folder: 'MIS 233 - Data Tamagotchi'
    type: file
    disableDeletion: false
    updateIntervalSeconds: 10
    allowUiUpdates: true
    options:
      path: $DashboardsPathYaml
"@ | Set-Content -Encoding UTF8 (Join-Path $ProvDashDir "dashboard.yml")

$CustomIni = Join-Path $RuntimeDir "custom.ini"
$HomeDashPath = ((Join-Path $ProvDashDir "data-tamagotchi-showcase.json") -replace "\\", "/")
@"
app_mode = development

[paths]
data = $($DataDir -replace "\\", "/")
logs = $($LogsDir -replace "\\", "/")
plugins = $($PluginsDir -replace "\\", "/")
provisioning = $($ProvDir -replace "\\", "/")

[server]
http_addr = 127.0.0.1
http_port = 3000

[plugins]
allow_loading_unsigned_plugins = sevde-datatamagotchi-panel,sevde-datatamagotchi-vitals-panel,sevde-datatamagotchi-datasource

[auth.anonymous]
enabled = true
org_role = Admin

[users]
default_theme = dark

[dashboards]
default_home_dashboard_path = $HomeDashPath
"@ | Set-Content -Encoding UTF8 $CustomIni

$GrafanaExe = Join-Path $GrafanaHome.FullName "bin\grafana-server.exe"
Write-Host "[start-grafana] Starting Grafana from $GrafanaExe on http://localhost:3000 ..."
& $GrafanaExe --homepath "$($GrafanaHome.FullName)" --config "$CustomIni"
