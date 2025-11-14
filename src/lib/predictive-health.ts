import { SleepData, MovementData, HeartRateData, GlucoseData } from '@/types/ultrahuman';
import { HealthScore } from './health-score';

export interface HealthPrediction {
  id: string;
  type: 'wellness' | 'performance' | 'risk' | 'recovery';
  title: string;
  description: string;
  confidence: number; // 0-100%
  timeframe: 'next_24h' | 'next_3d' | 'next_week' | 'next_month';
  severity: 'low' | 'medium' | 'high' | 'critical';
  likelihood: number; // 0-100%
  preventativeActions: string[];
  basedOn: string[]; // Which metrics this prediction is based on
  historicalPattern?: string;
}

export interface HealthAlert {
  id: string;
  type: 'immediate' | 'trending' | 'pattern' | 'anomaly';
  category: 'sleep' | 'activity' | 'recovery' | 'glucose' | 'overall';
  title: string;
  message: string;
  severity: 'info' | 'warning' | 'critical';
  timestamp: Date;
  actionRequired: boolean;
  suggestedActions: string[];
  relatedMetrics: string[];
  trend: 'improving' | 'stable' | 'declining';
}

export interface RiskAssessment {
  category: string;
  currentRisk: 'low' | 'moderate' | 'high' | 'critical';
  riskFactors: string[];
  protectiveFactors: string[];
  riskScore: number; // 0-100
  recommendations: string[];
  monitoringPlan: string[];
}

export interface HealthTrend {
  metric: string;
  direction: 'improving' | 'stable' | 'declining';
  changePercentage: number;
  significance: 'minor' | 'moderate' | 'major';
  projectedOutcome: string;
  confidenceInterval: { min: number; max: number };
}

export class PredictiveHealthEngine {
  /**
   * Generate comprehensive health predictions based on historical data
   */
  static generatePredictions(
    sleepData: SleepData[],
    movementData: MovementData[],
    heartRateData: HeartRateData[],
    glucoseData: GlucoseData[],
    healthScores: HealthScore[]
  ): HealthPrediction[] {
    const predictions: HealthPrediction[] = [];

    // Sleep-based predictions
    predictions.push(...this.generateSleepPredictions(sleepData, healthScores));

    // Recovery predictions
    predictions.push(...this.generateRecoveryPredictions(heartRateData, sleepData));

    // Performance predictions
    predictions.push(...this.generatePerformancePredictions(movementData, sleepData, heartRateData));

    // Metabolic predictions
    predictions.push(...this.generateMetabolicPredictions(glucoseData, movementData));

    // Overall wellness predictions
    predictions.push(...this.generateWellnessPredictions(healthScores));

    return predictions.sort((a, b) => b.confidence - a.confidence);
  }

  /**
   * Generate real-time health alerts
   */
  static generateHealthAlerts(
    sleepData: SleepData[],
    movementData: MovementData[],
    heartRateData: HeartRateData[],
    glucoseData: GlucoseData[],
    healthScores: HealthScore[]
  ): HealthAlert[] {
    const alerts: HealthAlert[] = [];

    // Sleep alerts
    alerts.push(...this.generateSleepAlerts(sleepData));

    // Activity alerts
    alerts.push(...this.generateActivityAlerts(movementData));

    // Recovery alerts
    alerts.push(...this.generateRecoveryAlerts(heartRateData, sleepData));

    // Glucose alerts
    alerts.push(...this.generateGlucoseAlerts(glucoseData));

    // Pattern alerts
    alerts.push(...this.generatePatternAlerts(healthScores));

    return alerts.sort((a, b) => {
      const severityOrder = { 'critical': 3, 'warning': 2, 'info': 1 };
      return severityOrder[b.severity] - severityOrder[a.severity];
    });
  }

  /**
   * Assess health risks across multiple categories
   */
  static assessHealthRisks(
    sleepData: SleepData[],
    movementData: MovementData[],
    heartRateData: HeartRateData[],
    glucoseData: GlucoseData[]
  ): RiskAssessment[] {
    return [
      this.assessCardiovascularRisk(heartRateData, movementData, sleepData),
      this.assessMetabolicRisk(glucoseData, movementData),
      this.assessSleepDisorderRisk(sleepData),
      this.assessBurnoutRisk(sleepData, heartRateData, movementData),
      this.assessInjuryRisk(movementData, sleepData)
    ];
  }

