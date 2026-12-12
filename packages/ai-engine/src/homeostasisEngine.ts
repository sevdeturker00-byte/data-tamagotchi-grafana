import { detectConceptDrift } from './driftDetector';
import { detectStagnationEntropy } from './entropyDetector';
import { forecastHolt } from './forecaster';
import { WelfordOnlineStats } from './onlineStats';
import {
  AffectiveMood,
  AIAnalysis,
  DataPoint,
  DEFAULT_ENGINE_CONFIG,
  DEFAULT_FEEDBACK_PROFILE,
  EngineConfig,
  FeedbackProfile,
  PointMoodSample,
  XaiReason,
} from './types';

const ALL_MOODS: AffectiveMood[] = [
  'calm',
  'curious',
  'stressed',
  'crisis',
  'sleeping',
  'anomaly',
];

function softmax(logits: Record<AffectiveMood, number>): Record<AffectiveMood, number> {
  const maxLogit = Math.max(...ALL_MOODS.map((m) => logits[m]));
  let sumExp = 0;
  const exps: Record<AffectiveMood, number> = {
    calm: 0,
    curious: 0,
    stressed: 0,
    crisis: 0,
    sleeping: 0,
    anomaly: 0,
  };
  for (const m of ALL_MOODS) {
    const e = Math.exp(logits[m] - maxLogit);
    exps[m] = e;
    sumExp += e;
  }
  for (const m of ALL_MOODS) {
    exps[m] = Number((exps[m] / sumExp).toFixed(3));
  }
  return exps;
}

/**
 * Human-in-the-Loop (HITL) Online Active Learning update rule.
 * Allows the operator to teach Data Tamagotchi whether a flagged state is acceptable
 * or genuinely anomalous, updating sensitivity and baseline offset online.
 */
export function applyUserFeedback(
  current: FeedbackProfile,
  action: 'normal' | 'anomaly',
  observedValue: number,
  onlineMean: number,
  now = Date.now()
): FeedbackProfile {
  if (action === 'normal') {
    // Relax sensitivity slightly and shift baseline offset slightly toward current operating point.
    const nextSens = Math.max(0.45, Number((current.sensitivityMultiplier * 0.86).toFixed(3)));
    const delta = observedValue - onlineMean;
    const nextOffset = Number((current.baselineOffset * 0.7 + delta * 0.25).toFixed(2));
    return {
      sensitivityMultiplier: nextSens,
      baselineOffset: nextOffset,
      normalConfirmations: current.normalConfirmations + 1,
      anomalyConfirmations: current.anomalyConfirmations,
      lastFeedbackAt: now,
      lastAction: 'normal',
    };
  }

  // Tighten sensitivity so subtle shifts and spikes trigger earlier affective alerts.
  const nextSens = Math.min(2.4, Number((current.sensitivityMultiplier * 1.18).toFixed(3)));
  return {
    sensitivityMultiplier: nextSens,
    baselineOffset: Number((current.baselineOffset * 0.85).toFixed(2)),
    normalConfirmations: current.normalConfirmations,
    anomalyConfirmations: current.anomalyConfirmations + 1,
    lastFeedbackAt: now,
    lastAction: 'anomaly',
  };
}

/**
 * Primary Online Affective Homeostasis Engine.
 * Evaluates a time-series stream entirely client-side to classify the Tamagotchi's
 * emotional state, compute calibrated mood probabilities, forecast upcoming threshold
 * breaches, detect concept drift & entropy flatlines, and produce XAI explanations.
 */
