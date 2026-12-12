import { DataSourceJsonData } from '@grafana/data';
import { DataQuery } from '@grafana/schema';

export type QueryMode = 'websocket' | 'rest-json' | 'rest-csv' | 'simulator';

export type ScenarioType =
  | 'showcase'
  | 'normal'
  | 'drift'
  | 'spike'
  | 'stressed'
  | 'crisis'
  | 'flatline';

export type OutputFormat = 'time_series' | 'table';

export interface TamagotchiQuery extends DataQuery {
  mode: QueryMode;
  scenario: ScenarioType;
  metric: string;
  outputFormat: OutputFormat;
  pointCount: number;
  intervalMs: number;
  customUrl?: string;
  simulateError?: boolean;
}

export const DEFAULT_QUERY: Partial<TamagotchiQuery> = {
  mode: 'websocket',
  scenario: 'showcase',
  metric: 'cpu_load_pct',
  outputFormat: 'time_series',
  pointCount: 40,
  intervalMs: 1000,
  customUrl: '',
  simulateError: false,
};

export interface TamagotchiDataSourceOptions extends DataSourceJsonData {
  wsUrl?: string;
  restUrl?: string;
  timeoutMs?: number;
}

export interface TelemetryRecord {
  timestamp: number;
  value: number;
  metric: string;
  scenario: string;
  status: string;
}
