import {
  DataFrame,
  DataQueryRequest,
  DataQueryResponse,
  DataSourceApi,
  DataSourceInstanceSettings,
  FieldType,
  LoadingState,
  MutableDataFrame,
} from '@grafana/data';
import { Observable, combineLatest } from 'rxjs';
import { map } from 'rxjs/operators';
import {
  DEFAULT_QUERY,
  OutputFormat,
  ScenarioType,
  TamagotchiDataSourceOptions,
  TamagotchiQuery,
  TelemetryRecord,
} from './types';

export function generateSimulatedValue(scenario: ScenarioType, tick: number): number {
  const jitter = (Math.sin(tick * 2.17) + Math.cos(tick * 0.93)) * 1.8;
  switch (scenario) {
    case 'crisis':
      return Number(Math.min(100, Math.max(88, 94 + Math.sin(tick * 0.7) * 4 + jitter * 0.5)).toFixed(2));
    case 'stressed':
      return Number(Math.min(89, Math.max(71, 78 + Math.sin(tick * 0.5) * 5 + jitter)).toFixed(2));
    case 'drift': {
      const phase = tick % 36;
      return Number(Math.min(99, Math.max(10, 32 + phase * 1.75 + jitter * 0.6)).toFixed(2));
    }
    case 'spike': {
      const mod = tick % 12;
      if (mod === 10 || mod === 11) {
        return Number((83 + (mod === 11 ? 8 : 0) + jitter * 0.4).toFixed(2));
      }
      return Number(Math.max(15, 36 + Math.sin(tick * 0.4) * 3 + jitter * 0.5).toFixed(2));
    }
    case 'flatline':
      return 42.0;
    case 'showcase': {
      const cycle = tick % 48;
      if (cycle < 12) {
        return Number((38 + Math.sin(cycle * 0.6) * 4 + jitter * 0.5).toFixed(2));
      }
      if (cycle < 22) {
        return Number((40 + (cycle - 12) * 3.8 + jitter * 0.5).toFixed(2));
      }
      if (cycle < 28) {
        return Number((93 + Math.sin(cycle) * 3).toFixed(2));
      }
      if (cycle < 34) {
        return Number((78 - (cycle - 28) * 6 + jitter * 0.4).toFixed(2));
      }
      return 44.0;
    }
    case 'normal':
    default:
      return Number(Math.max(5, Math.min(68, 42 + Math.sin(tick * 0.35) * 8 + jitter)).toFixed(2));
  }
}

export function parseCsvTelemetry(
  csvText: string,
  fallbackMetric: string,
  fallbackScenario: ScenarioType
): TelemetryRecord[] {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  if (lines.length < 2) {
    throw new Error('CSV response did not contain header + data rows.');
  }

  const headers = lines[0].split(',').map((h) => h.trim().toLowerCase());
  const tsIdx = headers.indexOf('timestamp');
  const valIdx = headers.indexOf('value');
  const metricIdx = headers.indexOf('metric');
  const scenIdx = headers.indexOf('scenario');
  const statusIdx = headers.indexOf('status');

  if (valIdx === -1) {
    throw new Error('CSV response is missing required "value" column.');
  }

  const now = Date.now();
  const records: TelemetryRecord[] = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].split(',').map((c) => c.trim());
    const value = Number(cols[valIdx]);
    if (!Number.isFinite(value)) {
      continue;
    }
    const rawTs = tsIdx >= 0 ? Number(cols[tsIdx]) : now - (lines.length - 1 - i) * 1000;
    const timestamp = Number.isFinite(rawTs) ? rawTs : Date.parse(cols[tsIdx]) || now;
    records.push({
      timestamp,
      value,
      metric: metricIdx >= 0 && cols[metricIdx] ? cols[metricIdx] : fallbackMetric,
      scenario: scenIdx >= 0 && cols[scenIdx] ? cols[scenIdx] : fallbackScenario,
      status:
        statusIdx >= 0 && cols[statusIdx]
          ? cols[statusIdx]
          : value >= 90
            ? 'crisis'
            : value >= 70
              ? 'stressed'
              : 'healthy',
    });
  }
  return records;
}

