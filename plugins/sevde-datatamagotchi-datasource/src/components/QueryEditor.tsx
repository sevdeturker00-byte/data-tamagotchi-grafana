import React, { ChangeEvent } from 'react';
import { QueryEditorProps, SelectableValue } from '@grafana/data';
import { InlineField, InlineFieldRow, InlineSwitch, Input, Select } from '@grafana/ui';
import { TamagotchiDataSource } from '../datasource';
import {
  DEFAULT_QUERY,
  OutputFormat,
  QueryMode,
  ScenarioType,
  TamagotchiDataSourceOptions,
  TamagotchiQuery,
} from '../types';

type Props = QueryEditorProps<TamagotchiDataSource, TamagotchiQuery, TamagotchiDataSourceOptions>;

const MODE_OPTIONS: Array<SelectableValue<QueryMode>> = [
  { label: 'WebSocket Live Stream', value: 'websocket', description: 'Real-time streaming telemetry over WebSocket' },
  { label: 'REST API (JSON)', value: 'rest-json', description: 'Fetch JSON from telemetry server or public API' },
  { label: 'REST API (CSV)', value: 'rest-csv', description: 'Fetch & parse CSV telemetry data' },
  { label: 'Built-in Simulator', value: 'simulator', description: 'Zero-dependency local scenario generator' },
];

const SCENARIO_OPTIONS: Array<SelectableValue<ScenarioType>> = [
  { label: 'Choreographed Showcase (All Moods)', value: 'showcase' },
  { label: 'Healthy Normal Baseline', value: 'normal' },
  { label: 'Gradual Concept Drift (AI Forecast)', value: 'drift' },
  { label: 'Sudden Anomaly Spikes (AI Z-Score)', value: 'spike' },
  { label: 'Sustained Stress Load', value: 'stressed' },
  { label: 'Critical Crisis Overload', value: 'crisis' },
  { label: 'Frozen Sensor Flatline (Sleep)', value: 'flatline' },
];

const FORMAT_OPTIONS: Array<SelectableValue<OutputFormat>> = [
  { label: 'Time Series', value: 'time_series' },
  { label: 'Table', value: 'table' },
];

export const QueryEditor: React.FC<Props> = ({ query, onChange, onRunQuery }) => {
  const q: TamagotchiQuery = { ...DEFAULT_QUERY, ...query } as TamagotchiQuery;

  const update = (patch: Partial<TamagotchiQuery>) => {
    onChange({ ...q, ...patch });
    onRunQuery();
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
      <InlineFieldRow>
        <InlineField label="Source Mode" labelWidth={14}>
          <Select
            options={MODE_OPTIONS}
            value={MODE_OPTIONS.find((o) => o.value === q.mode)}
            onChange={(v) => v.value && update({ mode: v.value })}
            width={28}
          />
        </InlineField>

        <InlineField label="Scenario" labelWidth={12}>
          <Select
            options={SCENARIO_OPTIONS}
            value={SCENARIO_OPTIONS.find((o) => o.value === q.scenario)}
            onChange={(v) => v.value && update({ scenario: v.value })}
            width={32}
          />
        </InlineField>

        <InlineField label="Format" labelWidth={10}>
          <Select
            options={FORMAT_OPTIONS}
            value={FORMAT_OPTIONS.find((o) => o.value === q.outputFormat)}
            onChange={(v) => v.value && update({ outputFormat: v.value })}
            width={18}
          />
        </InlineField>
      </InlineFieldRow>

      <InlineFieldRow>
        <InlineField label="Metric Name" labelWidth={14}>
          <Input
            value={q.metric}
            onChange={(e: ChangeEvent<HTMLInputElement>) => update({ metric: e.target.value })}
            width={22}
          />
        </InlineField>

        <InlineField label="Window Points" labelWidth={14}>
          <Input
            type="number"
            value={q.pointCount}
            onChange={(e: ChangeEvent<HTMLInputElement>) =>
              update({ pointCount: Math.max(10, Number(e.target.value) || 40) })
            }
            width={12}
          />
        </InlineField>

        {q.mode === 'websocket' && (
          <InlineField label="Tick (ms)" labelWidth={10}>
            <Input
              type="number"
              value={q.intervalMs}
              onChange={(e: ChangeEvent<HTMLInputElement>) =>
                update({ intervalMs: Math.max(300, Number(e.target.value) || 1000) })
              }
              width={12}
            />
          </InlineField>
        )}

        <InlineField label="Simulate Error" labelWidth={14} tooltip="Test graceful error handling">
          <InlineSwitch
            value={Boolean(q.simulateError)}
            onChange={(e: ChangeEvent<HTMLInputElement>) => update({ simulateError: e.target.checked })}
          />
        </InlineField>
      </InlineFieldRow>

      {(q.mode === 'rest-json' || q.mode === 'rest-csv' || q.mode === 'websocket') && (
        <InlineFieldRow>
          <InlineField
            label="Custom URL"
            labelWidth={14}
            tooltip="Optional override (e.g. Open-Meteo API or custom WebSocket)"
          >
            <Input
              value={q.customUrl || ''}
              onChange={(e: ChangeEvent<HTMLInputElement>) => update({ customUrl: e.target.value })}
              placeholder="Leave empty to use default configured URL"
              width={56}
            />
          </InlineField>
        </InlineFieldRow>
      )}

      <div style={{ fontSize: '11px', opacity: 0.72, paddingLeft: '4px' }}>
        Data Tamagotchi Telemetry DS · Developed by Fatıma Sevde Türker (2024502066), Fall 2026
      </div>
    </div>
  );
};
