import { SleepData } from '@/types/ultrahuman';

export interface SleepStageBreakdown {
  light: { duration: number; percentage: number; quality: 'excellent' | 'good' | 'fair' | 'poor' };
  deep: { duration: number; percentage: number; quality: 'excellent' | 'good' | 'fair' | 'poor' };
  rem: { duration: number; percentage: number; quality: 'excellent' | 'good' | 'fair' | 'poor' };
  awake: { duration: number; percentage: number; quality: 'excellent' | 'good' | 'fair' | 'poor' };
}

export interface SleepQualityMetrics {
  sleepLatency: number; // Time to fall asleep (minutes)
  wakeupCount: number; // Number of nighttime awakenings
  sleepFragmentation: number; // Percentage of interrupted sleep
  temperatureVariation: number; // Night temperature fluctuation
  sleepDebt: number; // Accumulated sleep deficit (hours)
  circadianAlignment: number; // How well aligned with natural rhythm (0-100)
}

export interface SleepPattern {
  bedtimeConsistency: number; // Consistency score (0-100)
  waketimeConsistency: number; // Consistency score (0-100)
  sleepDurationConsistency: number; // Consistency score (0-100)
  weekendDelay: number; // Weekend sleep delay in minutes
  chronotype: 'morning' | 'evening' | 'intermediate';
}

export interface SleepAnalysis {
  stageBreakdown: SleepStageBreakdown;
  qualityMetrics: SleepQualityMetrics;
  sleepPattern: SleepPattern;
  sleepEfficiencyTrend: number[]; // Last 14 days
  recommendations: string[];
  insights: string[];
  alertsAndConcerns: string[];
}

export class SleepAnalyzer {
  // Optimal sleep stage percentages based on sleep research
  private static readonly OPTIMAL_STAGE_PERCENTAGES = {
    light: { min: 45, max: 55 }, // 45-55% of total sleep
    deep: { min: 13, max: 23 }, // 13-23% of total sleep
    rem: { min: 20, max: 25 }, // 20-25% of total sleep
    awake: { min: 0, max: 5 } // Less than 5% awake time
  };

  private static readonly OPTIMAL_METRICS = {
    sleepLatency: { min: 5, max: 20 }, // 5-20 minutes to fall asleep
    wakeupCount: { min: 0, max: 2 }, // 0-2 awakenings per night
    sleepFragmentation: { min: 0, max: 15 }, // Less than 15% fragmentation
    temperatureVariation: { min: 0.5, max: 2.0 }, // 0.5-2°F variation
    circadianAlignment: { min: 80, max: 100 } // 80-100% alignment
  };

  /**
   * Perform comprehensive sleep analysis
   */
  static analyzeSleep(sleepData: SleepData[], recentDays = 30): SleepAnalysis {
    const recentSleep = sleepData.slice(-recentDays);

    return {
      stageBreakdown: this.analyzeStageBreakdown(recentSleep),
      qualityMetrics: this.analyzeQualityMetrics(recentSleep),
      sleepPattern: this.analyzeSleepPattern(recentSleep),
      sleepEfficiencyTrend: this.calculateEfficiencyTrend(sleepData),
      recommendations: this.generateSleepRecommendations(recentSleep),
      insights: this.generateSleepInsights(recentSleep),
      alertsAndConcerns: this.identifyAlertsAndConcerns(recentSleep)
    };
  }

