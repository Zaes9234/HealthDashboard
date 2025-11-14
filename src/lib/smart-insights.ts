import { SleepData, MovementData, HeartRateData, GlucoseData } from '@/types/ultrahuman';
import { HealthScore } from './health-score';

export interface SmartInsight {
  id: string;
  type: 'alert' | 'recommendation' | 'achievement' | 'pattern' | 'prediction';
  severity: 'high' | 'medium' | 'low';
  title: string;
  description: string;
  actionable: boolean;
  actions?: string[];
  confidence: number; // 0-100
  category: 'sleep' | 'recovery' | 'activity' | 'health' | 'performance';
  timeframe: 'immediate' | 'today' | 'this_week' | 'long_term';
  dataPoints: string[]; // What data supported this insight
}

export interface PersonalizedRecommendation {
  id: string;
  priority: 'high' | 'medium' | 'low';
  title: string;
  description: string;
  expectedBenefit: string;
  timeToSeeResults: string;
  difficulty: 'easy' | 'moderate' | 'challenging';
  category: 'sleep' | 'recovery' | 'activity' | 'nutrition' | 'stress';
  specificActions: {
    action: string;
    timing: string;
    frequency: string;
  }[];
}

export class SmartInsightsEngine {
  private static readonly PATTERNS = {
    // HRV patterns
    LOW_HRV_THRESHOLD: 30,
    HIGH_HRV_THRESHOLD: 70,
    HRV_DECLINE_THRESHOLD: 15, // % decline

    // Sleep patterns
    OPTIMAL_SLEEP_MIN: 420, // 7 hours
    OPTIMAL_SLEEP_MAX: 540, // 9 hours
    SLEEP_EFFICIENCY_THRESHOLD: 85,

    // Activity patterns
    SEDENTARY_THRESHOLD: 5000, // steps
    ACTIVE_THRESHOLD: 10000, // steps

    // Recovery patterns
    RECOVERY_POOR_THRESHOLD: 50,
    RECOVERY_EXCELLENT_THRESHOLD: 85,
  };

  /**
   * Generate comprehensive smart insights from health data
   */
  static generateInsights(
    sleepData: SleepData[],
    movementData: MovementData[],
    heartRateData: HeartRateData[],
    glucoseData: GlucoseData[],
    healthScores: HealthScore[]
  ): SmartInsight[] {
    const insights: SmartInsight[] = [];

    // Pattern Recognition Insights
    insights.push(...this.detectSleepPatterns(sleepData));
    insights.push(...this.detectRecoveryPatterns(heartRateData, sleepData));
    insights.push(...this.detectActivityPatterns(movementData));
    insights.push(...this.detectHealthTrends(healthScores));

    // Correlation Insights
    insights.push(...this.detectCorrelations(sleepData, heartRateData, movementData));

    // Predictive Insights
    insights.push(...this.generatePredictiveInsights(sleepData, heartRateData, movementData));

    // Achievement Recognition
    insights.push(...this.recognizeAchievements(sleepData, movementData, heartRateData));

    // Sort by priority and confidence
    return insights.sort((a, b) => {
      const severityWeight = { high: 3, medium: 2, low: 1 };
      return (severityWeight[b.severity] * b.confidence) - (severityWeight[a.severity] * a.confidence);
    });
  }

  /**
   * Generate personalized recommendations
   */
  static generateRecommendations(
    sleepData: SleepData[],
    movementData: MovementData[],
    heartRateData: HeartRateData[],
    healthScores: HealthScore[]
  ): PersonalizedRecommendation[] {
    const recommendations: PersonalizedRecommendation[] = [];

    // Analyze recent trends
    const recentSleep = sleepData.slice(-7); // Last 7 days
    const recentMovement = movementData.slice(-7);
    const recentHR = heartRateData.slice(-7);
    const recentScores = healthScores.slice(-7);

    // Sleep Optimization
    recommendations.push(...this.generateSleepRecommendations(recentSleep));

    // Recovery Optimization
    recommendations.push(...this.generateRecoveryRecommendations(recentHR, recentSleep));

    // Activity Optimization
    recommendations.push(...this.generateActivityRecommendations(recentMovement));

    // Performance Optimization
    recommendations.push(...this.generatePerformanceRecommendations(recentScores));

    return recommendations.sort((a, b) => {
      const priorityWeight = { high: 3, medium: 2, low: 1 };
      return priorityWeight[b.priority] - priorityWeight[a.priority];
    });
  }