  /**
   * Analyze health trends and project future outcomes
   */
  static analyzeHealthTrends(
    sleepData: SleepData[],
    movementData: MovementData[],
    heartRateData: HeartRateData[],
    healthScores: HealthScore[]
  ): HealthTrend[] {
    const trends: HealthTrend[] = [];

    // Sleep efficiency trend
    const sleepEfficiencyTrend = this.calculateMetricTrend(
      sleepData.map(d => d.sleepEfficiency),
      'Sleep Efficiency'
    );
    if (sleepEfficiencyTrend) trends.push(sleepEfficiencyTrend);

    // HRV trend
    const hrvTrend = this.calculateMetricTrend(
      heartRateData.map(d => d.hrv),
      'Heart Rate Variability'
    );
    if (hrvTrend) trends.push(hrvTrend);

    // Activity level trend
    const activityTrend = this.calculateMetricTrend(
      movementData.map(d => d.steps),
      'Daily Steps'
    );
    if (activityTrend) trends.push(activityTrend);

    // Overall health score trend
    const healthScoreTrend = this.calculateMetricTrend(
      healthScores.map(s => s.overall),
      'Overall Health Score'
    );
    if (healthScoreTrend) trends.push(healthScoreTrend);

    return trends;
  }

  // Private helper methods for generating specific predictions

  private static generateSleepPredictions(sleepData: SleepData[], healthScores: HealthScore[]): HealthPrediction[] {
    const predictions: HealthPrediction[] = [];
    const recentSleep = sleepData.slice(-7);

    // Sleep debt prediction
    const avgSleepDuration = recentSleep.reduce((sum, s) => sum + s.sleepDuration, 0) / recentSleep.length;
    const optimalSleep = 8 * 60; // 8 hours in minutes

    if (avgSleepDuration < optimalSleep - 60) { // More than 1 hour deficit
      predictions.push({
        id: 'sleep-debt-prediction',
        type: 'risk',
        title: 'Sleep Debt Accumulation Risk',
        description: `Based on your recent sleep patterns, you're accumulating ${((optimalSleep - avgSleepDuration) / 60).toFixed(1)} hours of sleep debt weekly.`,
        confidence: 85,
        timeframe: 'next_week',
        severity: 'medium',
        likelihood: 80,
        preventativeActions: [
          'Go to bed 30-45 minutes earlier tonight',
          'Limit caffeine after 2 PM',
          'Create a consistent bedtime routine'
        ],
        basedOn: ['Sleep Duration', 'Sleep Consistency']
      });
    }

    // Sleep efficiency prediction
    const avgEfficiency = recentSleep.reduce((sum, s) => sum + s.sleepEfficiency, 0) / recentSleep.length;
    if (avgEfficiency < 80) {
      predictions.push({
        id: 'sleep-efficiency-prediction',
        type: 'wellness',
        title: 'Sleep Quality Improvement Potential',
        description: `Your sleep efficiency could improve by ${(85 - avgEfficiency).toFixed(1)}% with targeted interventions.`,
        confidence: 78,
        timeframe: 'next_month',
        severity: 'low',
        likelihood: 75,
        preventativeActions: [
          'Optimize bedroom temperature (65-68°F)',
          'Reduce screen time before bed',
          'Consider meditation or breathing exercises'
        ],
        basedOn: ['Sleep Efficiency', 'Sleep Stages']
      });
    }

    return predictions;
  }

  private static generateRecoveryPredictions(heartRateData: HeartRateData[], sleepData: SleepData[]): HealthPrediction[] {
    const predictions: HealthPrediction[] = [];
    const recentHRV = heartRateData.slice(-7).map(d => d.hrv).filter(hrv => hrv > 0);

    if (recentHRV.length >= 3) {
      const avgHRV = recentHRV.reduce((sum, hrv) => sum + hrv, 0) / recentHRV.length;
      const trend = this.calculateSimpleTrend(recentHRV);

      if (trend.direction === 'declining' && trend.changePercentage > 10) {
        predictions.push({
          id: 'recovery-decline-prediction',
          type: 'risk',
          title: 'Recovery Capacity Declining',
          description: `Your HRV has declined ${trend.changePercentage.toFixed(1)}% over the past week, indicating reduced recovery capacity.`,
          confidence: 82,
          timeframe: 'next_3d',
          severity: 'medium',
          likelihood: 85,
          preventativeActions: [
            'Reduce training intensity for 2-3 days',
            'Prioritize 8+ hours of sleep',
            'Consider stress management techniques',
            'Stay well hydrated'
          ],
          basedOn: ['Heart Rate Variability', 'Resting Heart Rate']
        });
      }
    }

    return predictions;
  }

