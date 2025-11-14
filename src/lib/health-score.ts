import { SleepData, MovementData, HeartRateData } from '@/types/ultrahuman';

export interface HealthScore {
  overall: number;
  breakdown: {
    sleep: { score: number; weight: number; status: 'excellent' | 'good' | 'fair' | 'poor' };
    recovery: { score: number; weight: number; status: 'excellent' | 'good' | 'fair' | 'poor' };
    activity: { score: number; weight: number; status: 'excellent' | 'good' | 'fair' | 'poor' };
    readiness: { score: number; weight: number; status: 'excellent' | 'good' | 'fair' | 'poor' };
  };
  trend: 'improving' | 'stable' | 'declining';
  insights: string[];
  recommendations: string[];
}

export interface HealthTrend {
  direction: 'up' | 'down' | 'stable';
  percentage: number;
  significance: 'major' | 'moderate' | 'minor';
}

export class HealthScoreCalculator {
  // Optimal ranges based on research and UltraHuman benchmarks
  private static readonly OPTIMAL_RANGES = {
    // Sleep metrics
    sleepDuration: { min: 420, max: 540 }, // 7-9 hours in minutes
    sleepEfficiency: { min: 85, max: 95 }, // percentage
    deepSleep: { min: 80, max: 120 }, // minutes
    remSleep: { min: 90, max: 120 }, // minutes

    // Recovery metrics
    hrv: { min: 30, max: 100 }, // ms (varies by age/fitness)
    restingHR: { min: 50, max: 70 }, // bpm
    recoveryIndex: { min: 70, max: 95 }, // percentage

    // Activity metrics
    steps: { min: 8000, max: 15000 }, // daily steps
    activeMinutes: { min: 30, max: 120 }, // minutes
    vo2Max: { min: 35, max: 60 }, // ml/kg/min

    // Temperature (Fahrenheit)
    temperature: { min: 96, max: 99 }, // °F
  };

  /**
   * Calculate comprehensive health score from all available metrics
   */
  static calculateDailyHealthScore(
    sleep: SleepData,
    movement: MovementData,
    heartRate: HeartRateData,
    previousScores?: HealthScore[]
  ): HealthScore {
    // Calculate individual component scores
    const sleepScore = this.calculateSleepScore(sleep);
    const recoveryScore = this.calculateRecoveryScore(sleep, heartRate);
    const activityScore = this.calculateActivityScore(movement);
    const readinessScore = this.calculateReadinessScore(sleep, heartRate);

    // Debug logging to see what's causing high scores
    console.log('Health score calculation debug:', {
      sleepScore: { score: sleepScore.score, status: sleepScore.status },
      recoveryScore: { score: recoveryScore.score, status: recoveryScore.status },
      activityScore: { score: activityScore.score, status: activityScore.status },
      readinessScore: { score: readinessScore.score, status: readinessScore.status },
      inputData: {
        sleep: { duration: sleep.sleepDuration, efficiency: sleep.sleepEfficiency, hrv: sleep.hrv },
        movement: { steps: movement.steps, activeMinutes: movement.activeMinutes },
        heartRate: { restingHR: heartRate.restingHeartRate, hrv: heartRate.hrv }
      }
    });

    // Weighted combination (adjustable based on goals)
    const weights = {
      sleep: 0.3,     // 30% - Foundation of health
      recovery: 0.25, // 25% - Critical for performance
      activity: 0.25, // 25% - Physical fitness
      readiness: 0.2  // 20% - Overall preparedness
    };

    const overall = Math.max(0, Math.min(100, Math.round(
      sleepScore.score * weights.sleep +
      recoveryScore.score * weights.recovery +
      activityScore.score * weights.activity +
      readinessScore.score * weights.readiness
    )));

    // Calculate trend
    const trend = this.calculateTrend(overall, previousScores);

    // Generate insights and recommendations
    const insights = this.generateInsights(sleepScore, recoveryScore, activityScore, readinessScore);
    const recommendations = this.generateRecommendations(sleepScore, recoveryScore, activityScore, readinessScore);

    return {
      overall,
      breakdown: {
        sleep: { ...sleepScore, weight: weights.sleep },
        recovery: { ...recoveryScore, weight: weights.recovery },
        activity: { ...activityScore, weight: weights.activity },
        readiness: { ...readinessScore, weight: weights.readiness }
      },
      trend,
      insights,
      recommendations
    };
  }