export function parseJsonTelemetry(
  payload: unknown,
  fallbackMetric: string,
  fallbackScenario: ScenarioType
): TelemetryRecord[] {
  if (!payload || typeof payload !== 'object') {
    throw new Error('JSON response must be an object or array.');
  }

  const now = Date.now();
  const obj = payload as Record<string, unknown>;

  // Support standard Tamagotchi server payload: { points: [...] }
  if (Array.isArray(obj.points)) {
    return obj.points
      .map((item: any, idx: number) => ({
        timestamp: Number(item.timestamp ?? now - (obj.points as any[]).length * 1000 + idx * 1000),
        value: Number(item.value),
        metric: String(item.metric ?? obj.metric ?? fallbackMetric),
        scenario: String(item.scenario ?? obj.scenario ?? fallbackScenario),
        status: String(item.status ?? (Number(item.value) >= 90 ? 'crisis' : Number(item.value) >= 70 ? 'stressed' : 'healthy')),
      }))
      .filter((r) => Number.isFinite(r.value));
  }

  // Support Open-Meteo hourly format: { hourly: { time: [...], temperature_2m: [...] } }
  if (obj.hourly && typeof obj.hourly === 'object') {
    const hourly = obj.hourly as Record<string, unknown[]>;
    const times = Array.isArray(hourly.time) ? hourly.time : [];
    const valueKey = Object.keys(hourly).find((k) => k !== 'time' && Array.isArray(hourly[k]));
    if (valueKey) {
      const vals = hourly[valueKey] as unknown[];
      return vals
        .map((v, idx) => {
          const num = Number(v);
          const ts = times[idx] ? Date.parse(String(times[idx])) : now - (vals.length - idx) * 3600000;
          return {
            timestamp: Number.isFinite(ts) ? ts : now,
            value: num,
            metric: valueKey,
            scenario: 'rest-external',
            status: num >= 90 ? 'crisis' : num >= 70 ? 'stressed' : 'healthy',
          };
        })
        .filter((r) => Number.isFinite(r.value));
    }
  }

  // Support plain array of objects or numbers
  if (Array.isArray(payload)) {
    return payload
      .map((entry: any, idx: number) => {
        const value = typeof entry === 'number' ? entry : Number(entry?.value ?? entry?.y ?? entry?.price);
        const timestamp =
          typeof entry === 'object' && entry !== null && entry.timestamp
            ? Number(entry.timestamp)
            : now - (payload.length - 1 - idx) * 1000;
        return {
          timestamp,
          value,
          metric: String(entry?.metric ?? fallbackMetric),
          scenario: String(entry?.scenario ?? fallbackScenario),
          status: value >= 90 ? 'crisis' : value >= 70 ? 'stressed' : 'healthy',
        };
      })
      .filter((r) => Number.isFinite(r.value));
  }

  throw new Error('Unsupported JSON structure. Expected { points: [...] }, Open-Meteo hourly, or numeric array.');
}

export function recordsToDataFrame(
  records: TelemetryRecord[],
  refId: string,
  metricName: string,
  format: OutputFormat
): DataFrame {
  if (format === 'table') {
    return new MutableDataFrame({
      refId,
      name: metricName,
      fields: [
        { name: 'Time', type: FieldType.time, values: records.map((r) => r.timestamp) },
        { name: 'Metric', type: FieldType.string, values: records.map((r) => r.metric) },
        { name: 'Value', type: FieldType.number, values: records.map((r) => r.value) },
        { name: 'Scenario', type: FieldType.string, values: records.map((r) => r.scenario) },
        { name: 'Status', type: FieldType.string, values: records.map((r) => r.status) },
      ],
    });
  }

  return new MutableDataFrame({
    refId,
    name: metricName,
    fields: [
      { name: 'Time', type: FieldType.time, values: records.map((r) => r.timestamp) },
      {
        name: metricName,
        type: FieldType.number,
        values: records.map((r) => r.value),
        config: { displayNameFromDS: metricName },
      },
    ],
  });
}

export class TamagotchiDataSource extends DataSourceApi<TamagotchiQuery, TamagotchiDataSourceOptions> {
  private readonly wsUrl: string;
  private readonly restUrl: string;
  private readonly timeoutMs: number;

  constructor(instanceSettings: DataSourceInstanceSettings<TamagotchiDataSourceOptions>) {
    super(instanceSettings);
    this.wsUrl = instanceSettings.jsonData?.wsUrl || 'ws://localhost:8765/ws';
    this.restUrl = instanceSettings.jsonData?.restUrl || 'http://localhost:8765/api/metrics';
    this.timeoutMs = instanceSettings.jsonData?.timeoutMs || 5000;
  }