  private static generatePerformancePredictions(
    movementData: MovementData[],
    sleepData: SleepData[],
    heartRateData: HeartRateData[]
  ): HealthPrediction[] {
    const predictions: HealthPrediction[] = [];
    const recentMovement = movementData.slice(-7);
    const recentSleep = sleepData.slice(-3);

    // Performance readiness prediction
    const avgSleepEfficiency = recentSleep.reduce((sum, s) => sum + s.sleepEfficiency, 0) / recentSleep.length;
    const avgSteps = recentMovement.reduce((sum, m) => sum + m.steps, 0) / recentMovement.length;

    if (avgSleepEfficiency > 85 && avgSteps > 8000) {
      predictions.push({
        id: 'performance-readiness-prediction',
        type: 'performance',
        title: 'High Performance Window',
        description: 'Your recovery metrics indicate optimal readiness for high-intensity training in the next 24-48 hours.',
        confidence: 88,
        timeframe: 'next_24h',
        severity: 'low',
        likelihood: 90,
        preventativeActions: [
          'Consider scheduling your most challenging workout',
          'Maintain current sleep schedule',
          'Stay consistent with nutrition timing'
        ],
        basedOn: ['Sleep Efficiency', 'Activity Level', 'Recovery Metrics']
      });
    }

    return predictions;
  }

  private static generateMetabolicPredictions(glucoseData: GlucoseData[], movementData: MovementData[]): HealthPrediction[] {
    const predictions: HealthPrediction[] = [];
    const recentGlucose = glucoseData.slice(-14);

    if (recentGlucose.length > 0) {
      const avgGlucose = recentGlucose.reduce((sum, g) => sum + g.averageGlucose, 0) / recentGlucose.length;

      if (avgGlucose > 110) {
        predictions.push({
          id: 'glucose-trend-prediction',
          type: 'risk',
          title: 'Glucose Regulation Optimization Needed',
          description: `Your average glucose levels (${avgGlucose.toFixed(1)} mg/dL) suggest room for metabolic optimization.`,
          confidence: 75,
          timeframe: 'next_month',
          severity: 'medium',
          likelihood: 70,
          preventativeActions: [
            'Consider time-restricted eating',
            'Increase post-meal walking',
            'Monitor carbohydrate timing around workouts',
            'Track food sensitivity patterns'
          ],
          basedOn: ['Glucose Levels', 'Activity Patterns']
        });
      }
    }

    return predictions;
  }

  private static generateWellnessPredictions(healthScores: HealthScore[]): HealthPrediction[] {
    const predictions: HealthPrediction[] = [];
    const recentScores = healthScores.slice(-14);

    if (recentScores.length >= 7) {
      const trend = this.calculateSimpleTrend(recentScores.map(s => s.overall));

      if (trend.direction === 'improving' && trend.changePercentage > 5) {
        predictions.push({
          id: 'wellness-trajectory-prediction',
          type: 'wellness',
          title: 'Positive Health Trajectory',
          description: `Your health score is trending upward by ${trend.changePercentage.toFixed(1)}%. Continue current habits for sustained improvement.`,
          confidence: 85,
          timeframe: 'next_month',
          severity: 'low',
          likelihood: 88,
          preventativeActions: [
            'Maintain current sleep schedule',
            'Continue regular exercise routine',
            'Keep stress management practices',
            'Monitor for overexertion'
          ],
          basedOn: ['Overall Health Score', 'Trend Analysis']
        });
      }
    }

    return predictions;
  }

  // Alert generation methods

