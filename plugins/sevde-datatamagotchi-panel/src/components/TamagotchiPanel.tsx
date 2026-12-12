import React, { useEffect, useMemo, useState } from 'react';
import { FieldType, PanelProps } from '@grafana/data';
import {
  analyzeTelemetryStream,
  applyUserFeedback,
  DataPoint,
  DEFAULT_FEEDBACK_PROFILE,
  FeedbackProfile,
} from '@tamagotchi/ai-engine';
import { TamagotchiPanelOptions, THEME_PALETTES } from '../types';
import { MiniSparkline } from './MiniSparkline';
import { StatsBar } from './StatsBar';
import { MOOD_META, TamagotchiCharacter } from './TamagotchiCharacter';
import { XaiInspectorDrawer } from './XaiInspectorDrawer';
import './TamagotchiPanel.css';

function extractPrimarySeries(data: PanelProps['data']): { seriesName: string; points: DataPoint[] } {
  const frames = data?.series || [];
  for (const frame of frames) {
    const numberField = frame.fields.find((f) => f.type === FieldType.number);
    if (!numberField) {
      continue;
    }
    const timeField = frame.fields.find((f) => f.type === FieldType.time);
    const len = numberField.values.length;
    const now = Date.now();
    const points: DataPoint[] = [];

    for (let i = 0; i < len; i++) {
      const val = Number(numberField.values[i]);
      if (!Number.isFinite(val)) {
        continue;
      }
      const ts = timeField ? Number(timeField.values[i]) : now - (len - 1 - i) * 1000;
      points.push({
        timestamp: Number.isFinite(ts) ? ts : now - (len - 1 - i) * 1000,
        value: val,
      });
    }

    if (points.length > 0) {
      return {
        seriesName: numberField.config?.displayNameFromDS || frame.name || numberField.name || 'metric',
        points,
      };
    }
  }
  return { seriesName: 'telemetry', points: [] };
}