  public query(options: DataQueryRequest<TamagotchiQuery>): Observable<DataQueryResponse> {
    const activeTargets = options.targets.filter((t) => !t.hide);
    if (activeTargets.length === 0) {
      return new Observable((subscriber) => {
        subscriber.next({ data: [], state: LoadingState.Done });
        subscriber.complete();
      });
    }

    const streams = activeTargets.map((rawTarget) => {
      const target: TamagotchiQuery = { ...DEFAULT_QUERY, ...rawTarget } as TamagotchiQuery;
      switch (target.mode) {
        case 'websocket':
          return this.queryWebSocket(target);
        case 'rest-json':
          return this.queryRest(target, false);
        case 'rest-csv':
          return this.queryRest(target, true);
        case 'simulator':
        default:
          return this.querySimulator(target, options);
      }
    });

    return combineLatest(streams).pipe(
      map((responses) => {
        const frames: DataFrame[] = [];
        let state = LoadingState.Done;
        let error: DataQueryResponse['error'];

        for (const res of responses) {
          if (res.data) {
            frames.push(...res.data);
          }
          if (res.error) {
            error = res.error;
            state = LoadingState.Error;
          } else if (res.state === LoadingState.Streaming && state !== LoadingState.Error) {
            state = LoadingState.Streaming;
          }
        }

        return error ? { data: frames, state, error } : { data: frames, state };
      })
    );
  }

