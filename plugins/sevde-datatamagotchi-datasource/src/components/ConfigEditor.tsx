import React, { ChangeEvent } from 'react';
import { DataSourcePluginOptionsEditorProps } from '@grafana/data';
import { InlineField, Input } from '@grafana/ui';
import { TamagotchiDataSourceOptions } from '../types';

type Props = DataSourcePluginOptionsEditorProps<TamagotchiDataSourceOptions>;

export const ConfigEditor: React.FC<Props> = ({ onOptionsChange, options }) => {
  const { jsonData } = options;

  const onWsUrlChange = (e: ChangeEvent<HTMLInputElement>) => {
    onOptionsChange({
      ...options,
      jsonData: { ...jsonData, wsUrl: e.target.value },
    });
  };

  const onRestUrlChange = (e: ChangeEvent<HTMLInputElement>) => {
    onOptionsChange({
      ...options,
      jsonData: { ...jsonData, restUrl: e.target.value },
    });
  };

  const onTimeoutChange = (e: ChangeEvent<HTMLInputElement>) => {
    onOptionsChange({
      ...options,
      jsonData: { ...jsonData, timeoutMs: Number(e.target.value) || 5000 },
    });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', maxWidth: '640px' }}>
      <div
        style={{
          padding: '10px 14px',
          borderRadius: '8px',
          background: 'rgba(56, 189, 248, 0.1)',
          border: '1px solid rgba(56, 189, 248, 0.35)',
          fontSize: '12px',
        }}
      >
        <strong>Data Tamagotchi Telemetry Data Source</strong> · Developed by{' '}
        <strong>Fatıma Sevde Türker (2024502066)</strong> · Boğaziçi University MIS 233, Fall 2026
      </div>

      <InlineField label="WebSocket URL" labelWidth={20} tooltip="Live WebSocket stream endpoint">
        <Input
          value={jsonData.wsUrl ?? 'ws://localhost:8765/ws'}
          onChange={onWsUrlChange}
          placeholder="ws://localhost:8765/ws"
          width={42}
        />
      </InlineField>

      <InlineField label="REST API URL" labelWidth={20} tooltip="JSON/CSV telemetry endpoint">
        <Input
          value={jsonData.restUrl ?? 'http://localhost:8765/api/metrics'}
          onChange={onRestUrlChange}
          placeholder="http://localhost:8765/api/metrics"
          width={42}
        />
      </InlineField>

      <InlineField label="Request Timeout (ms)" labelWidth={20} tooltip="Abort REST requests after this duration">
        <Input
          type="number"
          value={jsonData.timeoutMs ?? 5000}
          onChange={onTimeoutChange}
          width={18}
        />
      </InlineField>
    </div>
  );
};