export const TamagotchiPanel: React.FC<PanelProps<TamagotchiPanelOptions>> = ({
  options,
  data,
  width,
  height,
  id,
}) => {
  const storageKey = `data-tamagotchi-hitl-${id}`;
  const [feedback, setFeedback] = useState<FeedbackProfile>(() => {
    try {
      const saved = window.localStorage.getItem(storageKey);
      if (saved) {
        return { ...DEFAULT_FEEDBACK_PROFILE, ...JSON.parse(saved) };
      }
    } catch {
      // Ignore storage access errors in private contexts
    }
    return DEFAULT_FEEDBACK_PROFILE;
  });

  const [inspectorOpen, setInspectorOpen] = useState(false);
  const [petted, setPetted] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(feedback));
    } catch {
      // Ignore storage errors
    }
  }, [feedback, storageKey]);

  const { seriesName, points } = useMemo(() => extractPrimarySeries(data), [data]);

  const analysis = useMemo(
    () =>
      analyzeTelemetryStream(
        points,
        {
          stressThreshold: options.stressThreshold ?? 70,
          crisisThreshold: options.crisisThreshold ?? 90,
          stagnationWindow: options.stagnationWindow ?? 8,
          enableAi: options.enableAi ?? true,
          aiSensitivity: options.aiSensitivity ?? 1.0,
        },
        feedback
      ),
    [
      points,
      options.stressThreshold,
      options.crisisThreshold,
      options.stagnationWindow,
      options.enableAi,
      options.aiSensitivity,
      feedback,
    ]
  );

  const palette = THEME_PALETTES[options.themeAccent || 'ocean'] || THEME_PALETTES.ocean;
  const moodMeta = MOOD_META[analysis.mood];
  const isWide = width >= 390;
  const isMediumWide = isWide && width < 540;
  const isCompact = width < 330 || height < 230;
  const charSize = Math.max(
    74,
    Math.min(
      isWide ? (isMediumWide ? 98 : 138) : 104,
      Math.floor(Math.min(width * (isWide ? 0.28 : 0.34), height * 0.38))
    )
  );

  const handlePetClick = () => {
    setPetted(true);
    setTimeout(() => setPetted(false), 1000);
    setInspectorOpen((prev) => !prev);
  };

  const handleTeach = (action: 'normal' | 'anomaly') => {
    const next = applyUserFeedback(feedback, action, analysis.latest, analysis.onlineMean);
    setFeedback(next);
    setToastMsg(
      action === 'normal'
        ? `Learned! Sensitivity relaxed to ${next.sensitivityMultiplier}x`
        : `Learned! Sensitivity heightened to ${next.sensitivityMultiplier}x`
    );
    setTimeout(() => setToastMsg(null), 2600);
  };

  const handleResetFeedback = () => {
    setFeedback(DEFAULT_FEEDBACK_PROFILE);
    setToastMsg('AI Active Learning memory reset to baseline');
    setTimeout(() => setToastMsg(null), 2200);
  };

  return (
    <div
      style={{
        width,
        height,
        position: 'relative',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: isCompact ? '8px 10px' : '12px 14px',
        background: `radial-gradient(circle at top right, ${moodMeta.bgTint}, rgba(11, 17, 32, 0.96) 62%)`,
        color: '#F1F5F9',
        fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
        boxSizing: 'border-box',
      }}
    >
      {/* Header Row: Pet Identity + Live Mood Badge + AI Brain Button */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '8px',
          minHeight: '24px',
          flexShrink: 0,
          zIndex: 2,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
          <span
            style={{
              width: '8px',
              height: '8px',
              borderRadius: '50%',
              background: moodMeta.color,
              boxShadow: `0 0 8px ${moodMeta.color}`,
              flexShrink: 0,
            }}
          />
          <span
            style={{
              fontWeight: 700,
              fontSize: isCompact || isMediumWide ? '12px' : '14px',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {options.petName || 'Bosphorus Bot'}
          </span>
          {!isCompact && !isMediumWide && (
            <span
              style={{
                fontSize: '10px',
                padding: '2px 7px',
                borderRadius: '999px',
                background: 'rgba(148, 163, 184, 0.14)',
                color: '#CBD5E1',
                whiteSpace: 'nowrap',
              }}
            >
              {seriesName}
            </span>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
          <span
            style={{
              fontSize: '10px',
              fontWeight: 700,
              letterSpacing: '0.05em',
              padding: '2px 8px',
              borderRadius: '999px',
              background: moodMeta.bgTint,
              color: moodMeta.color,
              border: `1px solid ${moodMeta.color}55`,
            }}
          >
            {moodMeta.badgeText}
          </span>
          <button
            type="button"
            className="tg-action-btn"
            onClick={() => setInspectorOpen(true)}
            style={{
              background: palette.soft,
              color: palette.primary,
              border: `1px solid ${palette.border}`,
              borderRadius: '6px',
              padding: '2px 8px',
              fontSize: '10px',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            AI Brain
          </button>
        </div>
      </div>

      {/* Main Content Stage (Responsive 1-col or 2-col) */}
      <div
        style={{
          flex: 1,
          minHeight: 0,
          overflow: 'hidden',
          display: 'flex',
          flexDirection: isWide ? 'row' : 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: isWide ? (isMediumWide ? '10px' : '16px') : '6px',
          padding: '4px 0',
        }}
      >
        {/* Left / Top: Animated Tamagotchi Character + Thought Bubble */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            flex: isWide ? (isMediumWide ? '0 0 38%' : '0 0 40%') : '0 1 auto',
            maxWidth: '100%',
            minWidth: 0,
            gap: '5px',
          }}
        >
          <TamagotchiCharacter
            mood={analysis.mood}
            mode={options.characterMode || 'cyber-pet'}
            accentColor={palette.primary}
            size={charSize}
            petted={petted}
            onClick={handlePetClick}
          />

          {(options.showThoughtBubble ?? true) && !isCompact && (
            <div
              style={{
                background: 'rgba(15, 23, 42, 0.78)',
                border: `1px solid ${moodMeta.color}44`,
                borderRadius: '8px',
                padding: isMediumWide ? '4px 7px' : '6px 10px',
                fontSize: isMediumWide ? '10px' : '11px',
                lineHeight: 1.3,
                textAlign: 'center',
                color: '#E2E8F0',
                maxWidth: '300px',
                display: '-webkit-box',
                WebkitLineClamp: isMediumWide ? 3 : 4,
                WebkitBoxOrient: 'vertical',
                overflow: 'hidden',
              }}
            >
              {toastMsg ? <span style={{ color: '#38BDF8', fontWeight: 600 }}>{toastMsg}</span> : analysis.thoughtBubble}
            </div>
          )}
        </div>

        {/* Right / Bottom: Mini Sparkline + Stats Bar + HITL Teach Controls */}
        <div
          style={{
            flex: 1,
            width: '100%',
            minWidth: 0,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            gap: isMediumWide ? '6px' : '8px',
          }}
        >
          {(options.showSparkline ?? true) && height >= 200 && (
            <MiniSparkline
              points={points}
              analysis={analysis}
              stressThreshold={options.stressThreshold ?? 70}
              crisisThreshold={options.crisisThreshold ?? 90}
              accentColor={palette.primary}
              unit={options.unit ?? '%'}
              enableAi={options.enableAi ?? true}
              height={isWide ? (isMediumWide ? Math.min(72, Math.max(46, height - 190)) : Math.min(115, Math.max(68, height - 185))) : 56}
            />
          )}

          <StatsBar
            analysis={analysis}
            unit={options.unit ?? '%'}
            compact={isCompact || isMediumWide}
            accentColor={palette.primary}
          />

          {(options.showXaiControls ?? true) && !isCompact && height >= 255 && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '5px',
                flexWrap: 'wrap',
                fontSize: '10px',
              }}
            >
              {!isMediumWide && (
                <span style={{ opacity: 0.72 }}>
                  {options.enableAi ?? true
                    ? `AI Active (${analysis.effectiveSensitivity}x) · Entropy ${analysis.entropy.shannonEntropy}b`
                    : 'Static Threshold Mode'}
                </span>
              )}
              <div style={{ display: 'flex', gap: '5px', marginLeft: isMediumWide ? 'auto' : undefined }}>
                <button
                  type="button"
                  className="tg-action-btn"
                  onClick={() => handleTeach('normal')}
                  title="Teach AI that this behavior is normal (Active Learning)"
                  style={{
                    background: 'rgba(52, 211, 153, 0.14)',
                    color: '#34D399',
                    border: '1px solid rgba(52, 211, 153, 0.35)',
                    borderRadius: '6px',
                    padding: '2px 7px',
                    fontSize: '10px',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  ✓ Teach Normal
                </button>
                <button
                  type="button"
                  className="tg-action-btn"
                  onClick={() => handleTeach('anomaly')}
                  title="Teach AI to flag this pattern earlier as an anomaly"
                  style={{
                    background: 'rgba(192, 132, 252, 0.15)',
                    color: '#C084FC',
                    border: '1px solid rgba(192, 132, 252, 0.4)',
                    borderRadius: '6px',
                    padding: '2px 7px',
                    fontSize: '10px',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  ⚡ Flag Anomaly
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Mandatory Course Attribution Footer — Always Clearly Visible */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          borderTop: '1px solid rgba(148, 163, 184, 0.18)',
          paddingTop: '5px',
          marginTop: '2px',
          fontSize: '10px',
          color: '#CBD5E1',
          gap: '8px',
          flexShrink: 0,
          zIndex: 2,
        }}
      >
        <span style={{ fontWeight: 600, color: palette.primary }}>
          Developed by Fatıma Sevde Türker (2024502066)
        </span>
        <span style={{ opacity: 0.72, whiteSpace: 'nowrap' }}>MIS 233 · Fall 2026</span>
      </div>

      {/* Explainable AI Inspector Overlay */}
      {inspectorOpen && (
        <XaiInspectorDrawer
          analysis={analysis}
          feedback={feedback}
          enableAi={options.enableAi ?? true}
          onClose={() => setInspectorOpen(false)}
          onResetFeedback={handleResetFeedback}
        />
      )}
    </div>
  );
};
