export type AffectiveMood =
  | 'calm'
  | 'curious'
  | 'stressed'
  | 'crisis'
  | 'sleeping'
  | 'anomaly';

export interface DataPoint {
  timestamp: number;
  value: number;
}

export interface EngineConfig {
  stressThreshold: number;
  crisisThreshold: number;
  stagnationWindow: number;
  stagnationEpsilon: number;
  enableAi: boolean;
  aiSensitivity: number;
  forecastSteps: number;
  ewmaAlpha: number;
}

export const DEFAULT_ENGINE_CONFIG: EngineConfig = {
  stressThreshold: 70,
  crisisThreshold: 90,
  stagnationWindow: 8,
  stagnationEpsilon: 0.005,
  enableAi: true,
  aiSensitivity: 1.0,
  forecastSteps: 5,
  ewmaAlpha: 0.25,
};

export interface XaiReason {
  factor: 'threshold' | 'zscore' | 'drift' | 'forecast' | 'entropy' | 'feedback';
  label: string;
  score: number;
  detail: string;
  severity: 'info' | 'warn' | 'critical';
}

export interface ForecastResult {
  predictions: number[];
  upperBand: number[];
  lowerBand: number[];
  level: number;
  slope: number;
  residualStd: number;
  stepsToStress: number | null;
  stepsToCrisis: number | null;
  estimatedSecondsToStress: number | null;
  estimatedSecondsToCrisis: number | null;
}

export interface DriftResult {
  cusumPos: number;
  cusumNeg: number;
  threshold: number;
  driftDetected: boolean;
  direction: 'up' | 'down' | 'none';
  magnitude: number;
}

export interface EntropyResult {
  shannonEntropy: number;
  normalizedEntropy: number;
  flatStreak: number;
  stagnationRatio: number;
  isFlatline: boolean;
}

export interface FeedbackProfile {
  sensitivityMultiplier: number;
  baselineOffset: number;
  normalConfirmations: number;
  anomalyConfirmations: number;
  lastFeedbackAt: number | null;
  lastAction: 'normal' | 'anomaly' | null;
}

export const DEFAULT_FEEDBACK_PROFILE: FeedbackProfile = {
  sensitivityMultiplier: 1.0,
  baselineOffset: 0,
  normalConfirmations: 0,
  anomalyConfirmations: 0,
  lastFeedbackAt: null,
  lastAction: null,
};

export interface PointMoodSample {
  timestamp: number;
  value: number;
  mood: AffectiveMood;
  anomalyScore: number;
}

export interface AIAnalysis {
  mood: AffectiveMood;
  moodProbabilities: Record<AffectiveMood, number>;
  healthScore: number;
  anomalyScore: number;
  zScore: number;
  ewma: number;
  onlineMean: number;
  onlineStd: number;
  latest: number;
  min: number;
  max: number;
  mean: number;
  sampleCount: number;
  trend: 'rising' | 'falling' | 'stable';
  forecast: ForecastResult;
  drift: DriftResult;
  entropy: EntropyResult;
  reasons: XaiReason[];
  thoughtBubble: string;
  pointMoodHistory: PointMoodSample[];
  effectiveSensitivity: number;
}