  /**
   * Detect sleep patterns and anomalies
   */
  private static detectSleepPatterns(sleepData: SleepData[]): SmartInsight[] {
    const insights: SmartInsight[] = [];
    const recent = sleepData.slice(-7);

    if (recent.length < 3) return insights;

    // Sleep duration consistency
    const avgDuration = recent.reduce((sum, s) => sum + s.sleepDuration, 0) / recent.length;
    const durationVariance = recent.reduce((sum, s) => sum + Math.abs(s.sleepDuration - avgDuration), 0) / recent.length;

    if (durationVariance > 60) { // More than 1 hour variance
      insights.push({
        id: 'sleep-inconsistent-duration',
        type: 'alert',
        severity: 'medium',
        title: 'Inconsistent Sleep Schedule',
        description: `Your sleep duration varies by ${Math.round(durationVariance)} minutes on average. Consistent sleep timing improves recovery.`,
        actionable: true,
        actions: ['Set a consistent bedtime', 'Create a wind-down routine', 'Use sleep tracking reminders'],
        confidence: 85,
        category: 'sleep',
        timeframe: 'this_week',
        dataPoints: ['Sleep duration variance']
      });
    }

    // Sleep quality trends
    const avgEfficiency = recent.reduce((sum, s) => sum + s.sleepEfficiency, 0) / recent.length;
    if (avgEfficiency < this.PATTERNS.SLEEP_EFFICIENCY_THRESHOLD) {
      insights.push({
        id: 'sleep-poor-efficiency',
        type: 'recommendation',
        severity: 'high',
        title: 'Sleep Efficiency Below Optimal',
        description: `Your sleep efficiency is ${avgEfficiency.toFixed(1)}%. Target is 85%+ for restorative sleep.`,
        actionable: true,
        actions: ['Optimize sleep environment', 'Limit screen time before bed', 'Consider sleep hygiene improvements'],
        confidence: 90,
        category: 'sleep',
        timeframe: 'immediate',
        dataPoints: ['Sleep efficiency']
      });
    }

    return insights;
  }

  /**
   * Detect recovery patterns
   */
  private static detectRecoveryPatterns(heartRateData: HeartRateData[], sleepData: SleepData[]): SmartInsight[] {
    const insights: SmartInsight[] = [];
    const recent = heartRateData.slice(-7);

    if (recent.length < 3) return insights;

    // HRV trend analysis
    const hrvValues = recent.filter(hr => hr.hrv > 0).map(hr => hr.hrv);
    if (hrvValues.length >= 3) {
      const trend = this.calculateTrend(hrvValues);

      if (trend.direction === 'declining' && trend.magnitude > this.PATTERNS.HRV_DECLINE_THRESHOLD) {
        insights.push({
          id: 'hrv-declining',
          type: 'alert',
          severity: 'high',
          title: 'Heart Rate Variability Declining',
          description: `Your HRV has decreased by ${trend.magnitude.toFixed(1)}% over the past week. This may indicate increased stress or inadequate recovery.`,
          actionable: true,
          actions: ['Prioritize stress reduction', 'Ensure adequate sleep', 'Consider lighter training load'],
          confidence: 88,
          category: 'recovery',
          timeframe: 'immediate',
          dataPoints: ['HRV trend']
        });
      }
    }

    // Resting heart rate analysis
    const rhrValues = recent.filter(hr => hr.restingHeartRate > 0).map(hr => hr.restingHeartRate);
    if (rhrValues.length >= 3) {
      const avgRHR = rhrValues.reduce((sum, r) => sum + r, 0) / rhrValues.length;
      const recentRHR = rhrValues.slice(-3).reduce((sum, r) => sum + r, 0) / 3;

      if (recentRHR > avgRHR + 5) {
        insights.push({
          id: 'rhr-elevated',
          type: 'alert',
          severity: 'medium',
          title: 'Elevated Resting Heart Rate',
          description: `Your resting heart rate is ${(recentRHR - avgRHR).toFixed(1)} bpm higher than usual. This may indicate stress, overtraining, or illness.`,
          actionable: true,
          actions: ['Monitor for symptoms', 'Reduce training intensity', 'Focus on hydration and rest'],
          confidence: 82,
          category: 'recovery',
          timeframe: 'today',
          dataPoints: ['Resting heart rate elevation']
        });
      }
    }

    return insights;
  }