  /**
   * Analyze sleep stage breakdown and quality
   */
  private static analyzeStageBreakdown(sleepData: SleepData[]): SleepStageBreakdown {
    const validData = sleepData.filter(d => d.sleepDuration > 0);

    if (validData.length === 0) {
      return {
        light: { duration: 0, percentage: 0, quality: 'poor' },
        deep: { duration: 0, percentage: 0, quality: 'poor' },
        rem: { duration: 0, percentage: 0, quality: 'poor' },
        awake: { duration: 0, percentage: 0, quality: 'poor' }
      };
    }

    // Calculate averages
    const avgTotalSleep = validData.reduce((sum, d) => sum + d.sleepDuration, 0) / validData.length;
    const avgLight = validData.reduce((sum, d) => sum + (d.lightSleep || 0), 0) / validData.length;
    const avgDeep = validData.reduce((sum, d) => sum + (d.deepSleep || 0), 0) / validData.length;
    const avgRem = validData.reduce((sum, d) => sum + (d.remSleep || 0), 0) / validData.length;
    // Calculate awake time as total sleep duration minus sleep stages
    const avgAwake = validData.reduce((sum, d) => {
      const sleepStages = (d.deepSleep || 0) + (d.lightSleep || 0) + (d.remSleep || 0);
      const awakeTime = d.sleepDuration > sleepStages ? d.sleepDuration - sleepStages : 0;
      return sum + awakeTime;
    }, 0) / validData.length;

    const calculateStageQuality = (actual: number, total: number, optimal: { min: number; max: number }): 'excellent' | 'good' | 'fair' | 'poor' => {
      const percentage = (actual / total) * 100;
      if (percentage >= optimal.min && percentage <= optimal.max) return 'excellent';
      if (percentage >= optimal.min - 5 && percentage <= optimal.max + 5) return 'good';
      if (percentage >= optimal.min - 10 && percentage <= optimal.max + 10) return 'fair';
      return 'poor';
    };

    return {
      light: {
        duration: avgLight,
        percentage: avgTotalSleep > 0 ? (avgLight / avgTotalSleep) * 100 : 0,
        quality: calculateStageQuality(avgLight, avgTotalSleep, this.OPTIMAL_STAGE_PERCENTAGES.light)
      },
      deep: {
        duration: avgDeep,
        percentage: avgTotalSleep > 0 ? (avgDeep / avgTotalSleep) * 100 : 0,
        quality: calculateStageQuality(avgDeep, avgTotalSleep, this.OPTIMAL_STAGE_PERCENTAGES.deep)
      },
      rem: {
        duration: avgRem,
        percentage: avgTotalSleep > 0 ? (avgRem / avgTotalSleep) * 100 : 0,
        quality: calculateStageQuality(avgRem, avgTotalSleep, this.OPTIMAL_STAGE_PERCENTAGES.rem)
      },
      awake: {
        duration: avgAwake,
        percentage: avgTotalSleep > 0 ? (avgAwake / avgTotalSleep) * 100 : 0,
        quality: calculateStageQuality(avgAwake, avgTotalSleep, this.OPTIMAL_STAGE_PERCENTAGES.awake)
      }
    };
  }

  /**
   * Analyze sleep quality metrics
   */
  private static analyzeQualityMetrics(sleepData: SleepData[]): SleepQualityMetrics {
    const validData = sleepData.filter(d => d.sleepDuration > 0);

    if (validData.length === 0) {
      return {
        sleepLatency: 0,
        wakeupCount: 0,
        sleepFragmentation: 0,
        temperatureVariation: 0,
        sleepDebt: 0,
        circadianAlignment: 0
      };
    }

    // Calculate sleep latency (estimate based on efficiency)
    const avgLatency = validData.reduce((sum, d) => {
      // Estimate: Lower efficiency often correlates with longer sleep latency
      const estimatedLatency = d.sleepEfficiency > 90 ? 10 : d.sleepEfficiency > 80 ? 15 : 25;
      return sum + estimatedLatency;
    }, 0) / validData.length;

    // Calculate average wakeup count (estimate from awake time)
    const avgWakeups = validData.reduce((sum, d) => {
      const sleepStages = (d.deepSleep || 0) + (d.lightSleep || 0) + (d.remSleep || 0);
      const awakeTime = d.sleepDuration > sleepStages ? d.sleepDuration - sleepStages : 0;
      const wakeups = awakeTime ? Math.floor(awakeTime / 15) : 1; // Estimate based on awake time
      return sum + Math.min(wakeups, 5); // Cap at 5
    }, 0) / validData.length;

    // Calculate sleep fragmentation
    const avgFragmentation = validData.reduce((sum, d) => {
      return sum + (100 - d.sleepEfficiency);
    }, 0) / validData.length;

    // Calculate temperature variation
    const tempVariation = validData.reduce((sum, d) => {
      return sum + (d.temperature ? Math.abs(d.temperature - 98.6) : 1.0); // Deviation from normal
    }, 0) / validData.length;

    // Calculate sleep debt (optimal 8 hours)
    const totalSleepDebt = validData.reduce((sum, d) => {
      const targetSleep = 8 * 60; // 8 hours in minutes
      const deficit = Math.max(0, targetSleep - d.sleepDuration);
      return sum + (deficit / 60); // Convert to hours
    }, 0);

    // Calculate circadian alignment (based on consistency)
    // Use a default bedtime of 22:00 (10 PM) since bedTime is not in the data structure
    const bedtimes = validData.map(() => 22); // Default bedtime assumption
    const avgBedtime = bedtimes.reduce((sum, time) => sum + time, 0) / bedtimes.length;
    const bedtimeVariation = Math.sqrt(bedtimes.reduce((sum, time) => sum + Math.pow(time - avgBedtime, 2), 0) / bedtimes.length);
    const circadianAlignment = Math.max(0, 100 - (bedtimeVariation * 10));

    return {
      sleepLatency: Math.round(avgLatency),
      wakeupCount: Math.round(avgWakeups * 10) / 10,
      sleepFragmentation: Math.round(avgFragmentation * 10) / 10,
      temperatureVariation: Math.round(tempVariation * 10) / 10,
      sleepDebt: Math.round(totalSleepDebt * 10) / 10,
      circadianAlignment: Math.round(circadianAlignment)
    };
  }