  private queryWebSocket(target: TamagotchiQuery): Observable<DataQueryResponse> {
    return new Observable<DataQueryResponse>((subscriber) => {
      if (target.simulateError) {
        subscriber.next({
          data: [],
          state: LoadingState.Error,
          error: {
            message: `[Data Tamagotchi DS] Simulated WebSocket failure for refId ${target.refId}. Disable "Simulate Error" to resume live stream.`,
          },
        });
        return;
      }

      const base = target.customUrl?.trim() || this.wsUrl;
      const sep = base.includes('?') ? '&' : '?';
      const fullUrl = `${base}${sep}scenario=${encodeURIComponent(target.scenario)}&metric=${encodeURIComponent(
        target.metric
      )}&intervalMs=${encodeURIComponent(String(target.intervalMs || 1000))}`;

      const maxPoints = Math.max(10, Math.min(200, target.pointCount || 40));
      let buffer: TelemetryRecord[] = [];
      let ws: WebSocket | null = null;
      let closedByCleanup = false;

      try {
        ws = new WebSocket(fullUrl);
      } catch (err) {
        subscriber.next({
          data: [],
          state: LoadingState.Error,
          error: {
            message: `[Data Tamagotchi DS] Invalid WebSocket URL "${fullUrl}": ${String(err)}`,
          },
        });
        return;
      }

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(String(event.data));
          if (msg.type === 'snapshot' && Array.isArray(msg.points)) {
            buffer = msg.points.slice(-maxPoints);
          } else if (msg.type === 'tick' && Number.isFinite(Number(msg.value))) {
            buffer.push({
              timestamp: Number(msg.timestamp || Date.now()),
              value: Number(msg.value),
              metric: String(msg.metric || target.metric),
              scenario: String(msg.scenario || target.scenario),
              status: String(msg.status || 'healthy'),
            });
            if (buffer.length > maxPoints) {
              buffer = buffer.slice(-maxPoints);
            }
          }

          const frame = recordsToDataFrame(buffer, target.refId, target.metric, target.outputFormat);
          subscriber.next({
            data: [frame],
            state: LoadingState.Streaming,
          });
        } catch (parseErr) {
          subscriber.next({
            data: [],
            state: LoadingState.Error,
            error: { message: `[Data Tamagotchi DS] Malformed WebSocket frame: ${String(parseErr)}` },
          });
        }
      };

      ws.onerror = () => {
        if (!closedByCleanup) {
          subscriber.next({
            data: buffer.length > 0 ? [recordsToDataFrame(buffer, target.refId, target.metric, target.outputFormat)] : [],
            state: LoadingState.Error,
            error: {
              message: `[Data Tamagotchi DS] WebSocket unreachable at ${fullUrl}. Start telemetry server ("npm run start:ws") or switch query mode to Simulator.`,
            },
          });
        }
      };

      ws.onclose = () => {
        if (!closedByCleanup && buffer.length === 0) {
          subscriber.next({
            data: [],
            state: LoadingState.Error,
            error: {
              message: `[Data Tamagotchi DS] WebSocket closed before delivering telemetry (${fullUrl}).`,
            },
          });
        }
      };

      return () => {
        closedByCleanup = true;
        if (ws && (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING)) {
          ws.close();
        }
      };
    });
  }

  private queryRest(target: TamagotchiQuery, isCsv: boolean): Observable<DataQueryResponse> {
    return new Observable<DataQueryResponse>((subscriber) => {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), this.timeoutMs);

      const base = target.customUrl?.trim() || (isCsv ? `${this.restUrl}.csv` : this.restUrl);
      const sep = base.includes('?') ? '&' : '?';
      const queryParams = `scenario=${encodeURIComponent(target.scenario)}&metric=${encodeURIComponent(
        target.metric
      )}&points=${encodeURIComponent(String(target.pointCount || 40))}${target.simulateError ? '&fail=true' : ''}`;
      const url = target.customUrl?.trim() && !target.simulateError ? base : `${base}${sep}${queryParams}`;

      fetch(url, { signal: controller.signal })
        .then(async (res) => {
          if (!res.ok) {
            const text = await res.text().catch(() => '');
            throw new Error(`HTTP ${res.status} ${res.statusText}${text ? ` — ${text}` : ''}`);
          }
          const records = isCsv
            ? parseCsvTelemetry(await res.text(), target.metric, target.scenario)
            : parseJsonTelemetry(await res.json(), target.metric, target.scenario);

          const frame = recordsToDataFrame(records, target.refId, target.metric, target.outputFormat);
          subscriber.next({ data: [frame], state: LoadingState.Done });
          subscriber.complete();
        })
        .catch((err: any) => {
          const msg =
            err?.name === 'AbortError'
              ? `[Data Tamagotchi DS] REST request timed out after ${this.timeoutMs}ms (${url}).`
              : `[Data Tamagotchi DS] REST API error (${url}): ${err?.message || String(err)}`;
          subscriber.next({
            data: [],
            state: LoadingState.Error,
            error: { message: msg },
          });
          subscriber.complete();
        })
        .finally(() => {
          clearTimeout(timeoutId);
        });

      return () => {
        clearTimeout(timeoutId);
        controller.abort();
      };
    });
  }

  private querySimulator(
    target: TamagotchiQuery,
    options: DataQueryRequest<TamagotchiQuery>
  ): Observable<DataQueryResponse> {
    return new Observable<DataQueryResponse>((subscriber) => {
      if (target.simulateError) {
        subscriber.next({
          data: [],
          state: LoadingState.Error,
          error: {
            message: '[Data Tamagotchi DS] Simulated data source error triggered by query option.',
          },
        });
        subscriber.complete();
        return;
      }

      const count = Math.max(10, Math.min(200, target.pointCount || 40));
      const to = options.range?.to?.valueOf() ?? Date.now();
      const from = options.range?.from?.valueOf() ?? to - count * 2000;
      const step = Math.max(500, Math.floor((to - from) / Math.max(count - 1, 1)));

      const records: TelemetryRecord[] = [];
      for (let i = 0; i < count; i++) {
        const value = generateSimulatedValue(target.scenario, i);
        records.push({
          timestamp: from + i * step,
          value,
          metric: target.metric,
          scenario: target.scenario,
          status: value >= 90 ? 'crisis' : value >= 70 ? 'stressed' : 'healthy',
        });
      }

      const frame = recordsToDataFrame(records, target.refId, target.metric, target.outputFormat);
      subscriber.next({ data: [frame], state: LoadingState.Done });
      subscriber.complete();
    });
  }

  public async testDatasource(): Promise<{ status: string; message: string }> {
    const healthUrl = this.restUrl.replace(/\/api\/metrics(\.csv)?$/, '/health');
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), this.timeoutMs);
      const res = await fetch(healthUrl, { signal: controller.signal });
      clearTimeout(timeoutId);

      if (!res.ok) {
        return {
          status: 'warning',
          message: `Telemetry server responded with HTTP ${res.status}. Built-in Simulator mode still works offline.`,
        };
      }
      const data = await res.json();
      return {
        status: 'success',
        message: `Connected to ${data.service || 'Telemetry Server'} (${data.author || 'Fatıma Sevde Türker'}). WebSocket & REST ready!`,
      };
    } catch {
      return {
        status: 'warning',
        message: `Could not reach live server at ${healthUrl}. Start "npm run start:ws" for WebSocket/REST, or use built-in Simulator mode.`,
      };
    }
  }
}
