import React, { useState } from 'react';
import { AIAnalysis, DataPoint } from '@tamagotchi/ai-engine';
import { MOOD_META } from './TamagotchiCharacter';

interface Props {
  points: DataPoint[];
  analysis: AIAnalysis;
  stressThreshold: number;
  crisisThreshold: number;
  accentColor: string;
  unit: string;
  enableAi: boolean;
  height?: number;
}

export const MiniSparkline: React.FC<Props> = ({
  points,
  analysis,
  stressThreshold,
  crisisThreshold,
  accentColor,
  unit,
  enableAi,
  height = 84,
}) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  if (points.length < 2) {
    return (
      <div
        style={{
          height,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: '11px',
          opacity: 0.6,
          borderRadius: '8px',
          background: 'rgba(15, 23, 42, 0.45)',
          border: '1px solid rgba(148, 163, 184, 0.16)',
        }}
      >
        Waiting for time-series points...
      </div>
    );
  }

  const width = 320;
  const padX = 8;
  const padY = 10;
  const forecastCount = enableAi ? analysis.forecast.predictions.length : 0;
  const totalSlots = points.length + forecastCount;

  const allVals = [
    ...points.map((p) => p.value),
    stressThreshold,
    crisisThreshold,
    ...(enableAi ? analysis.forecast.upperBand : []),
    ...(enableAi ? analysis.forecast.lowerBand : []),
  ];

  const minVal = Math.min(...allVals) * 0.92;
  const maxVal = Math.max(...allVals) * 1.05;
  const span = Math.max(maxVal - minVal, 1);

  const toX = (idx: number) => padX + (idx / Math.max(totalSlots - 1, 1)) * (width - padX * 2);
  const toY = (val: number) => height - padY - ((val - minVal) / span) * (height - padY * 2);

  const lineCoords = points.map((p, idx) => `${toX(idx).toFixed(1)},${toY(p.value).toFixed(1)}`);
  const linePath = `M ${lineCoords.join(' L ')}`;
  const areaPath = `${linePath} L ${toX(points.length - 1).toFixed(1)},${height - padY} L ${toX(0).toFixed(1)},${
    height - padY
  } Z`;

  // Forecast trajectory & confidence polygon
  let forecastPath = '';
  let bandPolygon = '';
  if (enableAi && forecastCount > 0) {
    const startX = toX(points.length - 1);
    const startY = toY(points[points.length - 1].value);
    const fPts = analysis.forecast.predictions.map((v, i) => `${toX(points.length + i).toFixed(1)},${toY(v).toFixed(1)}`);
    forecastPath = `M ${startX.toFixed(1)},${startY.toFixed(1)} L ${fPts.join(' L ')}`;

    const upperPts = analysis.forecast.upperBand.map(
      (v, i) => `${toX(points.length + i).toFixed(1)},${toY(v).toFixed(1)}`
    );
    const lowerPts = [...analysis.forecast.lowerBand]
      .reverse()
      .map((v, revIdx) => {
        const i = forecastCount - 1 - revIdx;
        return `${toX(points.length + i).toFixed(1)},${toY(v).toFixed(1)}`;
      });
    bandPolygon = `${startX.toFixed(1)},${startY.toFixed(1)} ${upperPts.join(' ')} ${lowerPts.join(' ')}`;
  }

  const moodColor = analysis.mood === 'calm' ? accentColor : MOOD_META[analysis.mood].color;
  const hoveredPoint = hoverIdx !== null && points[hoverIdx] ? points[hoverIdx] : null;
  const hoveredSample = hoverIdx !== null && analysis.pointMoodHistory[hoverIdx] ? analysis.pointMoodHistory[hoverIdx] : null;

  const stressY = toY(stressThreshold);
  const crisisY = toY(crisisThreshold);

  return (
    <div
      style={{
        position: 'relative',
        borderRadius: '10px',
        background: 'rgba(9, 15, 29, 0.55)',
        border: '1px solid rgba(148, 163, 184, 0.16)',
        padding: '4px 6px',
      }}
      onMouseLeave={() => setHoverIdx(null)}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          fontSize: '10px',
          opacity: 0.78,
          marginBottom: '2px',
          padding: '0 2px',
        }}
      >
        <span>
          {enableAi && forecastCount > 0 ? 'LIVE TREND & FORECAST' : 'LIVE TREND'}
        </span>
        {hoveredPoint ? (
          <span style={{ color: moodColor, fontWeight: 600 }}>
            {new Date(hoveredPoint.timestamp).toLocaleTimeString()} · {hoveredPoint.value.toFixed(1)}
            {unit} {hoveredSample ? `· ${hoveredSample.mood}` : ''}
          </span>
        ) : (
          <span>
            Stress {stressThreshold}
            {unit} · Crisis {crisisThreshold}
            {unit}
          </span>
        )}
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        width="100%"
        height={height}
        preserveAspectRatio="none"
        style={{ display: 'block', cursor: 'crosshair' }}
        onMouseMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          const relX = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(rect.width, 1)));
          const approxSlot = Math.round(relX * (totalSlots - 1));
          setHoverIdx(Math.min(points.length - 1, Math.max(0, approxSlot)));
        }}
      >
        <defs>
          <linearGradient id="tg-spark-grad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={moodColor} stopOpacity="0.34" />
            <stop offset="100%" stopColor={moodColor} stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {/* Stress & Crisis reference thresholds */}
        <line
          x1={padX}
          y1={stressY}
          x2={width - padX}
          y2={stressY}
          stroke="#FBBF24"
          strokeOpacity="0.55"
          strokeWidth="1"
          strokeDasharray="4 4"
        />
        <line
          x1={padX}
          y1={crisisY}
          x2={width - padX}
          y2={crisisY}
          stroke="#F43F5E"
          strokeOpacity="0.65"
          strokeWidth="1"
          strokeDasharray="4 4"
        />

        {/* Historical area + line */}
        <path d={areaPath} fill="url(#tg-spark-grad)" />
        <path d={linePath} fill="none" stroke={moodColor} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" />

        {/* Forecast cone + dotted prediction */}
        {enableAi && bandPolygon && (
          <polygon points={bandPolygon} fill="#38BDF8" fillOpacity="0.16" />
        )}
        {enableAi && forecastPath && (
          <path
            d={forecastPath}
            fill="none"
            stroke="#38BDF8"
            strokeWidth="2"
            strokeDasharray="4 3"
            strokeLinecap="round"
          />
        )}

        {/* Latest point beacon */}
        <circle
          cx={toX(points.length - 1)}
          cy={toY(points[points.length - 1].value)}
          r="3.8"
          fill={moodColor}
          stroke="#0F172A"
          strokeWidth="1.5"
        />

        {/* Interactive hover marker */}
        {hoverIdx !== null && hoveredPoint && (
          <g>
            <line
              x1={toX(hoverIdx)}
              y1={padY}
              x2={toX(hoverIdx)}
              y2={height - padY}
              stroke="#E2E8F0"
              strokeOpacity="0.45"
              strokeWidth="1"
            />
            <circle
              cx={toX(hoverIdx)}
              cy={toY(hoveredPoint.value)}
              r="4.5"
              fill="#F8FAFC"
              stroke={moodColor}
              strokeWidth="2"
            />
          </g>
        )}
      </svg>
    </div>
  );
};