  /**
   * Detect activity patterns
   */
  private static detectActivityPatterns(movementData: MovementData[]): SmartInsight[] {
    const insights: SmartInsight[] = [];
    const recent = movementData.slice(-7);

    if (recent.length < 3) return insights;

    // Sedentary behavior detection
    const lowActivityDays = recent.filter(m => m.steps < this.PATTERNS.SEDENTARY_THRESHOLD).length;
    if (lowActivityDays >= 3) {
      insights.push({
        id: 'activity-sedentary',
        type: 'recommendation',
        severity: 'medium',
        title: 'Low Activity Levels Detected',
        description: `You've had ${lowActivityDays} days with low activity this week. Regular movement improves health and recovery.`,
        actionable: true,
        actions: ['Take walking breaks every hour', 'Set daily step goals', 'Try active commuting'],
        confidence: 85,
        category: 'activity',
        timeframe: 'immediate',
        dataPoints: ['Daily step counts']
      });
    }

    // Activity consistency
    const stepCounts = recent.map(m => m.steps);
    const avgSteps = stepCounts.reduce((sum, s) => sum + s, 0) / stepCounts.length;
    const variance = stepCounts.reduce((sum, s) => sum + Math.abs(s - avgSteps), 0) / stepCounts.length;

    if (variance > avgSteps * 0.4) { // High variance
      insights.push({
        id: 'activity-inconsistent',
        type: 'pattern',
        severity: 'low',
        title: 'Inconsistent Activity Levels',
        description: 'Your daily activity varies significantly. More consistent movement can improve overall health.',
        actionable: true,
        actions: ['Set minimum daily activity goals', 'Schedule regular exercise times'],
        confidence: 75,
        category: 'activity',
        timeframe: 'this_week',
        dataPoints: ['Activity variance']
      });
    }

    return insights;
  }

  /**
   * Detect health score trends
   */
  private static detectHealthTrends(healthScores: HealthScore[]): SmartInsight[] {
    const insights: SmartInsight[] = [];

    if (healthScores.length < 5) return insights;

    const recent = healthScores.slice(-7);
    const scores = recent.map(hs => hs.overall);
    const trend = this.calculateTrend(scores);

    if (trend.direction === 'improving' && trend.magnitude > 10) {
      insights.push({
        id: 'health-improving',
        type: 'achievement',
        severity: 'low',
        title: 'Health Score Improving',
        description: `Great progress! Your health score has improved by ${trend.magnitude.toFixed(1)}% this week.`,
        actionable: false,
        confidence: 90,
        category: 'health',
        timeframe: 'this_week',
        dataPoints: ['Health score trend']
      });
    } else if (trend.direction === 'declining' && trend.magnitude > 10) {
      insights.push({
        id: 'health-declining',
        type: 'alert',
        severity: 'medium',
        title: 'Health Score Declining',
        description: `Your health score has decreased by ${trend.magnitude.toFixed(1)}% this week. Consider focusing on recovery.`,
        actionable: true,
        actions: ['Review sleep quality', 'Assess stress levels', 'Consider medical consultation if persistent'],
        confidence: 85,
        category: 'health',
        timeframe: 'immediate',
        dataPoints: ['Health score decline']
      });
    }

    return insights;
  }