  /**
   * Calculate sleep quality score (0-100)
   */
  private static calculateSleepScore(sleep: SleepData): { score: number; status: 'excellent' | 'good' | 'fair' | 'poor' } {
    let score = 0;
    let factors = 0;

    // Sleep duration (40% weight)
    if (sleep.sleepDuration > 0) {
      const durationScore = this.normalizeToRange(sleep.sleepDuration, this.OPTIMAL_RANGES.sleepDuration);
      score += durationScore * 0.4;
      factors += 0.4;
    }

    // Sleep efficiency (30% weight)
    if (sleep.sleepEfficiency > 0) {
      const efficiencyScore = this.normalizeToRange(sleep.sleepEfficiency, this.OPTIMAL_RANGES.sleepEfficiency);
      score += efficiencyScore * 0.3;
      factors += 0.3;
    }

    // Deep sleep (20% weight)
    if (sleep.deepSleep > 0) {
      const deepScore = this.normalizeToRange(sleep.deepSleep, this.OPTIMAL_RANGES.deepSleep);
      score += deepScore * 0.2;
      factors += 0.2;
    }

    // REM sleep (10% weight)
    if (sleep.remSleep > 0) {
      const remScore = this.normalizeToRange(sleep.remSleep, this.OPTIMAL_RANGES.remSleep);
      score += remScore * 0.1;
      factors += 0.1;
    }

    const finalScore = factors > 0 ? Math.round(score / factors) : 0;

    return {
      score: finalScore,
      status: this.getScoreStatus(finalScore)
    };
  }

  /**
   * Calculate recovery score based on HRV, resting HR, and recovery metrics
   */
  private static calculateRecoveryScore(sleep: SleepData, heartRate: HeartRateData): { score: number; status: 'excellent' | 'good' | 'fair' | 'poor' } {
    let score = 0;
    let factors = 0;

    // HRV (40% weight) - Higher is better
    if (heartRate.hrv > 0) {
      const hrvScore = this.normalizeToRange(heartRate.hrv, this.OPTIMAL_RANGES.hrv);
      score += hrvScore * 0.4;
      factors += 0.4;
    }

    // Resting Heart Rate (30% weight) - Lower is better
    if (heartRate.restingHeartRate > 0) {
      const rhrScore = this.normalizeToRange(heartRate.restingHeartRate, this.OPTIMAL_RANGES.restingHR, true);
      score += rhrScore * 0.3;
      factors += 0.3;
    }

    // Recovery Index (20% weight)
    if (sleep.recoveryIndex > 0) {
      const recoveryScore = this.normalizeToRange(sleep.recoveryIndex, this.OPTIMAL_RANGES.recoveryIndex);
      score += recoveryScore * 0.2;
      factors += 0.2;
    }

    // Temperature variability (10% weight) - Stable is better
    if (sleep.temperature > 0) {
      const tempScore = this.normalizeToRange(sleep.temperature, this.OPTIMAL_RANGES.temperature);
      score += tempScore * 0.1;
      factors += 0.1;
    }

    const finalScore = factors > 0 ? Math.round(score / factors) : 0;

    return {
      score: finalScore,
      status: this.getScoreStatus(finalScore)
    };
  }

  /**
   * Calculate activity score based on movement metrics
   */
  private static calculateActivityScore(movement: MovementData): { score: number; status: 'excellent' | 'good' | 'fair' | 'poor' } {
    let score = 0;
    let factors = 0;

    // Steps (40% weight)
    if (movement.steps > 0) {
      const stepsScore = this.normalizeToRange(movement.steps, this.OPTIMAL_RANGES.steps);
      score += stepsScore * 0.4;
      factors += 0.4;
    }

    // Active minutes (30% weight)
    if (movement.activeMinutes > 0) {
      const activeScore = this.normalizeToRange(movement.activeMinutes, this.OPTIMAL_RANGES.activeMinutes);
      score += activeScore * 0.3;
      factors += 0.3;
    }

    // VO2 Max (20% weight)
    if (movement.vo2Max && movement.vo2Max > 0) {
      const vo2Score = this.normalizeToRange(movement.vo2Max, this.OPTIMAL_RANGES.vo2Max);
      score += vo2Score * 0.2;
      factors += 0.2;
    }

    // Calories burned (10% weight) - relative to steps
    if (movement.calories > 0 && movement.steps > 0) {
      const caloriesPerStep = movement.calories / movement.steps;
      const expectedCaloriesPerStep = 0.04; // baseline
      const calorieScore = Math.min(100, (caloriesPerStep / expectedCaloriesPerStep) * 100);
      score += calorieScore * 0.1;
      factors += 0.1;
    }

    const finalScore = factors > 0 ? Math.round(score / factors) : 0;

    return {
      score: finalScore,
      status: this.getScoreStatus(finalScore)
    };
  }

  /**
   * Calculate readiness score - how prepared you are for the day
   */
  private static calculateReadinessScore(sleep: SleepData, heartRate: HeartRateData): { score: number; status: 'excellent' | 'good' | 'fair' | 'poor' } {
    let score = 0;
    let factors = 0;

    // Sleep quality impact on readiness (50% weight)
    const sleepReadiness = (sleep.sleepEfficiency || 0) + (sleep.sleepDuration > 420 ? 20 : 0);
    if (sleepReadiness > 0) {
      score += Math.min(100, sleepReadiness) * 0.5;
      factors += 0.5;
    }

    // HRV readiness (30% weight)
    if (heartRate.hrv > 0) {
      const hrvReadiness = this.normalizeToRange(heartRate.hrv, this.OPTIMAL_RANGES.hrv);
      score += hrvReadiness * 0.3;
      factors += 0.3;
    }

    // Recovery index (20% weight)
    if (sleep.recoveryIndex > 0) {
      score += sleep.recoveryIndex * 0.2;
      factors += 0.2;
    }

    const finalScore = factors > 0 ? Math.round(score / factors) : 0;

    return {
      score: finalScore,
      status: this.getScoreStatus(finalScore)
    };
  }

