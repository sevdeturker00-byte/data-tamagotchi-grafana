const http = require('http');
const { URL } = require('url');
const { WebSocketServer } = require('ws');

const PORT = Number(process.env.PORT || 8765);
const HOST = process.env.HOST || '0.0.0.0';

let globalScenarioOverride = null;

function generateTelemetryValue(scenario, tick, seedOffset = 0) {
  const t = tick + seedOffset;
  const jitter = (Math.sin(t * 2.17) + Math.cos(t * 0.93)) * 1.8;

  switch (scenario) {
    case 'crisis':
      return Number(Math.min(100, Math.max(88, 94 + Math.sin(t * 0.7) * 4 + jitter * 0.6)).toFixed(2));

    case 'stressed':
      return Number(Math.min(89, Math.max(71, 78 + Math.sin(t * 0.5) * 5 + jitter)).toFixed(2));

    case 'drift': {
      // Smooth upward concept drift cycle from 32 -> 94 over 36 ticks
      const phase = t % 36;
      const base = 32 + phase * 1.75;
      return Number(Math.min(99, Math.max(10, base + jitter * 0.7)).toFixed(2));
    }

    case 'spike': {
      // Calm baseline ~36 with sharp unexpected anomaly spikes every 12 ticks
      const mod = t % 12;
      if (mod === 9 || mod === 10) {
        return Number((84 + (mod === 10 ? 9 : 0) + jitter * 0.5).toFixed(2));
      }
      return Number(Math.max(15, 36 + Math.sin(t * 0.4) * 3 + jitter * 0.5).toFixed(2));
    }

    case 'flatline':
      // Frozen sensor reading to trigger Shannon Entropy Sleep detector
      return 42.0;

    case 'showcase': {
      // 48-tick choreographed story: Calm -> Rising Drift -> Crisis -> Recovery -> Flatline Sleep
      const cycle = t % 48;
      if (cycle < 12) {
        return Number((38 + Math.sin(cycle * 0.6) * 4 + jitter * 0.5).toFixed(2));
      }
      if (cycle < 22) {
        return Number((40 + (cycle - 12) * 3.8 + jitter * 0.6).toFixed(2));
      }
      if (cycle < 28) {
        return Number((92 + Math.sin(cycle) * 4).toFixed(2));
      }
      if (cycle < 34) {
        return Number((78 - (cycle - 28) * 6 + jitter * 0.5).toFixed(2));
      }
      return 44.0;
    }

    case 'normal':
    default:
      return Number(Math.max(5, Math.min(68, 42 + Math.sin(t * 0.35) * 8 + jitter)).toFixed(2));
  }
}

function buildSeries(scenario, metric, count = 40, intervalMs = 1000) {
  const now = Date.now();
  const points = [];
  for (let i = 0; i < count; i++) {
    const ts = now - (count - 1 - i) * intervalMs;
    const value = generateTelemetryValue(scenario, i);
    points.push({
      timestamp: ts,
      value,
      metric,
      scenario,
      status: value >= 90 ? 'crisis' : value >= 70 ? 'stressed' : 'healthy',
    });
  }
  return points;
}

const server = http.createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  const parsed = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);

  if (parsed.pathname === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(
      JSON.stringify({
        status: 'ok',
        service: 'Data Tamagotchi Telemetry Server',
        author: 'Fatıma Sevde Türker (2024502066)',
        globalScenarioOverride,
        timestamp: Date.now(),
      })
    );
    return;
  }

  if (parsed.pathname === '/api/scenario' && req.method === 'POST') {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk.toString();
    });
    req.on('end', () => {
      try {
        const data = JSON.parse(body || '{}');
        globalScenarioOverride = data.scenario || null;
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ ok: true, globalScenarioOverride }));
      } catch {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Invalid JSON body' }));
      }
    });
    return;
  }

  if (parsed.pathname === '/api/metrics' || parsed.pathname === '/api/metrics.csv') {
    if (parsed.searchParams.get('fail') === 'true') {
      res.writeHead(503, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Simulated upstream telemetry outage (HTTP 503)' }));
      return;
    }

    const scenario = globalScenarioOverride || parsed.searchParams.get('scenario') || 'normal';
    const metric = parsed.searchParams.get('metric') || 'cpu_load_pct';
    const pointsCount = Math.min(200, Math.max(5, Number(parsed.searchParams.get('points') || 40)));
    const points = buildSeries(scenario, metric, pointsCount, 2000);

    if (parsed.pathname === '/api/metrics.csv') {
      const header = 'timestamp,value,metric,scenario,status';
      const rows = points.map((p) => `${p.timestamp},${p.value},${p.metric},${p.scenario},${p.status}`);
      res.writeHead(200, { 'Content-Type': 'text/csv; charset=utf-8' });
      res.end([header, ...rows].join('\n'));
      return;
    }

    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(
      JSON.stringify({
        metric,
        scenario,
        unit: '%',
        author: 'Fatıma Sevde Türker (2024502066)',
        points,
      })
    );
    return;
  }

  res.writeHead(404, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ error: 'Not found', endpoints: ['/health', '/api/metrics', '/api/metrics.csv', '/ws'] }));
});

const wss = new WebSocketServer({ server, path: '/ws' });

wss.on('connection', (ws, req) => {
  const parsed = new URL(req.url || '/ws', `http://${req.headers.host || 'localhost'}`);
  let clientScenario = parsed.searchParams.get('scenario') || 'showcase';
  const metric = parsed.searchParams.get('metric') || 'cpu_load_pct';
  const intervalMs = Math.min(10000, Math.max(300, Number(parsed.searchParams.get('intervalMs') || 1000)));
  let tick = 0;

  // Send warm-up burst of 18 recent historical points so charts & AI immediately have context
  const initialPoints = buildSeries(globalScenarioOverride || clientScenario, metric, 18, intervalMs);
  tick = initialPoints.length;
  ws.send(
    JSON.stringify({
      type: 'snapshot',
      metric,
      scenario: globalScenarioOverride || clientScenario,
      points: initialPoints,
    })
  );

  const timer = setInterval(() => {
    if (ws.readyState !== ws.OPEN) {
      return;
    }
    const activeScenario = globalScenarioOverride || clientScenario;
    const value = generateTelemetryValue(activeScenario, tick++);
    ws.send(
      JSON.stringify({
        type: 'tick',
        timestamp: Date.now(),
        value,
        metric,
        scenario: activeScenario,
        status: value >= 90 ? 'crisis' : value >= 70 ? 'stressed' : 'healthy',
      })
    );
  }, intervalMs);

  ws.on('message', (raw) => {
    try {
      const msg = JSON.parse(raw.toString());
      if (msg.type === 'setScenario' && typeof msg.scenario === 'string') {
        clientScenario = msg.scenario;
      }
    } catch {
      // Ignore non-JSON control messages
    }
  });

  ws.on('close', () => {
    clearInterval(timer);
  });
});

server.listen(PORT, HOST, () => {
  console.log(`[ws-telemetry] Listening on http://localhost:${PORT} (WS: ws://localhost:${PORT}/ws)`);
});