  /**
   * Analyze sleep patterns and consistency
   */
  private static analyzeSleepPattern(sleepData: SleepData[]): SleepPattern {
    // Since bedTime and wakeTime are not available in the data structure, use all data
    const validData = sleepData;

    if (validData.length === 0) {
      return {
        bedtimeConsistency: 0,
        waketimeConsistency: 0,
        sleepDurationConsistency: 0,
        weekendDelay: 0,
        chronotype: 'intermediate'
      };
    }

    // Use sleep efficiency as proxy for consistency since bedTime/wakeTime not available
    const avgEfficiency = validData.reduce((sum, d) => sum + d.sleepEfficiency, 0) / validData.length;
    const efficiencyVariation = Math.sqrt(validData.reduce((sum, d) => sum + Math.pow(d.sleepEfficiency - avgEfficiency, 2), 0) / validData.length);
    const bedtimeConsistency = Math.max(0, 100 - (efficiencyVariation * 2));
    const waketimeConsistency = Math.max(0, 100 - (efficiencyVariation * 2));

    // Calculate sleep duration consistency
    const durations = validData.map(d => d.sleepDuration / 60); // Convert to hours
    const avgDuration = durations.reduce((sum, dur) => sum + dur, 0) / durations.length;
    const durationVariation = Math.sqrt(durations.reduce((sum, dur) => sum + Math.pow(dur - avgDuration, 2), 0) / durations.length);
    const durationConsistency = Math.max(0, 100 - (durationVariation * 10));

    // Calculate weekend delay using sleep duration as proxy (social jet lag)
    const weekdayData = validData.filter((d) => {
      const date = new Date(d.date);
      const dayOfWeek = date.getDay();
      return dayOfWeek >= 1 && dayOfWeek <= 5; // Monday to Friday
    });

    const weekendData = validData.filter((d) => {
      const date = new Date(d.date);
      const dayOfWeek = date.getDay();
      return dayOfWeek === 0 || dayOfWeek === 6; // Saturday and Sunday
    });

    const avgWeekdayDuration = weekdayData.length > 0 ? weekdayData.reduce((sum, d) => sum + d.sleepDuration, 0) / weekdayData.length : avgDuration * 60;
    const avgWeekendDuration = weekendData.length > 0 ? weekendData.reduce((sum, d) => sum + d.sleepDuration, 0) / weekendData.length : avgDuration * 60;
    const weekendDelay = Math.abs(avgWeekendDuration - avgWeekdayDuration); // Difference in sleep duration

    // Determine chronotype based on sleep patterns (simplified without bedtime data)
    let chronotype: 'morning' | 'evening' | 'intermediate' = 'intermediate';
    // Use recovery index as proxy - higher recovery typically correlates with morning types
    if (avgEfficiency >= 85) chronotype = 'morning';
    else if (avgEfficiency <= 75) chronotype = 'evening';

    return {
      bedtimeConsistency: Math.round(bedtimeConsistency),
      waketimeConsistency: Math.round(waketimeConsistency),
      sleepDurationConsistency: Math.round(durationConsistency),
      weekendDelay: Math.round(weekendDelay),
      chronotype
    };
  }

  /**
   * Calculate sleep efficiency trend over last 14 days
   */
  private static calculateEfficiencyTrend(sleepData: SleepData[]): number[] {
    const last14Days = sleepData.slice(-14);
    return last14Days.map(d => d.sleepEfficiency || 0);
  }

  /**
   * Generate personalized sleep recommendations
   */
  private static generateSleepRecommendations(sleepData: SleepData[]): string[] {
    const recommendations: string[] = [];
    const analysis = this.analyzeStageBreakdown(sleepData);
    const quality = this.analyzeQualityMetrics(sleepData);
    const pattern = this.analyzeSleepPattern(sleepData);

    // Deep sleep recommendations
    if (analysis.deep.quality === 'poor' || analysis.deep.quality === 'fair') {
      recommendations.push('Avoid caffeine 6+ hours before bed to improve deep sleep quality');
      recommendations.push('Keep bedroom temperature between 65-68°F for optimal deep sleep');
      recommendations.push('Try resistance training earlier in the day to promote deep sleep');
    }

    // REM sleep recommendations
    if (analysis.rem.quality === 'poor' || analysis.rem.quality === 'fair') {
      recommendations.push('Avoid alcohol 3+ hours before bed to preserve REM sleep');
      recommendations.push('Maintain consistent sleep schedule to optimize REM cycles');
      recommendations.push('Consider meditation before bed to enhance REM quality');
    }

    // Sleep latency recommendations
    if (quality.sleepLatency > 30) {
      recommendations.push('Establish a relaxing bedtime routine 30-60 minutes before sleep');
      recommendations.push('Try progressive muscle relaxation or deep breathing exercises');
      recommendations.push('Avoid screens 1 hour before bedtime');
    }

    // Consistency recommendations
    if (pattern.bedtimeConsistency < 70) {
      recommendations.push('Go to bed within 30 minutes of the same time every night');
      recommendations.push('Use a consistent wind-down routine to signal sleep time');
    }

    // Weekend delay recommendations
    if (Math.abs(pattern.weekendDelay) > 60) {
      recommendations.push('Limit weekend sleep schedule changes to reduce social jet lag');
      recommendations.push('Try to maintain weekday sleep schedule on weekends');
    }

    return recommendations.slice(0, 5); // Limit to top 5 recommendations
  }