  private static generateSleepAlerts(sleepData: SleepData[]): HealthAlert[] {
    const alerts: HealthAlert[] = [];
    const latest = sleepData[sleepData.length - 1];
    const recent = sleepData.slice(-3);

    // Immediate sleep quality alert
    if (latest && latest.sleepEfficiency < 70) {
      alerts.push({
        id: 'sleep-quality-alert',
        type: 'immediate',
        category: 'sleep',
        title: 'Poor Sleep Quality Detected',
        message: `Last night's sleep efficiency was ${latest.sleepEfficiency}%, well below optimal range.`,
        severity: 'warning',
        timestamp: new Date(),
        actionRequired: true,
        suggestedActions: [
          'Prioritize sleep hygiene tonight',
          'Review bedroom environment',
          'Consider earlier bedtime'
        ],
        relatedMetrics: ['Sleep Efficiency', 'Sleep Duration'],
        trend: 'declining'
      });
    }

    // Sleep duration pattern alert
    const avgDuration = recent.reduce((sum, s) => sum + s.sleepDuration, 0) / recent.length;
    if (avgDuration < 6.5 * 60) { // Less than 6.5 hours
      alerts.push({
        id: 'sleep-duration-alert',
        type: 'trending',
        category: 'sleep',
        title: 'Insufficient Sleep Duration',
        message: `Average sleep duration over the past 3 nights: ${(avgDuration / 60).toFixed(1)} hours.`,
        severity: 'warning',
        timestamp: new Date(),
        actionRequired: true,
        suggestedActions: [
          'Aim for 7-9 hours of sleep',
          'Establish earlier bedtime',
          'Evaluate evening schedule'
        ],
        relatedMetrics: ['Sleep Duration'],
        trend: 'stable'
      });
    }

    return alerts;
  }

  private static generateActivityAlerts(movementData: MovementData[]): HealthAlert[] {
    const alerts: HealthAlert[] = [];
    const latest = movementData[movementData.length - 1];
    const recent = movementData.slice(-3);

    // Low activity alert
    const avgSteps = recent.reduce((sum, m) => sum + m.steps, 0) / recent.length;
    if (avgSteps < 5000) {
      alerts.push({
        id: 'low-activity-alert',
        type: 'trending',
        category: 'activity',
        title: 'Low Activity Level',
        message: `Daily step average: ${Math.round(avgSteps)} steps. Consider increasing movement.`,
        severity: 'info',
        timestamp: new Date(),
        actionRequired: false,
        suggestedActions: [
          'Take short walks throughout the day',
          'Use stairs instead of elevators',
          'Set hourly movement reminders'
        ],
        relatedMetrics: ['Daily Steps', 'Active Minutes'],
        trend: 'stable'
      });
    }

    return alerts;
  }

  private static generateRecoveryAlerts(heartRateData: HeartRateData[], sleepData: SleepData[]): HealthAlert[] {
    const alerts: HealthAlert[] = [];
    const recentHRV = heartRateData.slice(-3).map(d => d.hrv).filter(hrv => hrv > 0);

    if (recentHRV.length >= 2) {
      const trend = this.calculateSimpleTrend(recentHRV);

      if (trend.direction === 'declining' && trend.changePercentage > 15) {
        alerts.push({
          id: 'recovery-alert',
          type: 'trending',
          category: 'recovery',
          title: 'Recovery Metrics Declining',
          message: `HRV has decreased ${trend.changePercentage.toFixed(1)}% in recent days.`,
          severity: 'warning',
          timestamp: new Date(),
          actionRequired: true,
          suggestedActions: [
            'Consider a rest day',
            'Focus on stress management',
            'Ensure adequate hydration',
            'Prioritize quality sleep'
          ],
          relatedMetrics: ['Heart Rate Variability'],
          trend: 'declining'
        });
      }
    }

    return alerts;
  }

  private static generateGlucoseAlerts(glucoseData: GlucoseData[]): HealthAlert[] {
    const alerts: HealthAlert[] = [];
    const latest = glucoseData[glucoseData.length - 1];

    if (latest && latest.averageGlucose > 140) {
      alerts.push({
        id: 'glucose-spike-alert',
        type: 'immediate',
        category: 'glucose',
        title: 'Elevated Glucose Detected',
        message: `Current average glucose: ${latest.averageGlucose} mg/dL`,
        severity: 'warning',
        timestamp: new Date(),
        actionRequired: false,
        suggestedActions: [
          'Take a 10-minute walk',
          'Stay hydrated',
          'Monitor food response',
          'Check timing of last meal'
        ],
        relatedMetrics: ['Average Glucose'],
        trend: 'stable'
      });
    }

    return alerts;
  }

