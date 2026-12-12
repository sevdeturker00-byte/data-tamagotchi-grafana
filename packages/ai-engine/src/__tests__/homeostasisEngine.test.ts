import {
  analyzeTelemetryStream,
  applyUserFeedback,
  DataPoint,
  DEFAULT_FEEDBACK_PROFILE,
  detectConceptDrift,
  detectStagnationEntropy,
  forecastHolt,
} from '../index';

function makeSeries(values: number[], stepMs = 1000): DataPoint[] {
  const start = 1700000000000;
  return values.map((value, idx) => ({
    timestamp: start + idx * stepMs,
    value,
  }));
}

describe('Online Affective Homeostasis AI Engine', () => {
  test('classifies calm oscillating telemetry as calm with high health score', () => {
    const pts = makeSeries([42, 44, 41, 43, 45, 42, 44, 43, 41, 44, 42, 43, 45, 42]);
    const result = analyzeTelemetryStream(pts, { stressThreshold: 70, crisisThreshold: 90 });

    expect(result.mood).toBe('calm');
    expect(result.healthScore).toBeGreaterThanOrEqual(80);
    expect(result.entropy.isFlatline).toBe(false);
    expect(result.drift.driftDetected).toBe(false);
  });

  test('detects crisis mood when crisis threshold is breached', () => {
    const pts = makeSeries([40, 42, 45, 50, 62, 74, 86, 94, 96]);
    const result = analyzeTelemetryStream(pts, { stressThreshold: 70, crisisThreshold: 90 });

    expect(result.mood).toBe('crisis');
    expect(result.healthScore).toBeLessThan(40);
    expect(result.reasons.some((r) => r.factor === 'threshold' && r.severity === 'critical')).toBe(true);
  });

  test('detects stressed mood between stress and crisis thresholds', () => {
    const pts = makeSeries([66, 68, 72, 75, 76, 77, 75, 76, 78]);
    const result = analyzeTelemetryStream(pts, { stressThreshold: 70, crisisThreshold: 90 });

    expect(result.mood).toBe('stressed');
    expect(result.latest).toBe(78);
  });

  test('detects sensor flatline via Shannon entropy and classifies as sleeping', () => {
    const pts = makeSeries([42, 42, 42, 42, 42, 42, 42, 42, 42, 42, 42, 42]);
    const entropy = detectStagnationEntropy(pts.map((p) => p.value), 8);
    const result = analyzeTelemetryStream(pts, { stagnationWindow: 8 });

    expect(entropy.isFlatline).toBe(true);
    expect(entropy.shannonEntropy).toBe(0);
    expect(result.mood).toBe('sleeping');
    expect(result.thoughtBubble).toContain('Zzz');
  });

  test('detects statistical spike anomaly even below static stress threshold', () => {
    const pts = makeSeries([20, 21, 19, 20, 21, 20, 19, 20, 21, 20, 20, 21, 58]);
    const result = analyzeTelemetryStream(pts, {
      stressThreshold: 70,
      crisisThreshold: 90,
      enableAi: true,
    });

    expect(result.zScore).toBeGreaterThan(3);
    expect(result.mood).toBe('anomaly');
    expect(result.anomalyScore).toBeGreaterThan(0.4);
  });

  test('CUSUM detects sustained upward concept drift', () => {
    const values = [30, 31, 29, 30, 31, 30, 32, 36, 40, 44, 48, 52, 56, 60];
    const drift = detectConceptDrift(values, 1.0);

    expect(drift.driftDetected).toBe(true);
    expect(drift.direction).toBe('up');
    expect(drift.cusumPos).toBeGreaterThan(drift.threshold);
  });

  test('Holt forecaster proactively estimates time to stress before breach', () => {
    const pts = makeSeries([40, 43, 46, 49, 52, 55, 58, 61, 64], 1000);
    const forecast = forecastHolt(pts, 5, 70, 90);

    expect(forecast.slope).toBeGreaterThan(2);
    expect(forecast.stepsToStress).not.toBeNull();
    expect(forecast.estimatedSecondsToStress).not.toBeNull();
    expect(forecast.predictions[0]).toBeGreaterThan(64);
  });

  test('Human-in-the-Loop active learning adapts sensitivity on user feedback', () => {
    let profile = DEFAULT_FEEDBACK_PROFILE;
    profile = applyUserFeedback(profile, 'normal', 65, 45);
    expect(profile.sensitivityMultiplier).toBeLessThan(1.0);
    expect(profile.normalConfirmations).toBe(1);

    const tighter = applyUserFeedback(DEFAULT_FEEDBACK_PROFILE, 'anomaly', 55, 45);
    expect(tighter.sensitivityMultiplier).toBeGreaterThan(1.0);
    expect(tighter.anomalyConfirmations).toBe(1);
  });

  test('handles empty series safely', () => {
    const result = analyzeTelemetryStream([]);
    expect(result.mood).toBe('sleeping');
    expect(result.sampleCount).toBe(0);
  });
});