  /**
   * Generate sleep insights based on data patterns
   */
  private static generateSleepInsights(sleepData: SleepData[]): string[] {
    const insights: string[] = [];
    const analysis = this.analyzeStageBreakdown(sleepData);
    const quality = this.analyzeQualityMetrics(sleepData);
    const pattern = this.analyzeSleepPattern(sleepData);

    // Sleep stage insights
    if (analysis.deep.quality === 'excellent') {
      insights.push(`💪 Excellent deep sleep (${analysis.deep.percentage.toFixed(1)}%) supporting physical recovery`);
    }
    if (analysis.rem.quality === 'excellent') {
      insights.push(`🧠 Optimal REM sleep (${analysis.rem.percentage.toFixed(1)}%) enhancing memory and mood`);
    }

    // Pattern insights
    if (pattern.bedtimeConsistency >= 90) {
      insights.push(`⏰ Excellent sleep schedule consistency - your circadian rhythm is well-aligned`);
    }
    if (pattern.chronotype === 'morning') {
      insights.push(`🌅 You're a natural early bird - schedule important tasks in the morning`);
    } else if (pattern.chronotype === 'evening') {
      insights.push(`🌙 You're a night owl - your peak performance may be in the evening`);
    }

    // Quality insights
    if (quality.sleepLatency <= 15) {
      insights.push(`😴 You fall asleep quickly (${quality.sleepLatency} min) - sign of good sleep pressure`);
    }
    if (quality.wakeupCount <= 1) {
      insights.push(`🛌 Minimal nighttime awakenings indicate good sleep continuity`);
    }

    // Sleep debt insights
    if (quality.sleepDebt > 10) {
      insights.push(`⚠️ Significant sleep debt (${quality.sleepDebt.toFixed(1)} hours) may impact performance`);
    } else if (quality.sleepDebt < 2) {
      insights.push(`✅ Minimal sleep debt - you're well-rested and recovered`);
    }

    return insights;
  }

  /**
   * Identify potential sleep alerts and concerns
   */
  private static identifyAlertsAndConcerns(sleepData: SleepData[]): string[] {
    const alerts: string[] = [];
    const quality = this.analyzeQualityMetrics(sleepData);
    const pattern = this.analyzeSleepPattern(sleepData);
    const recentEfficiency = sleepData.slice(-7).map(d => d.sleepEfficiency);

    // Sleep debt alert
    if (quality.sleepDebt > 15) {
      alerts.push('🚨 CRITICAL: Severe sleep debt detected. Consider prioritizing sleep recovery.');
    }

    // Declining efficiency trend
    const efficiencyTrend = recentEfficiency.slice(-3).reduce((sum, eff) => sum + eff, 0) / 3 -
                           recentEfficiency.slice(0, 4).reduce((sum, eff) => sum + eff, 0) / 4;
    if (efficiencyTrend < -10) {
      alerts.push('📉 Sleep efficiency declining over the past week. Monitor for potential issues.');
    }

    // High sleep fragmentation
    if (quality.sleepFragmentation > 25) {
      alerts.push('🛌 High sleep fragmentation detected. Consider evaluating sleep environment.');
    }

    // Extreme weekend delay (social jet lag)
    if (Math.abs(pattern.weekendDelay) > 120) {
      alerts.push('⏰ Significant social jet lag detected. Weekend schedule greatly differs from weekdays.');
    }

    // Very long sleep latency
    if (quality.sleepLatency > 45) {
      alerts.push('⌛ Extended time to fall asleep. Consider stress management or sleep hygiene improvements.');
    }

    // Poor circadian alignment
    if (quality.circadianAlignment < 60) {
      alerts.push('🌙 Poor circadian rhythm alignment. Focus on consistent sleep-wake timing.');
    }

    return alerts;
  }
}