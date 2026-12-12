import React, { useMemo, useState } from 'react';
import { FieldType, PanelProps } from '@grafana/data';
import { AffectiveMood, analyzeTelemetryStream, DataPoint } from '@tamagotchi/ai-engine';
import { VitalsPanelOptions } from '../types';

const MOOD_COLORS: Record<AffectiveMood, string> = {
  calm: '#34D399',
  curious: '#38BDF8',
  stressed: '#FBBF24',
  crisis: '#F43F5E',
  sleeping: '#94A3B8',
  anomaly: '#C084FC',
};

const MOOD_LABELS: Record<AffectiveMood, string> = {
  calm: 'Calm',
  curious: 'Proactive',
  stressed: 'Stressed',
  crisis: 'Crisis',
  sleeping: 'Sleeping',
  anomaly: 'Anomaly',
};

function extractPoints(data: PanelProps['data']): DataPoint[] {
  for (const frame of data?.series || []) {
    const numField = frame.fields.find((f) => f.type === FieldType.number);
    if (!numField) {
      continue;
    }
    const timeField = frame.fields.find((f) => f.type === FieldType.time);
    const now = Date.now();
    const out: DataPoint[] = [];
    for (let i = 0; i < numField.values.length; i++) {
      const value = Number(numField.values[i]);
      if (!Number.isFinite(value)) {
        continue;
      }
      const ts = timeField ? Number(timeField.values[i]) : now - (numField.values.length - 1 - i) * 1000;
      out.push({ timestamp: Number.isFinite(ts) ? ts : now, value });
    }
    if (out.length > 0) {
      return out;
    }
  }
  return [];
}

