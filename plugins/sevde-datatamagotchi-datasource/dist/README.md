# Data Tamagotchi Telemetry Data Source (`sevde-datatamagotchi-datasource`)

**Developed by Fatıma Sevde Türker (`2024502066`) · Boğaziçi University · MIS 233.01 Fall 2026**

Custom Grafana Data Source plugin supporting:
- **WebSocket Live Streaming** (`ws://localhost:8765/ws` via RxJS `Observable`)
- **REST API (JSON)** (local telemetry server & Open-Meteo hourly format)
- **REST API (CSV)** (automatic CSV parsing into Grafana DataFrames)
- **Built-in Scenario Simulator** (zero-dependency local demo scenarios)
- **Time-Series & Table Output Formats** + timeout/HTTP/simulated error handling.
