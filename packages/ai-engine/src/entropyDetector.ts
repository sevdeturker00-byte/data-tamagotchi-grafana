import { EntropyResult } from './types';

/**
 * Quantized Shannon Entropy + Trailing Flatline Streak Detector.
 * Distinguishes true sensor freezes / stagnant data ("sleeping") from healthy low-noise signals.
 */
export function detectStagnationEntropy(
  values: number[],
  stagnationWindow = 8,
  stagnationEpsilon = 0.005
): EntropyResult {
  const winSize = Math.max(3, stagnationWindow);
  if (values.length < 2) {
    return {
      shannonEntropy: 0,
      normalizedEntropy: 0,
      flatStreak: values.length,
      stagnationRatio: 0,
      isFlatline: false,
    };
  }

  const tail = values.slice(-Math.max(winSize, 10));
  const latest = tail[tail.length - 1];
  const tol = Math.max(Math.abs(latest) * stagnationEpsilon, 0.05);

  // Measure trailing consecutive flatline streak
  let flatStreak = 1;
  for (let i = tail.length - 2; i >= 0; i--) {
    if (Math.abs(tail[i] - latest) <= tol) {
      flatStreak += 1;
    } else {
      break;
    }
  }

  // Compute quantized Shannon Entropy over 8 bins across the trailing window
  const minVal = Math.min(...tail);
  const maxVal = Math.max(...tail);
  const range = maxVal - minVal;
  const bins = 8;

  let shannonEntropy = 0;
  if (range > tol) {
    const counts = new Array<number>(bins).fill(0);
    for (const v of tail) {
      const idx = Math.min(bins - 1, Math.floor(((v - minVal) / range) * bins));
      counts[idx] += 1;
    }
    const n = tail.length;
    for (const c of counts) {
      if (c > 0) {
        const p = c / n;
        shannonEntropy -= p * Math.log2(p);
      }
    }
  }

  const maxEntropy = Math.log2(bins);
  const normalizedEntropy = maxEntropy > 0 ? shannonEntropy / maxEntropy : 0;
  const stagnationRatio = Math.min(1, flatStreak / winSize);
  const isFlatline =
    values.length >= winSize &&
    (flatStreak >= winSize || (normalizedEntropy < 0.12 && flatStreak >= Math.ceil(winSize * 0.75)));

  return {
    shannonEntropy: Number(shannonEntropy.toFixed(3)),
    normalizedEntropy: Number(normalizedEntropy.toFixed(3)),
    flatStreak,
    stagnationRatio: Number(stagnationRatio.toFixed(2)),
    isFlatline,
  };
}
