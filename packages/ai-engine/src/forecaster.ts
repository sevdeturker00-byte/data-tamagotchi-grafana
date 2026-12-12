import { DataPoint, ForecastResult } from './types';

/**
 * Holt's Double Exponential Smoothing (level + linear trend) forecaster.
 * Predicts upcoming telemetry steps with 95% confidence bands and estimates
 * proactive Time-to-Stress and Time-to-Crisis horizons.
 */
export function forecastHolt(
  points: DataPoint[],
  steps: number,
  stressThreshold: number,
  crisisThreshold: number,
  alpha = 0.42,
  beta = 0.22
): ForecastResult {
  const safeSteps = Math.max(1, Math.min(steps, 20));

  if (points.length === 0) {
    return {
      predictions: [],
      upperBand: [],
      lowerBand: [],
      level: 0,
      slope: 0,
      residualStd: 0,
      stepsToStress: null,
      stepsToCrisis: null,
      estimatedSecondsToStress: null,
      estimatedSecondsToCrisis: null,
    };
  }

  if (points.length === 1) {
    const v = points[0].value;
    return {
      predictions: Array(safeSteps).fill(v),
      upperBand: Array(safeSteps).fill(v),
      lowerBand: Array(safeSteps).fill(v),
      level: v,
      slope: 0,
      residualStd: 0,
      stepsToStress: null,
      stepsToCrisis: null,
      estimatedSecondsToStress: null,
      estimatedSecondsToCrisis: null,
    };
  }

  let level = points[0].value;
  let trend = points[1].value - points[0].value;
  const residuals: number[] = [];

  for (let i = 1; i < points.length; i++) {
    const actual = points[i].value;
    const oneStepPred = level + trend;
    residuals.push(actual - oneStepPred);

    const prevLevel = level;
    level = alpha * actual + (1 - alpha) * (level + trend);
    trend = beta * (level - prevLevel) + (1 - beta) * trend;
  }

  const meanRes = residuals.reduce((s, r) => s + r, 0) / Math.max(residuals.length, 1);
  const resVar =
    residuals.reduce((s, r) => s + (r - meanRes) * (r - meanRes), 0) /
    Math.max(residuals.length - 1, 1);
  const residualStd = Math.sqrt(Math.max(resVar, 0));

  const predictions: number[] = [];
  const upperBand: number[] = [];
  const lowerBand: number[] = [];

  for (let h = 1; h <= safeSteps; h++) {
    const pred = level + h * trend;
    const margin = 1.64 * residualStd * Math.sqrt(h);
    predictions.push(Number(pred.toFixed(2)));
    upperBand.push(Number((pred + margin).toFixed(2)));
    lowerBand.push(Number((pred - margin).toFixed(2)));
  }

  const latest = points[points.length - 1].value;
  const medianDtSec = computeMedianIntervalSeconds(points);

  let stepsToStress: number | null = null;
  let stepsToCrisis: number | null = null;

  if (trend > 0.05) {
    if (latest < stressThreshold) {
      const s = (stressThreshold - level) / trend;
      if (s > 0 && s <= safeSteps * 2.5) {
        stepsToStress = Number(s.toFixed(1));
      }
    }
    if (latest < crisisThreshold) {
      const c = (crisisThreshold - level) / trend;
      if (c > 0 && c <= safeSteps * 2.5) {
        stepsToCrisis = Number(c.toFixed(1));
      }
    }
  }

  return {
    predictions,
    upperBand,
    lowerBand,
    level: Number(level.toFixed(2)),
    slope: Number(trend.toFixed(3)),
    residualStd: Number(residualStd.toFixed(2)),
    stepsToStress,
    stepsToCrisis,
    estimatedSecondsToStress:
      stepsToStress !== null ? Math.max(1, Math.round(stepsToStress * medianDtSec)) : null,
    estimatedSecondsToCrisis:
      stepsToCrisis !== null ? Math.max(1, Math.round(stepsToCrisis * medianDtSec)) : null,
  };
}

function computeMedianIntervalSeconds(points: DataPoint[]): number {
  if (points.length < 2) {
    return 1;
  }
  const diffs: number[] = [];
  for (let i = 1; i < points.length; i++) {
    const dt = (points[i].timestamp - points[i - 1].timestamp) / 1000;
    if (dt > 0 && Number.isFinite(dt)) {
      diffs.push(dt);
    }
  }
  if (diffs.length === 0) {
    return 1;
  }
  diffs.sort((a, b) => a - b);
  return diffs[Math.floor(diffs.length / 2)];
}
