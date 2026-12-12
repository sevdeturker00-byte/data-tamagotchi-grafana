import { FieldType } from '@grafana/data';
import {
  generateSimulatedValue,
  parseCsvTelemetry,
  parseJsonTelemetry,
  recordsToDataFrame,
} from '../datasource';

describe('Data Tamagotchi Data Source Parsers & Transformers', () => {
  test('parses valid CSV telemetry into TelemetryRecord array', () => {
    const csv = [
      'timestamp,value,metric,scenario,status',
      '1700000000000,42.5,cpu_load_pct,normal,healthy',
      '1700000001000,91.2,cpu_load_pct,crisis,crisis',
    ].join('\n');

    const records = parseCsvTelemetry(csv, 'cpu_load_pct', 'normal');
    expect(records).toHaveLength(2);
    expect(records[0].value).toBe(42.5);
    expect(records[1].status).toBe('crisis');
  });

  test('throws descriptive error when CSV misses value column', () => {
    expect(() => parseCsvTelemetry('timestamp,name\n1700000000000,foo', 'cpu', 'normal')).toThrow(
      /missing required "value"/i
    );
  });

  test('parses telemetry JSON and Open-Meteo hourly JSON', () => {
    const nativeRecords = parseJsonTelemetry(
      { metric: 'cpu_load_pct', points: [{ timestamp: 1700000000000, value: 55.4 }] },
      'cpu_load_pct',
      'normal'
    );
    expect(nativeRecords).toHaveLength(1);
    expect(nativeRecords[0].value).toBe(55.4);

    const openMeteo = parseJsonTelemetry(
      {
        hourly: {
          time: ['2026-12-12T08:00', '2026-12-12T09:00'],
          temperature_2m: [14.2, 15.8],
        },
      },
      'temp',
      'normal'
    );
    expect(openMeteo).toHaveLength(2);
    expect(openMeteo[0].metric).toBe('temperature_2m');
    expect(openMeteo[1].value).toBe(15.8);
  });

  test('converts records into Grafana Time-Series and Table DataFrames', () => {
    const records = [
      { timestamp: 1700000000000, value: 45, metric: 'cpu_load_pct', scenario: 'normal', status: 'healthy' },
      { timestamp: 1700000001000, value: 78, metric: 'cpu_load_pct', scenario: 'stressed', status: 'stressed' },
    ];

    const tsFrame = recordsToDataFrame(records, 'A', 'cpu_load_pct', 'time_series');
    expect(tsFrame.fields).toHaveLength(2);
    expect(tsFrame.fields[0].type).toBe(FieldType.time);
    expect(tsFrame.fields[1].type).toBe(FieldType.number);

    const tblFrame = recordsToDataFrame(records, 'A', 'cpu_load_pct', 'table');
    expect(tblFrame.fields).toHaveLength(5);
    expect(tblFrame.fields.map((f) => f.name)).toEqual(['Time', 'Metric', 'Value', 'Scenario', 'Status']);
  });

  test('simulator produces constant value for flatline and high value for crisis', () => {
    expect(generateSimulatedValue('flatline', 5)).toBe(42.0);
    expect(generateSimulatedValue('crisis', 5)).toBeGreaterThanOrEqual(88);
  });
});