  /**
   * Detect correlations between different metrics
   */
  private static detectCorrelations(
    sleepData: SleepData[],
    heartRateData: HeartRateData[],
    movementData: MovementData[]
  ): SmartInsight[] {
    const insights: SmartInsight[] = [];

    // Sleep vs HRV correlation
    const sleepHRVPairs = sleepData.slice(-14).map((sleep, i) => ({
      sleep: sleep.sleepDuration,
      hrv: heartRateData[i]?.hrv || 0
    })).filter(pair => pair.hrv > 0);

    if (sleepHRVPairs.length >= 7) {
      const correlation = this.calculateCorrelation(
        sleepHRVPairs.map(p => p.sleep),
        sleepHRVPairs.map(p => p.hrv)
      );

      if (correlation > 0.6) {
        insights.push({
          id: 'sleep-hrv-correlation',
          type: 'pattern',
          severity: 'low',
          title: 'Sleep Strongly Affects Your Recovery',
          description: `Your HRV is strongly correlated with sleep duration (${(correlation * 100).toFixed(0)}% correlation). Prioritizing sleep will boost recovery.`,
          actionable: true,
          actions: ['Maintain consistent 7-9 hour sleep schedule', 'Optimize sleep environment'],
          confidence: Math.round(Math.abs(correlation) * 100),
          category: 'recovery',
          timeframe: 'long_term',
          dataPoints: ['Sleep duration', 'HRV correlation']
        });
      }
    }

    return insights;
  }

  /**
   * Generate predictive insights
   */
  private static generatePredictiveInsights(
    sleepData: SleepData[],
    heartRateData: HeartRateData[],
    movementData: MovementData[]
  ): SmartInsight[] {
    const insights: SmartInsight[] = [];

    // Predict recovery based on recent patterns
    const recentHRV = heartRateData.slice(-3).filter(hr => hr.hrv > 0).map(hr => hr.hrv);
    const recentSleep = sleepData.slice(-3).map(s => s.sleepDuration);

    if (recentHRV.length >= 2 && recentSleep.length >= 2) {
      const avgHRV = recentHRV.reduce((sum, h) => sum + h, 0) / recentHRV.length;
      const avgSleep = recentSleep.reduce((sum, s) => sum + s, 0) / recentSleep.length;

      if (avgHRV < this.PATTERNS.LOW_HRV_THRESHOLD && avgSleep < this.PATTERNS.OPTIMAL_SLEEP_MIN) {
        insights.push({
          id: 'recovery-prediction',
          type: 'prediction',
          severity: 'high',
          title: 'Poor Recovery Predicted',
          description: 'Based on recent sleep and HRV patterns, your recovery may be compromised. Consider prioritizing rest.',
          actionable: true,
          actions: ['Aim for 8+ hours of sleep tonight', 'Reduce training intensity', 'Practice stress management'],
          confidence: 78,
          category: 'recovery',
          timeframe: 'today',
          dataPoints: ['HRV trend', 'Sleep duration']
        });
      }
    }

    return insights;
  }

  /**
   * Recognize achievements and positive patterns
   */
  private static recognizeAchievements(
    sleepData: SleepData[],
    movementData: MovementData[],
    heartRateData: HeartRateData[]
  ): SmartInsight[] {
    const insights: SmartInsight[] = [];
    const recent = movementData.slice(-7);

    // Consistent high activity
    const highActivityDays = recent.filter(m => m.steps >= this.PATTERNS.ACTIVE_THRESHOLD).length;
    if (highActivityDays >= 5) {
      insights.push({
        id: 'activity-achievement',
        type: 'achievement',
        severity: 'low',
        title: 'Excellent Activity Week!',
        description: `You've maintained high activity levels for ${highActivityDays} days this week. Great consistency!`,
        actionable: false,
        confidence: 95,
        category: 'activity',
        timeframe: 'this_week',
        dataPoints: ['Daily step consistency']
      });
    }

    // Sleep consistency achievement
    const recentSleep = sleepData.slice(-7);
    const consistentSleep = recentSleep.filter(s =>
      s.sleepDuration >= this.PATTERNS.OPTIMAL_SLEEP_MIN &&
      s.sleepDuration <= this.PATTERNS.OPTIMAL_SLEEP_MAX
    ).length;

    if (consistentSleep >= 6) {
      insights.push({
        id: 'sleep-achievement',
        type: 'achievement',
        severity: 'low',
        title: 'Outstanding Sleep Consistency!',
        description: `You've maintained optimal sleep duration for ${consistentSleep} nights this week.`,
        actionable: false,
        confidence: 95,
        category: 'sleep',
        timeframe: 'this_week',
        dataPoints: ['Sleep duration consistency']
      });
    }

    return insights;
  }