export const VitalsPanel: React.FC<PanelProps<VitalsPanelOptions>> = ({ options, data, width, height }) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const points = useMemo(() => extractPoints(data), [data]);

  const analysis = useMemo(
    () =>
      analyzeTelemetryStream(points, {
        stressThreshold: options.stressThreshold ?? 70,
        crisisThreshold: options.crisisThreshold ?? 90,
        stagnationWindow: options.stagnationWindow ?? 8,
        aiSensitivity: options.aiSensitivity ?? 1.0,
        enableAi: true,
      }),
    [points, options.stressThreshold, options.crisisThreshold, options.stagnationWindow, options.aiSensitivity]
  );

  const history = analysis.pointMoodHistory;
  const moodCounts = useMemo(() => {
    const counts: Record<AffectiveMood, number> = {
      calm: 0,
      curious: 0,
      stressed: 0,
      crisis: 0,
      sleeping: 0,
      anomaly: 0,
    };
    for (const h of history) {
      counts[h.mood] += 1;
    }
    return counts;
  }, [history]);

  const hovered = hoveredIdx !== null ? history[hoveredIdx] : null;
  const total = Math.max(history.length, 1);

  return (
    <div
      style={{
        width,
        height,
        background: 'linear-gradient(160deg, #0B1120 0%, #111827 100%)',
        color: '#F1F5F9',
        padding: '12px 14px',
        boxSizing: 'border-box',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        gap: '10px',
        fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
        overflow: 'hidden',
      }}
    >
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
        <div style={{ fontWeight: 700, fontSize: '13px', color: '#A78BFA' }}>
          {options.titleLabel || 'Affective Vitals & AI Anomaly Timeline'}
        </div>
        <div style={{ fontSize: '11px', opacity: 0.85 }}>
          {hovered ? (
            <span style={{ color: MOOD_COLORS[hovered.mood], fontWeight: 600 }}>
              {new Date(hovered.timestamp).toLocaleTimeString()} · {hovered.value}
              {options.unit || '%'} · {MOOD_LABELS[hovered.mood]} (AI score {Math.round(hovered.anomalyScore * 100)}%)
            </span>
          ) : (
            <span>
              Samples: <strong>{history.length}</strong> · Vitality: <strong>{analysis.healthScore}/100</strong>
            </span>
          )}
        </div>
      </div>

      {/* Mood Ribbon Timeline */}
      <div>
        <div style={{ fontSize: '10px', textTransform: 'uppercase', letterSpacing: '0.06em', opacity: 0.7, marginBottom: '4px' }}>
          Mood State Ribbon (Hover to Inspect)
        </div>
        <div
          style={{
            display: 'flex',
            height: '26px',
            borderRadius: '7px',
            overflow: 'hidden',
            border: '1px solid rgba(148, 163, 184, 0.22)',
            background: 'rgba(15, 23, 42, 0.65)',
          }}
          onMouseLeave={() => setHoveredIdx(null)}
        >
          {history.length === 0 ? (
            <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '11px', opacity: 0.6 }}>
              No telemetry received yet
            </div>
          ) : (
            history.map((sample, idx) => (
              <div
                key={`${sample.timestamp}-${idx}`}
                onMouseEnter={() => setHoveredIdx(idx)}
                style={{
                  flex: 1,
                  background: MOOD_COLORS[sample.mood],
                  opacity: hoveredIdx === null || hoveredIdx === idx ? 0.92 : 0.45,
                  borderRight: history.length <= 50 ? '1px solid rgba(11,17,32,0.35)' : undefined,
                  cursor: 'pointer',
                  transition: 'opacity 120ms ease',
                }}
              />
            ))
          )}
        </div>
      </div>

      {/* AI Anomaly Score Area Chart */}
      <div style={{ flex: 1, minHeight: '54px', display: 'flex', flexDirection: 'column' }}>
        <div style={{ fontSize: '10px', textTransform: 'uppercase', letterSpacing: '0.06em', opacity: 0.7, marginBottom: '3px' }}>
          Online AI Anomaly Intensity (0–100%)
        </div>
        <div
          style={{
            flex: 1,
            borderRadius: '8px',
            background: 'rgba(15, 23, 42, 0.6)',
            border: '1px solid rgba(148, 163, 184, 0.16)',
            padding: '4px',
            minHeight: '42px',
          }}
        >
          {history.length >= 2 && (
            <svg viewBox="0 0 360 70" width="100%" height="100%" preserveAspectRatio="none">
              <defs>
                <linearGradient id="vitals-anom-grad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#C084FC" stopOpacity="0.45" />
                  <stop offset="100%" stopColor="#C084FC" stopOpacity="0.03" />
                </linearGradient>
              </defs>
              <line x1="0" y1="35" x2="360" y2="35" stroke="#94A3B8" strokeOpacity="0.25" strokeDasharray="4 4" />
              <path
                d={`M ${history
                  .map(
                    (h, i) =>
                      `${((i / Math.max(history.length - 1, 1)) * 360).toFixed(1)},${(
                        66 -
                        h.anomalyScore * 60
                      ).toFixed(1)}`
                  )
                  .join(' L ')} L 360,66 L 0,66 Z`}
                fill="url(#vitals-anom-grad)"
              />
              <path
                d={`M ${history
                  .map(
                    (h, i) =>
                      `${((i / Math.max(history.length - 1, 1)) * 360).toFixed(1)},${(
                        66 -
                        h.anomalyScore * 60
                      ).toFixed(1)}`
                  )
                  .join(' L ')}`}
                fill="none"
                stroke="#C084FC"
                strokeWidth="2"
              />
            </svg>
          )}
        </div>
      </div>

      {/* Mood Distribution Legend + Diagnostics Pills */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', justifyContent: 'space-between', alignItems: 'center', fontSize: '10px' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
          {(Object.keys(MOOD_COLORS) as AffectiveMood[])
            .filter((m) => moodCounts[m] > 0)
            .map((m) => (
              <span key={m} style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                <span style={{ width: '8px', height: '8px', borderRadius: '2px', background: MOOD_COLORS[m] }} />
                <span>
                  {MOOD_LABELS[m]} {Math.round((moodCounts[m] / total) * 100)}%
                </span>
              </span>
            ))}
        </div>

        <div style={{ display: 'flex', gap: '8px', opacity: 0.85 }}>
          <span>CUSUM: {analysis.drift.driftDetected ? `Drift (${analysis.drift.direction})` : 'Stable'}</span>
          <span>·</span>
          <span>Entropy: {analysis.entropy.shannonEntropy}b</span>
          <span>·</span>
          <span>
            Baseline: {analysis.onlineMean}±{analysis.onlineStd}
          </span>
        </div>
      </div>

      {/* Mandatory Course Attribution Footer */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          borderTop: '1px solid rgba(148, 163, 184, 0.16)',
          paddingTop: '5px',
          fontSize: '10px',
          color: '#CBD5E1',
        }}
      >
        <span style={{ fontWeight: 600, color: '#A78BFA' }}>
          Developed by Fatıma Sevde Türker (2024502066)
        </span>
        <span style={{ opacity: 0.72 }}>Additional Companion Panel · MIS 233 Fall 2026</span>
      </div>
    </div>
  );
};