export function analyzeTelemetryStream(
  rawPoints: DataPoint[],
  partialConfig: Partial<EngineConfig> = {},
  feedback: FeedbackProfile = DEFAULT_FEEDBACK_PROFILE
): AIAnalysis {
  const config: EngineConfig = { ...DEFAULT_ENGINE_CONFIG, ...partialConfig };
  const points = rawPoints.filter((p) => Number.isFinite(p.value) && Number.isFinite(p.timestamp));

  if (points.length === 0) {
    return buildEmptyAnalysis(config, feedback);
  }

  const values = points.map((p) => p.value);
  const stats = new WelfordOnlineStats(config.ewmaAlpha);
  const effectiveSensitivity = Number(
    Math.min(Math.max(config.aiSensitivity * feedback.sensitivityMultiplier, 0.35), 3.0).toFixed(2)
  );
  const adjustedStress = config.stressThreshold + feedback.baselineOffset * 0.35;
  const adjustedCrisis = Math.max(adjustedStress + 5, config.crisisThreshold + feedback.baselineOffset * 0.35);

  let lastSnap = stats.update(values[0]);
  const pointMoodHistory: PointMoodSample[] = [];
  const zCutoff = 2.6 / effectiveSensitivity;

  // Replay stream online to build Welford baseline & per-point mood timeline
  for (let i = 0; i < points.length; i++) {
    const snap = i === 0 ? lastSnap : stats.update(values[i]);
    lastSnap = snap;

    const v = values[i];
    const absZ = Math.abs(snap.zScore);
    const ptAnomaly = Math.min(1, Number((absZ / (zCutoff * 1.4)).toFixed(3)));

    let ptMood: AffectiveMood = 'calm';
    if (v >= adjustedCrisis) {
      ptMood = 'crisis';
    } else if (v >= adjustedStress) {
      ptMood = 'stressed';
    } else if (config.enableAi && absZ >= zCutoff && i >= 4) {
      ptMood = 'anomaly';
    } else if (i >= config.stagnationWindow) {
      const recentSlice = values.slice(Math.max(0, i - config.stagnationWindow + 1), i + 1);
      const tol = Math.max(Math.abs(v) * config.stagnationEpsilon, 0.05);
      const allFlat = recentSlice.every((rv) => Math.abs(rv - v) <= tol);
      if (allFlat) {
        ptMood = 'sleeping';
      }
    }

    pointMoodHistory.push({
      timestamp: points[i].timestamp,
      value: Number(v.toFixed(2)),
      mood: ptMood,
      anomalyScore: ptAnomaly,
    });
  }

  const latest = values[values.length - 1];
  const drift = detectConceptDrift(values, effectiveSensitivity);
  const forecast = forecastHolt(
    points,
    config.forecastSteps,
    adjustedStress,
    adjustedCrisis
  );
  const entropy = detectStagnationEntropy(
    values,
    config.stagnationWindow,
    config.stagnationEpsilon
  );

  // Trend classification using Holt slope normalized by scale
  const scale = Math.max(lastSnap.std, Math.abs(lastSnap.mean) * 0.05, 1);
  const trend: 'rising' | 'falling' | 'stable' =
    forecast.slope > scale * 0.12
      ? 'rising'
      : forecast.slope < -scale * 0.12
        ? 'falling'
        : 'stable';

  // Composite anomaly score (0..1)
  const zNorm = Math.min(1, Math.abs(lastSnap.zScore) / (3.2 / effectiveSensitivity));
  const driftNorm = drift.driftDetected ? Math.min(1, drift.magnitude * 0.55) : Math.min(0.4, drift.magnitude * 0.35);
  const forecastNorm =
    forecast.stepsToCrisis !== null
      ? 0.85
      : forecast.stepsToStress !== null
        ? 0.55
        : 0;
  const anomalyScore = config.enableAi
    ? Number(Math.min(1, 0.5 * zNorm + 0.3 * driftNorm + 0.2 * forecastNorm).toFixed(3))
    : 0;

  // Build XAI Reasons + Mood Logits
  const reasons: XaiReason[] = [];
  const logits: Record<AffectiveMood, number> = {
    calm: 2.2,
    curious: 0.4,
    stressed: -1.2,
    crisis: -2.0,
    sleeping: -1.5,
    anomaly: -1.4,
  };

  // 1. Threshold evaluation
  if (latest >= adjustedCrisis) {
    logits.crisis += 7.5;
    logits.calm -= 3.5;
    reasons.push({
      factor: 'threshold',
      label: 'Crisis Threshold Breached',
      score: 1.0,
      detail: `Latest value (${latest.toFixed(1)}) exceeded crisis limit (${adjustedCrisis.toFixed(1)}).`,
      severity: 'critical',
    });
  } else if (latest >= adjustedStress) {
    logits.stressed += 5.5;
    logits.calm -= 2.2;
    reasons.push({
      factor: 'threshold',
      label: 'Stress Threshold Exceeded',
      score: 0.78,
      detail: `Latest value (${latest.toFixed(1)}) is above stress threshold (${adjustedStress.toFixed(1)}).`,
      severity: 'warn',
    });
  }

  // 2. Entropy / flatline evaluation
  if (entropy.isFlatline) {
    logits.sleeping += 6.2;
    logits.calm -= 2.0;
    reasons.push({
      factor: 'entropy',
      label: 'Sensor Stagnation / Flatline',
      score: 0.85,
      detail: `Shannon entropy dropped to ${entropy.shannonEntropy} bits across ${entropy.flatStreak} consecutive flat samples.`,
      severity: 'warn',
    });
  }

  // 3. AI-only signals (Z-score spike, CUSUM concept drift, Holt proactive forecast)
  if (config.enableAi) {
    if (Math.abs(lastSnap.zScore) >= zCutoff) {
      logits.anomaly += 5.8 + Math.min(2.5, Math.abs(lastSnap.zScore) - zCutoff);
      logits.calm -= 2.5;
      reasons.push({
        factor: 'zscore',
        label: 'Statistical Spike Detected',
        score: Number(zNorm.toFixed(2)),
        detail: `Online Welford Z-score reached ${lastSnap.zScore >= 0 ? '+' : ''}${lastSnap.zScore.toFixed(2)}σ vs learned mean ${lastSnap.mean.toFixed(1)}.`,
        severity: Math.abs(lastSnap.zScore) > zCutoff * 1.4 ? 'critical' : 'warn',
      });
    }

    if (drift.driftDetected) {
      if (drift.direction === 'up') {
        logits.stressed += 2.1;
        logits.curious += 2.6;
        logits.anomaly += 2.4;
      } else {
        logits.curious += 2.8;
        logits.anomaly += 1.9;
      }
      logits.calm -= 1.6;
      reasons.push({
        factor: 'drift',
        label: `Concept Drift (${drift.direction === 'up' ? 'Upward' : 'Downward'})`,
        score: Number(Math.min(1, drift.magnitude * 0.6).toFixed(2)),
        detail: `CUSUM statistic (${Math.max(drift.cusumPos, drift.cusumNeg).toFixed(1)}) crossed boundary (${drift.threshold.toFixed(1)}), indicating a regime shift.`,
        severity: 'warn',
      });
    }

    if (forecast.stepsToCrisis !== null && latest < adjustedCrisis) {
      logits.stressed += 2.8;
      logits.curious += 3.2;
      logits.calm -= 1.8;
      reasons.push({
        factor: 'forecast',
        label: 'Proactive Crisis Forecast',
        score: 0.88,
        detail: `Holt linear trend (+${forecast.slope}/step) predicts crisis breach in ~${forecast.estimatedSecondsToCrisis}s (${forecast.stepsToCrisis} steps).`,
        severity: 'critical',
      });
    } else if (forecast.stepsToStress !== null && latest < adjustedStress) {
      logits.curious += 4.2;
      logits.calm -= 1.4;
      reasons.push({
        factor: 'forecast',
        label: 'Proactive Stress Warning',
        score: 0.64,
        detail: `Holt forecast predicts stress threshold in ~${forecast.estimatedSecondsToStress}s (${forecast.stepsToStress} steps).`,
        severity: 'warn',
      });
    }

    if (feedback.normalConfirmations > 0 || feedback.anomalyConfirmations > 0) {
      reasons.push({
        factor: 'feedback',
        label: 'Human-in-the-Loop Adaptation',
        score: 0.3,
        detail: `Active learning tuned sensitivity to ${effectiveSensitivity}x (${feedback.normalConfirmations} normal, ${feedback.anomalyConfirmations} anomaly votes).`,
        severity: 'info',
      });
    }
  }

  if (reasons.length === 0) {
    reasons.push({
      factor: 'threshold',
      label: 'Homeostasis Maintained',
      score: 0.1,
      detail: `Signal (${latest.toFixed(1)}) is stable within learned normal range (${lastSnap.mean.toFixed(1)} ± ${lastSnap.std.toFixed(1)}).`,
      severity: 'info',
    });
  }

  reasons.sort((a, b) => b.score - a.score);

  // Determine winning mood with clear priority + softmax calibration
  const moodProbabilities = softmax(logits);
  let mood: AffectiveMood = 'calm';
  let bestProb = -1;
  for (const m of ALL_MOODS) {
    if (moodProbabilities[m] > bestProb) {
      bestProb = moodProbabilities[m];
      mood = m;
    }
  }

  // Ensure the final point in history reflects the full contextual mood (including forecast/drift)
  if (pointMoodHistory.length > 0) {
    pointMoodHistory[pointMoodHistory.length - 1].mood = mood;
    pointMoodHistory[pointMoodHistory.length - 1].anomalyScore = anomalyScore;
  }

  // Health vitality score (0..100)
  const healthScore = computeHealthScore(mood, anomalyScore, latest, adjustedStress, adjustedCrisis, entropy.isFlatline);

  const thoughtBubble = generateThoughtBubble(mood, latest, lastSnap.zScore, forecast, drift, entropy, config.enableAi);

  return {
    mood,
    moodProbabilities,
    healthScore,
    anomalyScore,
    zScore: Number(lastSnap.zScore.toFixed(2)),
    ewma: Number(lastSnap.ewma.toFixed(2)),
    onlineMean: Number(lastSnap.mean.toFixed(2)),
    onlineStd: Number(lastSnap.std.toFixed(2)),
    latest: Number(latest.toFixed(2)),
    min: Number(lastSnap.min.toFixed(2)),
    max: Number(lastSnap.max.toFixed(2)),
    mean: Number(lastSnap.mean.toFixed(2)),
    sampleCount: points.length,
    trend,
    forecast,
    drift,
    entropy,
    reasons,
    thoughtBubble,
    pointMoodHistory,
    effectiveSensitivity,
  };
}