  /**
   * Generate sleep-specific recommendations
   */
  private static generateSleepRecommendations(sleepData: SleepData[]): PersonalizedRecommendation[] {
    const recommendations: PersonalizedRecommendation[] = [];

    const avgDuration = sleepData.reduce((sum, s) => sum + s.sleepDuration, 0) / sleepData.length;
    const avgEfficiency = sleepData.reduce((sum, s) => sum + s.sleepEfficiency, 0) / sleepData.length;

    if (avgDuration < this.PATTERNS.OPTIMAL_SLEEP_MIN) {
      recommendations.push({
        id: 'increase-sleep-duration',
        priority: 'high',
        title: 'Increase Sleep Duration',
        description: 'You\'re averaging less than 7 hours of sleep. Increasing to 7-9 hours can significantly improve recovery and performance.',
        expectedBenefit: 'Improved recovery, better mood, enhanced cognitive function',
        timeToSeeResults: '3-7 days',
        difficulty: 'moderate',
        category: 'sleep',
        specificActions: [
          { action: 'Set a consistent bedtime', timing: 'Every evening', frequency: 'Daily' },
          { action: 'Create a wind-down routine', timing: '1 hour before bed', frequency: 'Daily' },
          { action: 'Limit screen time', timing: '2 hours before bed', frequency: 'Daily' }
        ]
      });
    }

    if (avgEfficiency < 85) {
      recommendations.push({
        id: 'improve-sleep-quality',
        priority: 'medium',
        title: 'Optimize Sleep Environment',
        description: 'Your sleep efficiency suggests room for improvement in sleep quality.',
        expectedBenefit: 'More restorative sleep, better morning alertness',
        timeToSeeResults: '1-2 weeks',
        difficulty: 'easy',
        category: 'sleep',
        specificActions: [
          { action: 'Keep bedroom cool (65-68°F)', timing: 'Before bed', frequency: 'Daily' },
          { action: 'Use blackout curtains or eye mask', timing: 'During sleep', frequency: 'Daily' },
          { action: 'Minimize noise with earplugs or white noise', timing: 'During sleep', frequency: 'Daily' }
        ]
      });
    }

    return recommendations;
  }

  /**
   * Generate recovery-specific recommendations
   */
  private static generateRecoveryRecommendations(
    heartRateData: HeartRateData[],
    sleepData: SleepData[]
  ): PersonalizedRecommendation[] {
    const recommendations: PersonalizedRecommendation[] = [];

    const avgHRV = heartRateData.filter(hr => hr.hrv > 0).reduce((sum, hr) => sum + hr.hrv, 0) / heartRateData.length;

    if (avgHRV < this.PATTERNS.LOW_HRV_THRESHOLD) {
      recommendations.push({
        id: 'improve-hrv',
        priority: 'high',
        title: 'Boost Heart Rate Variability',
        description: 'Your HRV indicates your nervous system may be under stress. Improving HRV enhances recovery capacity.',
        expectedBenefit: 'Better stress resilience, improved recovery, enhanced performance',
        timeToSeeResults: '2-4 weeks',
        difficulty: 'moderate',
        category: 'recovery',
        specificActions: [
          { action: 'Practice deep breathing exercises', timing: 'Morning and evening', frequency: '2x daily' },
          { action: 'Try meditation or mindfulness', timing: 'Any time', frequency: '10-20 minutes daily' },
          { action: 'Ensure adequate magnesium intake', timing: 'With dinner', frequency: 'Daily' }
        ]
      });
    }

    return recommendations;
  }