  /**
   * Normalize a value to 0-100 score based on optimal range
   */
  private static normalizeToRange(value: number, range: { min: number; max: number }, inverse = false): number {
    // Ensure input value is valid
    if (!isFinite(value) || value < 0) return 0;

    let result: number;

    if (inverse) {
      // For metrics where lower is better (like resting HR)
      if (value <= range.min) result = 100;
      else if (value >= range.max) result = 0;
      else result = Math.round(100 - ((value - range.min) / (range.max - range.min)) * 100);
    } else {
      // For metrics where higher is better or within range is optimal
      if (value >= range.min && value <= range.max) result = 100;
      else if (value < range.min) result = Math.round((value / range.min) * 100);
      else if (value > range.max) result = Math.round(100 - ((value - range.max) / range.max) * 50); // Gentle penalty for excess
      else result = 0;
    }

    // Ensure result is always between 0 and 100
    return Math.max(0, Math.min(100, result));
  }

  /**
   * Convert numeric score to status
   */
  private static getScoreStatus(score: number): 'excellent' | 'good' | 'fair' | 'poor' {
    if (score >= 85) return 'excellent';
    if (score >= 70) return 'good';
    if (score >= 50) return 'fair';
    return 'poor';
  }

  /**
   * Calculate trend based on historical scores
   */
  private static calculateTrend(currentScore: number, previousScores?: HealthScore[]): 'improving' | 'stable' | 'declining' {
    if (!previousScores || previousScores.length === 0) return 'stable';

    const recentScores = previousScores.slice(-7); // Last 7 days
    const avgPrevious = recentScores.reduce((sum, s) => sum + s.overall, 0) / recentScores.length;

    const difference = currentScore - avgPrevious;

    if (difference >= 5) return 'improving';
    if (difference <= -5) return 'declining';
    return 'stable';
  }

  /**
   * Generate personalized insights based on scores
   */
  private static generateInsights(sleep: any, recovery: any, activity: any, readiness: any): string[] {
    const insights: string[] = [];

    // Sleep insights
    if (sleep.status === 'excellent') {
      insights.push('🌟 Outstanding sleep quality! Your recovery is optimized.');
    } else if (sleep.status === 'poor') {
      insights.push('😴 Sleep quality needs attention. Consider improving sleep hygiene.');
    }

    // Recovery insights
    if (recovery.status === 'excellent') {
      insights.push('💪 Excellent recovery metrics. You\'re ready for intense activity.');
    } else if (recovery.status === 'poor') {
      insights.push('⚠️ Recovery indicators suggest you need more rest.');
    }

    // Activity insights
    if (activity.status === 'excellent') {
      insights.push('🏃‍♂️ Great activity levels! Keep up the momentum.');
    } else if (activity.status === 'poor') {
      insights.push('📈 Low activity detected. Consider increasing movement throughout the day.');
    }

    // Readiness insights
    if (readiness.status === 'poor') {
      insights.push('🔋 Low readiness score. Focus on recovery today.');
    }

    return insights;
  }

  /**
   * Generate actionable recommendations
   */
  private static generateRecommendations(sleep: any, recovery: any, activity: any, readiness: any): string[] {
    const recommendations: string[] = [];

    // Sleep recommendations
    if (sleep.status === 'fair' || sleep.status === 'poor') {
      recommendations.push('Go to bed 30 minutes earlier tonight');
      recommendations.push('Keep your bedroom cool (65-68°F) for better sleep');
    }

    // Recovery recommendations
    if (recovery.status === 'fair' || recovery.status === 'poor') {
      recommendations.push('Try 10 minutes of deep breathing or meditation');
      recommendations.push('Consider a lighter workout today');
    }

    // Activity recommendations
    if (activity.status === 'fair' || activity.status === 'poor') {
      recommendations.push('Take a 10-minute walk every 2 hours');
      recommendations.push('Aim for 10,000 steps today');
    }

    // Readiness recommendations
    if (readiness.status === 'poor') {
      recommendations.push('Prioritize recovery activities today');
      recommendations.push('Stay hydrated and eat nutritious meals');
    }

    return recommendations;
  }
}

/**
 * Calculate weekly health trend
 */
export function calculateWeeklyTrend(scores: HealthScore[]): HealthTrend {
  if (scores.length < 2) {
    return { direction: 'stable', percentage: 0, significance: 'minor' };
  }

  const recent = scores.slice(-3).reduce((sum, s) => sum + s.overall, 0) / Math.min(3, scores.length);
  const previous = scores.slice(-7, -3).reduce((sum, s) => sum + s.overall, 0) / Math.min(4, scores.length - 3);

  const change = ((recent - previous) / previous) * 100;
  const absChange = Math.abs(change);

  return {
    direction: change > 2 ? 'up' : change < -2 ? 'down' : 'stable',
    percentage: Math.round(absChange),
    significance: absChange > 10 ? 'major' : absChange > 5 ? 'moderate' : 'minor'
  };
}