function computeHealthScore(
  mood: AffectiveMood,
  anomalyScore: number,
  latest: number,
  stress: number,
  crisis: number,
  isFlatline: boolean
): number {
  let score = 96;
  if (latest >= crisis) {
    score -= 62;
  } else if (latest >= stress) {
    const ratio = (latest - stress) / Math.max(crisis - stress, 1);
    score -= 28 + ratio * 26;
  }
  score -= anomalyScore * 24;
  if (isFlatline) {
    score -= 22;
  }
  if (mood === 'curious') {
    score = Math.min(score, 78);
  }
  return Math.max(5, Math.min(100, Math.round(score)));
}

function generateThoughtBubble(
  mood: AffectiveMood,
  latest: number,
  zScore: number,
  forecast: AIAnalysis['forecast'],
  drift: AIAnalysis['drift'],
  entropy: AIAnalysis['entropy'],
  enableAi: boolean
): string {
  switch (mood) {
    case 'crisis':
      return `CRISIS! Value ${latest.toFixed(1)} breached critical threshold — immediate attention needed!`;
    case 'anomaly':
      return `Whoa! Unusual spike (${zScore >= 0 ? '+' : ''}${zScore.toFixed(1)}σ) deviates sharply from my learned baseline.`;
    case 'stressed':
      if (enableAi && forecast.estimatedSecondsToCrisis !== null) {
        return `Sweating! High load (${latest.toFixed(1)}) — AI forecasts crisis in ~${forecast.estimatedSecondsToCrisis}s.`;
      }
      return `Getting hot here (${latest.toFixed(1)}) — running above stress comfort zone.`;
    case 'sleeping':
      return `Zzz... Telemetry flatlined for ${entropy.flatStreak} ticks (entropy ${entropy.shannonEntropy} bits). Sensor asleep?`;
    case 'curious':
      if (forecast.estimatedSecondsToStress !== null) {
        return `Hmm... Rising trend (+${forecast.slope}/tick). AI predicts stress in ~${forecast.estimatedSecondsToStress}s.`;
      }
      if (drift.driftDetected) {
        return `Noticing a ${drift.direction}ward regime shift (CUSUM ${Math.max(drift.cusumPos, drift.cusumNeg)}). Watching closely...`;
      }
      return `Keeping an eye on subtle telemetry changes...`;
    case 'calm':
    default:
      return enableAi
        ? `Feeling great! Signal (${latest.toFixed(1)}) matches learned homeostasis.`
        : `All calm (${latest.toFixed(1)}). Thresholds look comfortable.`;
  }
}

