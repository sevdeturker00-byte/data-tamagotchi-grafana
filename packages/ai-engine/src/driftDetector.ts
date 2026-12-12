import { DriftResult } from './types';

/**
 * Two-sided CUSUM (Page-Hinkley inspired) online concept-drift detector.
 * Detects sustained upward or downward regime shifts even before hard thresholds breach.
 */
export function detectConceptDrift(values: number[], sensitivity = 1.0): DriftResult {
  const safeSens = Math.min(Math.max(sensitivity, 0.35), 3.0);
  const threshold = 4.2 / safeSens;

  if (values.length < 8) {
    return {
      cusumPos: 0,
      cusumNeg: 0,
      threshold,
      driftDetected: false,
      direction: 'none',
      magnitude: 0,
    };
  }

  // Establish initial reference baseline on the earlier portion of the window.
  const warmupLen = Math.max(4, Math.floor(values.length * 0.45));
  let refMean = 0;
  for (let i = 0; i < warmupLen; i++) {
    refMean += values[i];
  }
  refMean /= warmupLen;

  let refVar = 0;
  for (let i = 0; i < warmupLen; i++) {
    const d = values[i] - refMean;
    refVar += d * d;
  }
  const refStd = Math.max(Math.sqrt(refVar / Math.max(warmupLen - 1, 1)), Math.abs(refMean) * 0.025, 0.75);

  const allowanceK = 0.5;
  let cusumPos = 0;
  let cusumNeg = 0;

  for (let i = warmupLen; i < values.length; i++) {
    const z = (values[i] - refMean) / refStd;
    cusumPos = Math.max(0, cusumPos + z - allowanceK);
    cusumNeg = Math.max(0, cusumNeg - z - allowanceK);
  }

  const maxCusum = Math.max(cusumPos, cusumNeg);
  const driftDetected = maxCusum >= threshold;
  const direction: 'up' | 'down' | 'none' =
    !driftDetected ? 'none' : cusumPos >= cusumNeg ? 'up' : 'down';

  return {
    cusumPos: Number(cusumPos.toFixed(2)),
    cusumNeg: Number(cusumNeg.toFixed(2)),
    threshold: Number(threshold.toFixed(2)),
    driftDetected,
    direction,
    magnitude: Number(Math.min(maxCusum / threshold, 3.0).toFixed(2)),
  };
}