  private static generatePatternAlerts(healthScores: HealthScore[]): HealthAlert[] {
    const alerts: HealthAlert[] = [];
    const recent = healthScores.slice(-7);

    if (recent.length >= 5) {
      const declining = recent.filter(s => s.trend === 'declining').length;

      if (declining >= 3) {
        alerts.push({
          id: 'pattern-decline-alert',
          type: 'pattern',
          category: 'overall',
          title: 'Declining Health Pattern',
          message: 'Multiple health metrics showing declining trends this week.',
          severity: 'warning',
          timestamp: new Date(),
          actionRequired: true,
          suggestedActions: [
            'Review recent lifestyle changes',
            'Prioritize recovery and sleep',
            'Consider reducing stressors',
            'Focus on fundamentals: sleep, nutrition, movement'
          ],
          relatedMetrics: ['Overall Health Score'],
          trend: 'declining'
        });
      }
    }

    return alerts;
  }

  // Risk assessment methods

  private static assessCardiovascularRisk(
    heartRateData: HeartRateData[],
    movementData: MovementData[],
    sleepData: SleepData[]
  ): RiskAssessment {
    const recentHR = heartRateData.slice(-30);
    const avgRestingHR = recentHR.reduce((sum, hr) => sum + hr.restingHeartRate, 0) / recentHR.length;
    const avgHRV = recentHR.filter(hr => hr.hrv > 0).reduce((sum, hr) => sum + hr.hrv, 0) / recentHR.filter(hr => hr.hrv > 0).length;
    const avgSteps = movementData.slice(-30).reduce((sum, m) => sum + m.steps, 0) / 30;

    let riskScore = 0;
    const riskFactors: string[] = [];
    const protectiveFactors: string[] = [];

    // Resting heart rate assessment
    if (avgRestingHR > 80) {
      riskScore += 25;
      riskFactors.push('Elevated resting heart rate');
    } else if (avgRestingHR < 60) {
      protectiveFactors.push('Excellent resting heart rate');
    }

    // HRV assessment
    if (avgHRV < 30) {
      riskScore += 20;
      riskFactors.push('Low heart rate variability');
    } else if (avgHRV > 50) {
      protectiveFactors.push('Good heart rate variability');
    }

    // Activity level assessment
    if (avgSteps < 6000) {
      riskScore += 15;
      riskFactors.push('Low daily activity level');
    } else if (avgSteps > 8000) {
      protectiveFactors.push('Active lifestyle');
    }

    const currentRisk = riskScore > 50 ? 'critical' : riskScore > 30 ? 'high' : riskScore > 15 ? 'moderate' : 'low';

    return {
      category: 'Cardiovascular Health',
      currentRisk,
      riskFactors,
      protectiveFactors,
      riskScore,
      recommendations: [
        'Maintain regular aerobic exercise',
        'Monitor blood pressure regularly',
        'Focus on stress management',
        'Consider heart-healthy nutrition'
      ],
      monitoringPlan: [
        'Track resting heart rate trends',
        'Monitor HRV daily',
        'Maintain activity logs',
        'Regular cardiovascular checkups'
      ]
    };
  }

  private static assessMetabolicRisk(glucoseData: GlucoseData[], movementData: MovementData[]): RiskAssessment {
    const recentGlucose = glucoseData.slice(-30);
    const avgGlucose = recentGlucose.reduce((sum, g) => sum + g.averageGlucose, 0) / recentGlucose.length;
    const highGlucoseDays = recentGlucose.filter(g => g.averageGlucose > 120).length;

    let riskScore = 0;
    const riskFactors: string[] = [];
    const protectiveFactors: string[] = [];

    if (avgGlucose > 120) {
      riskScore += 30;
      riskFactors.push('Elevated average glucose levels');
    } else if (avgGlucose < 100) {
      protectiveFactors.push('Optimal glucose control');
    }

    if (highGlucoseDays > 10) {
      riskScore += 25;
      riskFactors.push('Frequent glucose spikes');
    }

    const currentRisk = riskScore > 50 ? 'critical' : riskScore > 30 ? 'high' : riskScore > 15 ? 'moderate' : 'low';

    return {
      category: 'Metabolic Health',
      currentRisk,
      riskFactors,
      protectiveFactors,
      riskScore,
      recommendations: [
        'Monitor carbohydrate timing and quality',
        'Increase post-meal activity',
        'Consider time-restricted eating',
        'Focus on fiber-rich foods'
      ],
      monitoringPlan: [
        'Daily glucose monitoring',
        'Food sensitivity tracking',
        'Post-meal activity logs',
        'Regular metabolic health assessments'
      ]
    };
  }

