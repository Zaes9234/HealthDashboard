'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { HealthScore, HealthScoreCalculator, calculateWeeklyTrend } from '@/lib/health-score';
import { SleepData, MovementData, HeartRateData } from '@/types/ultrahuman';
import {
  TrendingUp,
  TrendingDown,
  Minus,
  Heart,
  Moon,
  Activity,
  Zap,
  Target,
  AlertTriangle,
  CheckCircle,
  ArrowUp,
  ArrowDown
} from 'lucide-react';

interface HealthScoreDashboardProps {
  sleepData: SleepData[];
  movementData: MovementData[];
  heartRateData: HeartRateData[];
}

export function HealthScoreDashboard({
  sleepData,
  movementData,
  heartRateData
}: HealthScoreDashboardProps) {
  const [currentScore, setCurrentScore] = useState<HealthScore | null>(null);
  const [historicalScores, setHistoricalScores] = useState<HealthScore[]>([]);

  useEffect(() => {
    // Calculate scores for all available days
    const scores: HealthScore[] = [];

    const maxDays = Math.max(sleepData.length, movementData.length, heartRateData.length);

    for (let i = 0; i < maxDays; i++) {
      const sleep = sleepData[i] || {} as SleepData;
      const movement = movementData[i] || {} as MovementData;
      const heartRate = heartRateData[i] || {} as HeartRateData;

      const score = HealthScoreCalculator.calculateDailyHealthScore(
        sleep,
        movement,
        heartRate,
        scores
      );
      scores.push(score);
    }

    setHistoricalScores(scores);
    setCurrentScore(scores[scores.length - 1] || null);
  }, [sleepData, movementData, heartRateData]);

  if (!currentScore) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="text-center text-gray-500">
            Loading health score analysis...
          </div>
        </CardContent>
      </Card>
    );
  }

  const weeklyTrend = calculateWeeklyTrend(historicalScores);

  const getScoreColor = (score: number) => {
    if (score >= 85) return 'text-green-600';
    if (score >= 70) return 'text-blue-600';
    if (score >= 50) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getScoreBackground = (score: number) => {
    if (score >= 85) return 'bg-green-50 border-green-200';
    if (score >= 70) return 'bg-blue-50 border-blue-200';
    if (score >= 50) return 'bg-yellow-50 border-yellow-200';
    return 'bg-red-50 border-red-200';
  };

  const getTrendIcon = () => {
    switch (currentScore.trend) {
      case 'improving':
        return <TrendingUp className="h-5 w-5 text-green-600" />;
      case 'declining':
        return <TrendingDown className="h-5 w-5 text-red-600" />;
      default:
        return <Minus className="h-5 w-5 text-gray-600" />;
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'excellent':
        return <CheckCircle className="h-4 w-4 text-green-600" />;
      case 'good':
        return <CheckCircle className="h-4 w-4 text-blue-600" />;
      case 'fair':
        return <AlertTriangle className="h-4 w-4 text-yellow-600" />;
      default:
        return <AlertTriangle className="h-4 w-4 text-red-600" />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Main Health Score */}
      <Card className={`${getScoreBackground(currentScore.overall)} border-2`}>
        <CardHeader className="pb-4">
          <CardTitle className="flex items-center justify-between">
            <span className="text-xl font-bold">Daily Health Score</span>
            <div className="flex items-center gap-2">
              {getTrendIcon()}
              <span className="text-sm font-medium capitalize">{currentScore.trend}</span>
            </div>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center mb-6">
            <div className="relative">
              <div className="w-32 h-32 rounded-full border-8 border-gray-200 flex items-center justify-center bg-white shadow-inner">
                <div className={`text-4xl font-bold ${getScoreColor(currentScore.overall)}`}>
                  {currentScore.overall}
                </div>
              </div>
              <div className="absolute inset-0 rounded-full border-8 border-transparent"
                style={{
                  background: `conic-gradient(${
                    currentScore.overall >= 85 ? '#22c55e' :
                    currentScore.overall >= 70 ? '#3b82f6' :
                    currentScore.overall >= 50 ? '#f59e0b' : '#ef4444'
                  } ${currentScore.overall * 3.6}deg, transparent 0deg)`,
                  mask: 'radial-gradient(circle closest-side, transparent 70%, black 71%)'
                }}
              />
            </div>
          </div>

          {/* Weekly Trend */}
          {weeklyTrend.direction !== 'stable' && (
            <div className="text-center mb-4">
              <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-sm font-medium ${
                weeklyTrend.direction === 'up' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
              }`}>
                {weeklyTrend.direction === 'up' ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />}
                {weeklyTrend.percentage}% {weeklyTrend.direction === 'up' ? 'improvement' : 'decline'} this week
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Score Breakdown */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <Moon className="h-5 w-5 text-purple-600" />
                <span className="font-medium">Sleep</span>
              </div>
              {getStatusIcon(currentScore.breakdown.sleep.status)}
            </div>
            <div className="text-2xl font-bold text-purple-600">
              {currentScore.breakdown.sleep.score}
            </div>
            <div className="text-xs text-gray-500 mt-1">
              {Math.round(currentScore.breakdown.sleep.weight * 100)}% of total score
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <Heart className="h-5 w-5 text-red-600" />
                <span className="font-medium">Recovery</span>
              </div>
              {getStatusIcon(currentScore.breakdown.recovery.status)}
            </div>
            <div className="text-2xl font-bold text-red-600">
              {currentScore.breakdown.recovery.score}
            </div>
            <div className="text-xs text-gray-500 mt-1">
              {Math.round(currentScore.breakdown.recovery.weight * 100)}% of total score
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <Activity className="h-5 w-5 text-green-600" />
                <span className="font-medium">Activity</span>
              </div>
              {getStatusIcon(currentScore.breakdown.activity.status)}
            </div>
            <div className="text-2xl font-bold text-green-600">
              {currentScore.breakdown.activity.score}
            </div>
            <div className="text-xs text-gray-500 mt-1">
              {Math.round(currentScore.breakdown.activity.weight * 100)}% of total score
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <Zap className="h-5 w-5 text-orange-600" />
                <span className="font-medium">Readiness</span>
              </div>
              {getStatusIcon(currentScore.breakdown.readiness.status)}
            </div>
            <div className="text-2xl font-bold text-orange-600">
              {currentScore.breakdown.readiness.score}
            </div>
            <div className="text-xs text-gray-500 mt-1">
              {Math.round(currentScore.breakdown.readiness.weight * 100)}% of total score
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Insights and Recommendations */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Insights */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Target className="h-5 w-5" />
              Health Insights
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {currentScore.insights.length > 0 ? (
                currentScore.insights.map((insight, index) => (
                  <div key={index} className="flex items-start gap-3 p-3 bg-blue-50 rounded-lg border-l-4 border-blue-400">
                    <div className="text-sm text-blue-800">
                      {insight}
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-gray-500 text-center py-4">
                  No specific insights available yet. Keep tracking for personalized recommendations!
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Recommendations */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CheckCircle className="h-5 w-5" />
              Recommendations
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {currentScore.recommendations.length > 0 ? (
                currentScore.recommendations.map((recommendation, index) => (
                  <div key={index} className="flex items-start gap-3 p-3 bg-green-50 rounded-lg border-l-4 border-green-400">
                    <CheckCircle className="h-4 w-4 text-green-600 mt-0.5 flex-shrink-0" />
                    <div className="text-sm text-green-800">
                      {recommendation}
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-gray-500 text-center py-4">
                  Great job! No specific recommendations needed right now.
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Score History */}
      {historicalScores.length > 1 && (
        <Card>
          <CardHeader>
            <CardTitle>Health Score Trend</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-end gap-2 h-32">
              {historicalScores.slice(-14).map((score, index) => (
                <div
                  key={index}
                  className="flex-1 flex flex-col items-center"
                >
                  <div
                    className={`w-full rounded-t-sm ${getScoreColor(score.overall).replace('text-', 'bg-')}`}
                    style={{ height: `${(score.overall / 100) * 100}%` }}
                  />
                  <div className="text-xs text-gray-500 mt-1">
                    {index === historicalScores.slice(-14).length - 1 ? 'Today' : `${historicalScores.slice(-14).length - 1 - index}d`}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}