  /**
   * Generate activity-specific recommendations
   */
  private static generateActivityRecommendations(movementData: MovementData[]): PersonalizedRecommendation[] {
    const recommendations: PersonalizedRecommendation[] = [];

    const avgSteps = movementData.reduce((sum, m) => sum + m.steps, 0) / movementData.length;

    if (avgSteps < this.PATTERNS.SEDENTARY_THRESHOLD) {
      recommendations.push({
        id: 'increase-daily-activity',
        priority: 'high',
        title: 'Increase Daily Movement',
        description: 'Your activity levels are quite low. Increasing daily movement will improve cardiovascular health and energy levels.',
        expectedBenefit: 'Better cardiovascular health, increased energy, improved mood',
        timeToSeeResults: '1-2 weeks',
        difficulty: 'easy',
        category: 'activity',
        specificActions: [
          { action: 'Take a 10-minute walk', timing: 'Every 2 hours', frequency: 'During work hours' },
          { action: 'Use stairs instead of elevators', timing: 'Whenever possible', frequency: 'Daily' },
          { action: 'Park farther away or get off transit early', timing: 'During commutes', frequency: 'Daily' }
        ]
      });
    }

    return recommendations;
  }

  /**
   * Generate performance-specific recommendations
   */
  private static generatePerformanceRecommendations(healthScores: HealthScore[]): PersonalizedRecommendation[] {
    const recommendations: PersonalizedRecommendation[] = [];

    if (healthScores.length === 0) return recommendations;

    const avgScore = healthScores.reduce((sum, hs) => sum + hs.overall, 0) / healthScores.length;

    if (avgScore < 70) {
      recommendations.push({
        id: 'holistic-health-improvement',
        priority: 'medium',
        title: 'Comprehensive Health Optimization',
        description: 'Your overall health score suggests room for improvement across multiple areas.',
        expectedBenefit: 'Higher energy levels, better performance, improved well-being',
        timeToSeeResults: '2-4 weeks',
        difficulty: 'moderate',
        category: 'recovery',
        specificActions: [
          { action: 'Focus on one health area per week', timing: 'Weekly planning', frequency: 'Weekly' },
          { action: 'Track progress daily', timing: 'Evening review', frequency: 'Daily' },
          { action: 'Celebrate small wins', timing: 'Weekly review', frequency: 'Weekly' }
        ]
      });
    }

    return recommendations;
  }

  /**
   * Calculate trend direction and magnitude
   */
  private static calculateTrend(values: number[]): { direction: 'improving' | 'declining' | 'stable'; magnitude: number } {
    if (values.length < 3) return { direction: 'stable', magnitude: 0 };

    const firstHalf = values.slice(0, Math.floor(values.length / 2));
    const secondHalf = values.slice(Math.floor(values.length / 2));

    const firstAvg = firstHalf.reduce((sum, v) => sum + v, 0) / firstHalf.length;
    const secondAvg = secondHalf.reduce((sum, v) => sum + v, 0) / secondHalf.length;

    const change = ((secondAvg - firstAvg) / firstAvg) * 100;

    return {
      direction: change > 5 ? 'improving' : change < -5 ? 'declining' : 'stable',
      magnitude: Math.abs(change)
    };
  }

  /**
   * Calculate correlation coefficient between two arrays
   */
  private static calculateCorrelation(x: number[], y: number[]): number {
    if (x.length !== y.length || x.length === 0) return 0;

    const meanX = x.reduce((sum, val) => sum + val, 0) / x.length;
    const meanY = y.reduce((sum, val) => sum + val, 0) / y.length;

    let numerator = 0;
    let sumXSquared = 0;
    let sumYSquared = 0;

    for (let i = 0; i < x.length; i++) {
      const xDiff = x[i] - meanX;
      const yDiff = y[i] - meanY;
      numerator += xDiff * yDiff;
      sumXSquared += xDiff * xDiff;
      sumYSquared += yDiff * yDiff;
    }

    const denominator = Math.sqrt(sumXSquared * sumYSquared);
    return denominator === 0 ? 0 : numerator / denominator;
  }
}