  private static assessSleepDisorderRisk(sleepData: SleepData[]): RiskAssessment {
    const recent = sleepData.slice(-30);
    const avgEfficiency = recent.reduce((sum, s) => sum + s.sleepEfficiency, 0) / recent.length;
    const avgDuration = recent.reduce((sum, s) => sum + s.sleepDuration, 0) / recent.length / 60; // Convert to hours
    const poorSleepDays = recent.filter(s => s.sleepEfficiency < 75).length;

    let riskScore = 0;
    const riskFactors: string[] = [];
    const protectiveFactors: string[] = [];

    if (avgEfficiency < 75) {
      riskScore += 30;
      riskFactors.push('Consistently poor sleep efficiency');
    } else if (avgEfficiency > 85) {
      protectiveFactors.push('Good sleep efficiency');
    }

    if (avgDuration < 6.5) {
      riskScore += 25;
      riskFactors.push('Chronic sleep deprivation');
    } else if (avgDuration >= 7 && avgDuration <= 9) {
      protectiveFactors.push('Adequate sleep duration');
    }

    if (poorSleepDays > 15) {
      riskScore += 20;
      riskFactors.push('Frequent poor sleep quality');
    }

    const currentRisk = riskScore > 50 ? 'critical' : riskScore > 30 ? 'high' : riskScore > 15 ? 'moderate' : 'low';

    return {
      category: 'Sleep Disorders',
      currentRisk,
      riskFactors,
      protectiveFactors,
      riskScore,
      recommendations: [
        'Establish consistent sleep schedule',
        'Optimize sleep environment',
        'Consider sleep study if issues persist',
        'Address potential sleep disorders'
      ],
      monitoringPlan: [
        'Daily sleep quality tracking',
        'Sleep pattern analysis',
        'Environmental factor monitoring',
        'Professional sleep assessment if needed'
      ]
    };
  }

  private static assessBurnoutRisk(
    sleepData: SleepData[],
    heartRateData: HeartRateData[],
    movementData: MovementData[]
  ): RiskAssessment {
    const recentSleep = sleepData.slice(-14);
    const recentHR = heartRateData.slice(-14);

    const avgSleepEfficiency = recentSleep.reduce((sum, s) => sum + s.sleepEfficiency, 0) / recentSleep.length;
    const avgHRV = recentHR.filter(hr => hr.hrv > 0).reduce((sum, hr) => sum + hr.hrv, 0) / recentHR.filter(hr => hr.hrv > 0).length;

    let riskScore = 0;
    const riskFactors: string[] = [];
    const protectiveFactors: string[] = [];

    // Sleep quality indicator
    if (avgSleepEfficiency < 75) {
      riskScore += 25;
      riskFactors.push('Poor sleep quality indicating stress');
    }

    // HRV stress indicator
    if (avgHRV < 30) {
      riskScore += 25;
      riskFactors.push('Low HRV suggesting chronic stress');
    }

    // Recovery trends
    const hrvTrend = this.calculateSimpleTrend(recentHR.slice(-7).map(hr => hr.hrv).filter(hrv => hrv > 0));
    if (hrvTrend.direction === 'declining') {
      riskScore += 20;
      riskFactors.push('Declining recovery metrics');
    }

    const currentRisk = riskScore > 50 ? 'critical' : riskScore > 30 ? 'high' : riskScore > 15 ? 'moderate' : 'low';

    return {
      category: 'Burnout Risk',
      currentRisk,
      riskFactors,
      protectiveFactors,
      riskScore,
      recommendations: [
        'Prioritize stress management',
        'Ensure adequate recovery time',
        'Consider workload evaluation',
        'Focus on relaxation techniques'
      ],
      monitoringPlan: [
        'Daily stress level tracking',
        'Recovery metric monitoring',
        'Workload and stress correlation',
        'Regular mental health check-ins'
      ]
    };
  }