function buildEmptyAnalysis(config: EngineConfig, feedback: FeedbackProfile): AIAnalysis {
  return {
    mood: 'sleeping',
    moodProbabilities: {
      calm: 0.05,
      curious: 0.05,
      stressed: 0.02,
      crisis: 0.01,
      sleeping: 0.85,
      anomaly: 0.02,
    },
    healthScore: 50,
    anomalyScore: 0,
    zScore: 0,
    ewma: 0,
    onlineMean: 0,
    onlineStd: 0,
    latest: 0,
    min: 0,
    max: 0,
    mean: 0,
    sampleCount: 0,
    trend: 'stable',
    forecast: {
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
    },
    drift: {
      cusumPos: 0,
      cusumNeg: 0,
      threshold: 4.2,
      driftDetected: false,
      direction: 'none',
      magnitude: 0,
    },
    entropy: {
      shannonEntropy: 0,
      normalizedEntropy: 0,
      flatStreak: 0,
      stagnationRatio: 0,
      isFlatline: true,
    },
    reasons: [
      {
        factor: 'entropy',
        label: 'Awaiting Data Stream',
        score: 0.5,
        detail: 'No numeric data points received from Grafana query yet.',
        severity: 'info',
      },
    ],
    thoughtBubble: 'Zzz... Waiting for telemetry data from Grafana...',
    pointMoodHistory: [],
    effectiveSensitivity: Number((config.aiSensitivity * feedback.sensitivityMultiplier).toFixed(2)),
  };
}
