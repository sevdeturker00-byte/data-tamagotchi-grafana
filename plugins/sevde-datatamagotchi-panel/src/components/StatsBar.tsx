import React from 'react';
import { AIAnalysis } from '@tamagotchi/ai-engine';

interface Props {
  analysis: AIAnalysis;
  unit: string;
  compact: boolean;
  accentColor: string;
}

export const StatsBar: React.FC<Props> = ({ analysis, unit, compact, accentColor }) => {
  const trendSymbol =
    analysis.trend === 'rising' ? '↗' : analysis.trend === 'falling' ? '↘' : '→';

  const healthColor =
    analysis.healthScore >= 75 ? '#34D399' : analysis.healthScore >= 45 ? '#FBBF24' : '#F43F5E';

  const items = [
    {
      label: 'Latest',
      value: `${analysis.latest.toFixed(1)}${unit}`,
      sub: trendSymbol,
      color: accentColor,
    },
    {
      label: 'Mean',
      value: `${analysis.mean.toFixed(1)}${unit}`,
      color: '#E2E8F0',
    },
    {
      label: 'Peak',
      value: `${analysis.max.toFixed(1)}${unit}`,
      color: '#FBBF24',
    },
    {
      label: 'Vitality',
      value: `${analysis.healthScore}/100`,
      color: healthColor,
    },
  ];

  if (!compact) {
    items.push({
      label: 'AI Z-Score',
      value: `${analysis.zScore >= 0 ? '+' : ''}${analysis.zScore.toFixed(1)}σ`,
      color: Math.abs(analysis.zScore) >= 2.5 ? '#C084FC' : '#94A3B8',
    });
  }

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))`,
        gap: '6px',
        width: '100%',
      }}
    >
      {items.map((item) => (
        <div
          key={item.label}
          style={{
            background: 'rgba(15, 23, 42, 0.55)',
            border: '1px solid rgba(148, 163, 184, 0.16)',
            borderRadius: '8px',
            padding: compact ? '5px 6px' : '6px 8px',
            textAlign: 'center',
            minWidth: 0,
          }}
        >
          <div
            style={{
              fontSize: '9px',
              textTransform: 'uppercase',
              letterSpacing: '0.06em',
              opacity: 0.65,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {item.label}
          </div>
          <div
            style={{
              fontSize: compact ? '12px' : '13px',
              fontWeight: 700,
              color: item.color,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              marginTop: '1px',
            }}
          >
            {item.value} {item.sub ? <span style={{ opacity: 0.85 }}>{item.sub}</span> : null}
          </div>
        </div>
      ))}
    </div>
  );
};
