export interface OnlineStatsSnapshot {
  count: number;
  mean: number;
  variance: number;
  std: number;
  ewma: number;
  zScore: number;
  min: number;
  max: number;
}

/**
 * Numerically stable Welford online mean/variance + Exponentially Weighted Moving Average.
 * Runs in O(1) memory and O(1) per incoming telemetry tick.
 */
export class WelfordOnlineStats {
  private count = 0;
  private mean = 0;
  private m2 = 0;
  private ewma = 0;
  private min = Infinity;
  private max = -Infinity;
  private readonly alpha: number;

  constructor(alpha = 0.25) {
    this.alpha = Math.min(Math.max(alpha, 0.05), 0.9);
  }

  public update(value: number): OnlineStatsSnapshot {
    const prevMean = this.mean;
    const prevStd = this.getStd();

    this.count += 1;
    if (this.count === 1) {
      this.mean = value;
      this.ewma = value;
      this.min = value;
      this.max = value;
      return {
        count: 1,
        mean: value,
        variance: 0,
        std: 0,
        ewma: value,
        zScore: 0,
        min: value,
        max: value,
      };
    }

    const delta = value - this.mean;
    this.mean += delta / this.count;
    const delta2 = value - this.mean;
    this.m2 += delta * delta2;
    this.ewma = this.alpha * value + (1 - this.alpha) * this.ewma;

    if (value < this.min) {
      this.min = value;
    }
    if (value > this.max) {
      this.max = value;
    }

    // Score new value against the prior baseline so a sudden spike doesn't mask itself.
    const effectiveStd = Math.max(prevStd, Math.abs(prevMean) * 0.02, 0.5);
    const zScore = this.count >= 4 ? (value - prevMean) / effectiveStd : 0;

    return {
      count: this.count,
      mean: this.mean,
      variance: this.getVariance(),
      std: this.getStd(),
      ewma: this.ewma,
      zScore,
      min: this.min,
      max: this.max,
    };
  }

  public getVariance(): number {
    return this.count > 1 ? this.m2 / (this.count - 1) : 0;
  }

  public getStd(): number {
    return Math.sqrt(Math.max(this.getVariance(), 0));
  }
}
