# Data Tamagotchi — Affective Observability & Client-Side AI Suite for Grafana

> **MIS 233.01 Advanced Web Development — Final Project**
> **Boğaziçi University · Fall 2026**
> **Author:** Fatıma Sevde Türker (Student ID: `2024502066`) · *Individual Project*
> **Demo Video (YouTube):** https://youtu.be/r7MmZ-H_s0E
> **Public Repository:** https://github.com/sevdeturker00-byte/data-tamagotchi-grafana

---

## 1. Overview & Motivation

Modern observability dashboards overwhelm operators with dozens of identical dark line charts. **Data Tamagotchi** introduces **Affective Observability** to Grafana: a reactive, minimalist animated SVG companion whose emotional state continuously reflects incoming telemetry — powered by a **100% client-side Online Homeostasis AI Engine** running directly inside the browser with zero external API dependencies.

Instead of only reacting *after* static thresholds break, Data Tamagotchi learns each metric's normal operating regime online, detects subtle concept drift, forecasts impending threshold breaches before they happen, distinguishes sensor flatlines via information-theoretic Shannon entropy, explains *why* it feels that way via an Explainable AI (XAI) drawer, and lets the user teach it interactively through **Human-in-the-Loop (HITL) Active Learning**.

![Data Tamagotchi Showcase in Grafana](docs/grafana-showcase-screenshot.png)

---

## 2. Plugin Suite Architecture

This repository ships **three coordinated Grafana plugins**, a shared **client-side AI package**, a **live WebSocket + REST/CSV telemetry server**, and a **pre-provisioned Grafana Showcase Dashboard**:

| Component | Plugin / Package ID | Role |
|---|---|---|
| **Main Panel Plugin** | `sevde-datatamagotchi-panel` | Reactive SVG Data Tamagotchi (3 personas, 6 moods, 5 accent themes), interactive hover sparkline with AI Holt forecast cone, mini statistics bar, XAI thought bubble, AI Brain inspector drawer, Human-in-the-Loop teaching buttons, responsive layout, and mandatory developer attribution. |
| **Additional Companion Panel** | `sevde-datatamagotchi-vitals-panel` | Visualizes the historical **Affective Mood Ribbon Timeline** (hover-inspectable), continuous **AI Anomaly Intensity Area Chart**, mood distribution percentages, and live online diagnostics. |
| **Custom Data Source Plugin** | `sevde-datatamagotchi-datasource` | Frontend Grafana `DataSourceApi` supporting **WebSocket Live Streaming** (`RxJS Observable`), **REST API (JSON)** (including external Open-Meteo API support), **REST API (CSV)**, and a **Built-in Scenario Simulator**. Outputs both **Time Series** and **Table** DataFrames with full timeout/outage error handling. |
| **Client-Side AI Engine** | `@tamagotchi/ai-engine` | Zero-dependency TypeScript online ML library bundled directly into both panel plugins. |
| **Live Telemetry Server** | `server/ws-telemetry-server` | Lightweight Node.js server providing live `ws://localhost:8765/ws` streaming, `/api/metrics` (JSON), `/api/metrics.csv` (CSV), `/health`, and simulated HTTP 503 failure injection. |

```text
┌────────────────────────────────────────────────────────────────────────────┐
│                     Grafana 11.x (http://localhost:3000)                   │
│                                                                            │
│  ┌────────────────────────────────────┐  ┌──────────────────────────────┐  │
│  │  sevde-datatamagotchi-panel        │  │ sevde-datatamagotchi-vitals  │  │
│  │  • 3 Animated SVG Personas         │  │ • Mood Ribbon Timeline       │  │
│  │  • Hover Sparkline + Forecast Cone │  │ • AI Anomaly Score Chart     │  │
│  │  • XAI Brain Drawer + HITL Teach   │  │ • Mood Distribution Breakdown│  │
│  └─────────────────┬──────────────────┘  └──────────────┬───────────────┘  │
│                    └───────────────┬────────────────────┘                  │
│                                    ▼                                       │
│                   ┌──────────────────────────────────┐                     │
│                   │  @tamagotchi/ai-engine (Browser) │                     │
│                   │  Welford · CUSUM · Holt · Entropy│                     │
│                   └────────────────┬─────────────────┘                     │
│                                    ▲                                       │
│                   ┌────────────────┴─────────────────┐                     │
│                   │ sevde-datatamagotchi-datasource  │                     │
│                   │ WebSocket · REST JSON/CSV · Sim  │                     │
│                   └────────────────┬─────────────────┘                     │
└────────────────────────────────────┼───────────────────────────────────────┘
                                     │ ws://localhost:8765/ws & /api/metrics(.csv)
                                     ▼
                    ┌──────────────────────────────────┐
                    │  Node.js Telemetry Server (:8765)│
                    └──────────────────────────────────┘
```

---

## 3. Client-Side AI Methodology & Research Value (VBB Section)

All AI computations run **100% client-side in TypeScript** inside the browser (`packages/ai-engine/src/`), guaranteeing sub-millisecond latency, zero cloud cost, and complete data privacy. Rather than calling an external LLM wrapper, the engine implements a coherent **Online Affective Homeostasis** pipeline grounded in sequential statistics and information theory:

### 3.1 Numerically Stable Online Baseline (`onlineStats.ts`)
Uses **Welford's incremental algorithm** (`O(1)` time & memory per tick) coupled with an **Exponentially Weighted Moving Average (EWMA)** to continuously learn the metric's mean $\mu_t$ and standard deviation $\sigma_t$:

$$z_t = \frac{x_t - \mu_{t-1}}{\max(\sigma_{t-1}, 0.02|\mu_{t-1}|, 0.5)}$$

Scoring $x_t$ against the *prior* baseline $(\mu_{t-1}, \sigma_{t-1})$ prevents sudden spikes from masking themselves inside the updated variance.

### 3.2 Two-Sided CUSUM Concept-Drift Detection (`driftDetector.ts`)
Static thresholds miss gradual regime shifts until an outage occurs. We implement a **Page-Hinkley / two-sided CUSUM** sequential change-point detector:

$$S_t^+ = \max(0, S_{t-1}^+ + z_t - k), \qquad S_t^- = \max(0, S_{t-1}^- - z_t - k)$$

When $\max(S_t^+, S_t^-) \ge h / \gamma$ (where $\gamma$ is the effective sensitivity), the Tamagotchi flags **Upward/Downward Concept Drift** even while values remain below hard thresholds.

### 3.3 Proactive Forecasting via Holt's Double Exponential Smoothing (`forecaster.ts`)
Tracks local level $L_t$ and linear trend $T_t$:

$$L_t = \alpha x_t + (1 - \alpha)(L_{t-1} + T_{t-1}), \qquad T_t = \beta (L_t - L_{t-1}) + (1 - \beta) T_{t-1}$$

Produces $h$-step predictions $\hat{x}_{t+h} = L_t + h T_t$ with expanding prediction intervals $\pm 1.64 \hat{\sigma}_\epsilon \sqrt{h}$ (rendered as the shaded forecast cone on the sparkline) and analytically computes **Time-to-Stress** and **Time-to-Crisis** horizons so the Tamagotchi enters a proactive **Alert/Curious** state *before* an incident happens.

### 3.4 Information-Theoretic Flatline Detection (`entropyDetector.ts`)
To detect frozen or disconnected sensors (*Sleeping* mood) without false-triggering on healthy low-noise signals, we quantize the trailing window into 8 adaptive bins and compute **Shannon Entropy**:

$$H = -\sum_{i=1}^{8} p_i \log_2(p_i)$$

Low normalized entropy combined with a trailing flatline streak triggers the `sleeping` state (`Zzz...`).

### 3.5 Calibrated Affective Classification, XAI & Human-in-the-Loop Active Learning (`homeostasisEngine.ts`)
Evidence from static thresholds, Z-score anomalies, CUSUM drift, Holt forecast horizon, and Shannon entropy feeds a **softmax affective classifier** over 6 states (`calm`, `curious`, `stressed`, `crisis`, `anomaly`, `sleeping`). Every decision emits ranked **XAI Factor Attributions** visible in the **AI Brain** drawer and summarized in the natural-language thought bubble.

Finally, clicking **`✓ Teach Normal`** or **`⚡ Flag Anomaly`** executes an **Online Active Learning** update that adapts sensitivity $\gamma$ and baseline offset in real time and persists the learned profile per panel in `localStorage`.

---

## 4. Bonus Point Claims (Self-Assessment Guide)

Per the assignment instructions (*"If you think you deserve a bonus, please indicate it in the documentation"*), here is a summary of every implemented requirement and bonus category:

| Category | Status | Evidence / Implementation Location |
|---|---|---|
| **Required (90%): Loads in Grafana + Student Name Visible** | Implemented | `Developed by Fatıma Sevde Türker (2024502066) · MIS 233 Fall 2026` displayed prominently on both panels and in Data Source Config/Query editors. |
| **Panel Ops (1–15 pts)** | Implemented | 3 animated SVG personas (`cyber-pet`, `pixel-blob`, `circuit-cat`), 6 reactive moods, 5 theme palettes, configurable stress/crisis/stagnation/AI options, interactive hover sparkline with forecast cone, clickable pet/AI Brain drawer, responsive layout (`plugins/sevde-datatamagotchi-panel`). |
| **Additional Panel (+1 pt)** | Implemented | `sevde-datatamagotchi-vitals-panel`: Mood Ribbon Timeline, AI Anomaly Score area chart, and mood distribution breakdown. |
| **Datasource Add (+5 pts) & Ops (+5 pts)** | Implemented | `sevde-datatamagotchi-datasource`: Custom frontend `DataSourceApi` with ConfigEditor, QueryEditor (7+ query params), REST JSON (native + Open-Meteo), REST CSV parser, Built-in Simulator, Time-Series & Table DataFrame conversion, and HTTP/timeout/simulated error handling. |
| **Datasource Usage (+1 pt)** | Implemented | Pre-provisioned Grafana showcase dashboard integrates both custom panels AND Grafana's built-in `timeseries` and `table` panels against our Data Source. |
| **WebSocket Live Data (+5 pts)** | Implemented | Live `ws://localhost:8765/ws` streaming server (`server/ws-telemetry-server/server.js`) consumed via RxJS `Observable<DataQueryResponse>` in `datasource.ts` (`LoadingState.Streaming`). |
| **Client-Side AI (1–10 pts) & VBB** | Implemented | Original **Online Affective Homeostasis Engine** (`packages/ai-engine`): Welford online stats, CUSUM concept drift, Holt double-exponential forecasting, Shannon entropy flatline detection, calibrated softmax XAI attributions, and Human-in-the-Loop Active Learning. |
| **Tests (+1 pt)** | Implemented | Jest unit & component test suites covering the AI engine (`homeostasisEngine.test.ts`), Data Source CSV/JSON/DataFrame logic (`datasource.test.ts`), and React panel rendering/interactivity (`TamagotchiPanel.test.tsx`). |
| **Good Code (1–3 pts)** | Implemented | Strict TypeScript monorepo, modular architecture, zero duplicated Webpack configs, clean separation between domain AI math, data ingestion, and UI components. |
| **Documentation & Dashboard JSON (+1 pt + 10%)** | Implemented | Full README with mathematical documentation, Docker & Windows setup instructions, provisioned Showcase Dashboard JSON (`provisioning/dashboards/data-tamagotchi-showcase.json`), and demo script. |
| **GitHub Public Repository (+1 pt)** | Implemented | Published at https://github.com/sevdeturker00-byte/data-tamagotchi-grafana |
| **YouTube Demo Video (+1 pt)** | Implemented | Published at https://youtu.be/r7MmZ-H_s0E |

---

## 5. Installation & How to Run

### Prerequisites
- **Node.js** (v18+ or LTS) & **npm**
- **Docker Desktop** *(for Method A)* **OR** **Grafana Windows standalone binary** *(for Method B)*

### Step 1: Install Dependencies & Build All 3 Plugins
```bash
npm install
npm run build
```
This compiles `@tamagotchi/ai-engine`, bundles all 3 plugins into their respective `plugins/<id>/dist/` folders, and mirrors them to `dist-plugins/`.

### Step 2A: Run with Docker Compose (Recommended for Grading / Cross-Platform)
```bash
docker compose up --build
```
Wait ~10 seconds, then open **http://localhost:3000**. Anonymous Admin login is enabled and the **Data Tamagotchi Showcase** dashboard loads automatically as the home page!

### Step 2B: Run Natively on Windows (No Docker Required)
1. Start the live WebSocket + REST/CSV telemetry server in Terminal 1:
   ```powershell
   npm run start:ws
   ```
2. Start Grafana in Terminal 2:
   ```powershell
   .\scripts\start-grafana.ps1
   ```
3. Open **http://localhost:3000** in your browser.

---

## 6. Running Automated Tests

```bash
npm test
```
Runs all Jest test suites across:
- `packages/ai-engine/src/__tests__/homeostasisEngine.test.ts` (9 tests: calm homeostasis, crisis, stress, Shannon entropy flatline, Welford Z-score anomaly, CUSUM concept drift, Holt proactive forecasting, HITL active learning, empty safety)
- `plugins/sevde-datatamagotchi-datasource/src/__tests__/datasource.test.ts` (5 tests: CSV parsing, missing-column error handling, JSON & Open-Meteo parsing, Time-Series/Table DataFrame conversion, simulator)
- `plugins/sevde-datatamagotchi-panel/src/__tests__/TamagotchiPanel.test.tsx` (3 tests: student name rendering, mood transition to Crisis, interactive AI Brain drawer)

---

## 7. Demo Video Script (1–2 Minutes)

1. **0:00–0:20 — Introduction & Showcase Dashboard:** Open `http://localhost:3000`, highlight the live WebSocket **Bosphorus Bot** cycling smoothly through moods alongside the **Vitals Timeline** companion panel and student name (`Fatıma Sevde Türker · 2024502066`).
2. **0:20–0:45 — Panel Customization & Interactivity:** Edit Panel 1 to switch **Character Mode** (`Cyber Pet` → `Pixel Blob` → `Circuit Cat`), change **Theme Accent** & **Stress/Crisis thresholds**, and hover over the interactive sparkline to show the live tooltip and AI Holt forecast cone.
3. **0:45–1:15 — Client-Side AI Brain & Human-in-the-Loop Learning:** Click the character (or **AI Brain**) to open the Explainable AI drawer showing Softmax mood probabilities, Welford Z-score, CUSUM drift, Holt forecast horizon, and Shannon entropy. Click **`✓ Teach Normal`** / **`⚡ Flag Anomaly`** to demonstrate live sensitivity adaptation.
4. **1:15–1:45 — Custom Data Source & Error Handling:** Open the Query Editor on a panel to show **WebSocket Live**, **REST JSON**, **REST CSV**, **Table Format**, and toggle **Simulate Error** to prove graceful error handling.

---

*Developed by Fatıma Sevde Türker (2024502066) · MIS 233.01 Advanced Web Development · Boğaziçi University, Fall 2026*