  private static assessInjuryRisk(movementData: MovementData[], sleepData: SleepData[]): RiskAssessment {
    const recentMovement = movementData.slice(-14);
    const recentSleep = sleepData.slice(-7);

    const avgSteps = recentMovement.reduce((sum, m) => sum + m.steps, 0) / recentMovement.length;
    const avgSleepQuality = recentSleep.reduce((sum, s) => sum + s.sleepEfficiency, 0) / recentSleep.length;

    let riskScore = 0;
    const riskFactors: string[] = [];
    const protectiveFactors: string[] = [];

    // Sudden activity increases
    const activityTrend = this.calculateSimpleTrend(recentMovement.slice(-7).map(m => m.steps));
    if (activityTrend.direction === 'improving' && activityTrend.changePercentage > 30) {
      riskScore += 25;
      riskFactors.push('Rapid increase in activity level');
    }

    // Poor recovery
    if (avgSleepQuality < 75) {
      riskScore += 20;
      riskFactors.push('Inadequate recovery quality');
    }

    // Overactivity without rest
    const highActivityDays = recentMovement.filter(m => m.steps > 15000).length;
    if (highActivityDays > 10) {
      riskScore += 15;
      riskFactors.push('Consistently high activity without rest days');
    }

    const currentRisk = riskScore > 50 ? 'critical' : riskScore > 30 ? 'high' : riskScore > 15 ? 'moderate' : 'low';

    return {
      category: 'Injury Risk',
      currentRisk,
      riskFactors,
      protectiveFactors,
      riskScore,
      recommendations: [
        'Gradual activity progression',
        'Include regular rest days',
        'Focus on recovery quality',
        'Listen to body signals'
      ],
      monitoringPlan: [
        'Activity load monitoring',
        'Recovery quality tracking',
        'Pain or discomfort logging',
        'Movement pattern assessment'
      ]
    };
  }

  // Utility methods

  private static calculateSimpleTrend(values: number[]): { direction: 'improving' | 'stable' | 'declining'; changePercentage: number } {
    if (values.length < 2) return { direction: 'stable', changePercentage: 0 };

    const first = values.slice(0, Math.ceil(values.length / 2)).reduce((sum, v) => sum + v, 0) / Math.ceil(values.length / 2);
    const second = values.slice(Math.floor(values.length / 2)).reduce((sum, v) => sum + v, 0) / Math.floor(values.length / 2);

    const changePercentage = Math.abs((second - first) / first) * 100;
    const direction = second > first ? 'improving' : second < first ? 'declining' : 'stable';

    return { direction, changePercentage };
  }

  private static calculateMetricTrend(values: number[], metricName: string): HealthTrend | null {
    const validValues = values.filter(v => v > 0);
    if (validValues.length < 7) return null;

    const trend = this.calculateSimpleTrend(validValues);
    const recentAvg = validValues.slice(-3).reduce((sum, v) => sum + v, 0) / 3;
    const overallAvg = validValues.reduce((sum, v) => sum + v, 0) / validValues.length;

    return {
      metric: metricName,
      direction: trend.direction,
      changePercentage: trend.changePercentage,
      significance: trend.changePercentage > 20 ? 'major' : trend.changePercentage > 10 ? 'moderate' : 'minor',
      projectedOutcome: this.generateProjectedOutcome(trend, metricName),
      confidenceInterval: {
        min: recentAvg * 0.9,
        max: recentAvg * 1.1
      }
    };
  }

  private static generateProjectedOutcome(trend: { direction: string; changePercentage: number }, metricName: string): string {
    const direction = trend.direction === 'improving' ? 'improve' : trend.direction === 'declining' ? 'decline' : 'remain stable';
    const magnitude = trend.changePercentage > 20 ? 'significantly' : trend.changePercentage > 10 ? 'moderately' : 'slightly';

    return `${metricName} is projected to ${direction} ${magnitude} over the next 2 weeks if current patterns continue.`;
  }
}