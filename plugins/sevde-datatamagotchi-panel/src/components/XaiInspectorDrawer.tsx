import React from 'react';
import { AffectiveMood, AIAnalysis, FeedbackProfile } from '@tamagotchi/ai-engine';
import { MOOD_META } from './TamagotchiCharacter';

interface Props {
  analysis: AIAnalysis;
  feedback: FeedbackProfile;
  enableAi: boolean;
  onClose: () => void;
  onResetFeedback: () => void;
}

const MOOD_ORDER: AffectiveMood[] = ['calm', 'curious', 'stressed', 'crisis', 'anomaly', 'sleeping'];

export const XaiInspectorDrawer: React.FC<Props> = ({
  analysis,
  feedback,
  enableAi,
  onClose,
  onResetFeedback,
}) => {
  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        zIndex: 20,
        background: 'rgba(8, 13, 25, 0.96)',
        backdropFilter: 'blur(8px)',
        padding: '12px 14px',
        display: 'flex',
        flexDirection: 'column',
        gap: '10px',
        overflowY: 'auto',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <div style={{ fontSize: '13px', fontWeight: 700, color: '#38BDF8' }}>
            Explainable AI Brain (100% Client-Side)
          </div>
          <div style={{ fontSize: '10px', opacity: 0.7 }}>
            Welford Online Stats · CUSUM Drift · Holt Forecasting · Shannon Entropy · HITL Active Learning
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          style={{
            background: 'rgba(148, 163, 184, 0.16)',
            color: '#F8FAFC',
            border: '1px solid rgba(148, 163, 184, 0.3)',
            borderRadius: '6px',
            padding: '4px 10px',
            fontSize: '11px',
            cursor: 'pointer',
          }}
        >
          Close
        </button>
      </div>

      {/* Softmax Mood Probability Distribution */}
      <div
        style={{
          background: 'rgba(15, 23, 42, 0.7)',
          border: '1px solid rgba(148, 163, 184, 0.18)',
          borderRadius: '8px',
          padding: '8px 10px',
        }}
      >
        <div style={{ fontSize: '10px', fontWeight: 700, textTransform: 'uppercase', opacity: 0.75, marginBottom: '6px' }}>
          Calibrated Affective State Probabilities
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '6px 12px' }}>
          {MOOD_ORDER.map((m) => {
            const pct = Math.round((analysis.moodProbabilities[m] || 0) * 100);
            const meta = MOOD_META[m];
            return (
              <div key={m} style={{ fontSize: '11px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '2px' }}>
                  <span style={{ color: m === analysis.mood ? meta.color : '#CBD5E1', fontWeight: m === analysis.mood ? 700 : 400 }}>
                    {meta.badgeText}
                  </span>
                  <span>{pct}%</span>
                </div>
                <div style={{ height: '5px', borderRadius: '999px', background: 'rgba(148,163,184,0.18)', overflow: 'hidden' }}>
                  <div style={{ width: `${pct}%`, height: '100%', background: meta.color, transition: 'width 250ms ease' }} />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* XAI Factor Attribution Cards */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
        <div style={{ fontSize: '10px', fontWeight: 700, textTransform: 'uppercase', opacity: 0.75 }}>
          Top XAI Drivers {enableAi ? '' : '(AI Brain Disabled — Static Thresholds Only)'}
        </div>
        {analysis.reasons.map((r, idx) => {
          const borderColor =
            r.severity === 'critical'
              ? 'rgba(244, 63, 94, 0.5)'
              : r.severity === 'warn'
                ? 'rgba(251, 191, 36, 0.45)'
                : 'rgba(56, 189, 248, 0.3)';
          return (
            <div
              key={`${r.factor}-${idx}`}
              style={{
                padding: '7px 10px',
                borderRadius: '8px',
                background: 'rgba(15, 23, 42, 0.75)',
                border: `1px solid ${borderColor}`,
                fontSize: '11px',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 600 }}>
                <span>{r.label}</span>
                <span style={{ opacity: 0.75 }}>weight {Math.round(r.score * 100)}%</span>
              </div>
              <div style={{ opacity: 0.82, marginTop: '2px', lineHeight: 1.35 }}>{r.detail}</div>
            </div>
          );
        })}
      </div>

      {/* Online Model Telemetry */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
          gap: '6px',
          fontSize: '10px',
        }}
      >
        <div style={{ padding: '6px', borderRadius: '6px', background: 'rgba(30,41,59,0.6)' }}>
          <div style={{ opacity: 0.65 }}>CUSUM Drift</div>
          <div style={{ fontWeight: 700 }}>
            +{analysis.drift.cusumPos} / -{analysis.drift.cusumNeg}
          </div>
        </div>
        <div style={{ padding: '6px', borderRadius: '6px', background: 'rgba(30,41,59,0.6)' }}>
          <div style={{ opacity: 0.65 }}>Shannon Entropy</div>
          <div style={{ fontWeight: 700 }}>{analysis.entropy.shannonEntropy} bits</div>
        </div>
        <div style={{ padding: '6px', borderRadius: '6px', background: 'rgba(30,41,59,0.6)' }}>
          <div style={{ opacity: 0.65 }}>HITL Sensitivity</div>
          <div style={{ fontWeight: 700 }}>{analysis.effectiveSensitivity}x</div>
        </div>
      </div>

      {(feedback.normalConfirmations > 0 || feedback.anomalyConfirmations > 0) && (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '10px', opacity: 0.85 }}>
          <span>
            Active Learning History: {feedback.normalConfirmations} normal · {feedback.anomalyConfirmations} anomaly votes
          </span>
          <button
            type="button"
            onClick={onResetFeedback}
            style={{
              background: 'transparent',
              color: '#FB7185',
              border: '1px solid rgba(251, 113, 133, 0.45)',
              borderRadius: '5px',
              padding: '2px 8px',
              fontSize: '10px',
              cursor: 'pointer',
            }}
          >
            Reset Memory
          </button>
        </div>
      )}
    </div>
  );
};
