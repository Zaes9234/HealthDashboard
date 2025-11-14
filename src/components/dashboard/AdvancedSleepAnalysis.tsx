'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { SleepAnalyzer, SleepAnalysis } from '@/lib/sleep-analysis';
import { SleepData } from '@/types/ultrahuman';
import {
  Moon,
  Brain,
  Eye,
  Activity,
  Clock,
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  CheckCircle,
  Lightbulb,
  Target,
  Timer,
  BarChart3,
  Zap,
  Thermometer,
  Calendar,
  Star,
  Award,
  Shield
} from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, BarChart, Bar } from 'recharts';

interface AdvancedSleepAnalysisProps {
  sleepData: SleepData[];
}

export function AdvancedSleepAnalysis({ sleepData }: AdvancedSleepAnalysisProps) {
  const [analysis, setAnalysis] = useState<SleepAnalysis | null>(null);
  const [activeTab, setActiveTab] = useState<'stages' | 'quality' | 'patterns' | 'trends'>('stages');

  useEffect(() => {
    if (sleepData.length > 0) {
      const sleepAnalysis = SleepAnalyzer.analyzeSleep(sleepData);
      setAnalysis(sleepAnalysis);
    }
  }, [sleepData]);

  if (!analysis) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="text-center text-gray-500">
            Loading advanced sleep analysis...
          </div>
        </CardContent>
      </Card>
    );
  }

  const getStageColor = (stage: string) => {
    switch (stage) {
      case 'light': return '#93C5FD'; // Light blue
      case 'deep': return '#3B82F6'; // Deep blue
      case 'rem': return '#8B5CF6'; // Purple
      case 'awake': return '#EF4444'; // Red
      default: return '#6B7280';
    }
  };

  const getQualityColor = (quality: string) => {
    switch (quality) {
      case 'excellent': return 'text-green-600';
      case 'good': return 'text-blue-600';
      case 'fair': return 'text-yellow-600';
      default: return 'text-red-600';
    }
  };

  const getQualityIcon = (quality: string) => {
    switch (quality) {
      case 'excellent': return <Award className="h-4 w-4 text-green-600" />;
      case 'good': return <CheckCircle className="h-4 w-4 text-blue-600" />;
      case 'fair': return <AlertTriangle className="h-4 w-4 text-yellow-600" />;
      default: return <AlertTriangle className="h-4 w-4 text-red-600" />;
    }
  };

  // Prepare data for charts
  const stageData = [
    { name: 'Light Sleep', value: analysis.stageBreakdown.light.percentage, duration: analysis.stageBreakdown.light.duration },
    { name: 'Deep Sleep', value: analysis.stageBreakdown.deep.percentage, duration: analysis.stageBreakdown.deep.duration },
    { name: 'REM Sleep', value: analysis.stageBreakdown.rem.percentage, duration: analysis.stageBreakdown.rem.duration },
    { name: 'Awake', value: analysis.stageBreakdown.awake.percentage, duration: analysis.stageBreakdown.awake.duration }
  ];

  const efficiencyTrendData = analysis.sleepEfficiencyTrend.map((efficiency, index) => ({
    day: index + 1,
    efficiency
  }));

  const qualityMetricsData = [
    { metric: 'Sleep Latency', value: analysis.qualityMetrics.sleepLatency, unit: 'min', optimal: '5-20 min' },
    { metric: 'Wakeup Count', value: analysis.qualityMetrics.wakeupCount, unit: '', optimal: '0-2' },
    { metric: 'Fragmentation', value: analysis.qualityMetrics.sleepFragmentation, unit: '%', optimal: '<15%' },
    { metric: 'Temp Variation', value: analysis.qualityMetrics.temperatureVariation, unit: '°F', optimal: '0.5-2°F' },
    { metric: 'Sleep Debt', value: analysis.qualityMetrics.sleepDebt, unit: 'hrs', optimal: '<2 hrs' },
    { metric: 'Circadian Align', value: analysis.qualityMetrics.circadianAlignment, unit: '%', optimal: '80-100%' }
  ];

  return (
    <div className="space-y-6">
      {/* Navigation Tabs */}
      <div className="flex space-x-1 bg-gray-100 p-1 rounded-lg">
        {[
          { id: 'stages', label: 'Sleep Stages', icon: Moon },
          { id: 'quality', label: 'Quality Metrics', icon: Star },
          { id: 'patterns', label: 'Sleep Patterns', icon: Calendar },
          { id: 'trends', label: 'Trends & Analysis', icon: TrendingUp }
        ].map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setActiveTab(id as any)}
            className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors ${
              activeTab === id
                ? 'bg-white text-blue-600 shadow-sm'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <div className="flex items-center justify-center gap-2">
              <Icon className="h-4 w-4" />
              {label}
            </div>
          </button>
        ))}
      </div>

      {/* Sleep Stages Tab */}
      {activeTab === 'stages' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Sleep Stage Breakdown */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Moon className="h-5 w-5" />
                  Sleep Stage Distribution
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={stageData}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={100}
                        paddingAngle={2}
                        dataKey="value"
                      >
                        {stageData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={getStageColor(entry.name.toLowerCase().split(' ')[0])} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(value: any) => [`${value.toFixed(1)}%`, 'Percentage']} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            {/* Stage Quality Breakdown */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Target className="h-5 w-5" />
                  Stage Quality Assessment
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {Object.entries(analysis.stageBreakdown).map(([stage, data]) => (
                    <div key={stage} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <div className="flex items-center gap-3">
                        <div
                          className="w-4 h-4 rounded-full"
                          style={{ backgroundColor: getStageColor(stage) }}
                        />
                        <div>
                          <p className="font-medium capitalize">{stage === 'rem' ? 'REM' : stage} Sleep</p>
                          <p className="text-sm text-gray-600">
                            {(data.duration / 60).toFixed(1)}h ({data.percentage.toFixed(1)}%)
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {getQualityIcon(data.quality)}
                        <span className={`text-sm font-medium capitalize ${getQualityColor(data.quality)}`}>
                          {data.quality}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Stage Insights */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Brain className="h-5 w-5" />
                Sleep Stage Insights
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-3">
                  <h4 className="font-medium text-gray-900">Deep Sleep Analysis</h4>
                  <div className="p-3 bg-blue-50 rounded-lg border-l-4 border-blue-400">
                    <p className="text-sm text-blue-800">
                      Deep sleep represents {analysis.stageBreakdown.deep.percentage.toFixed(1)}% of your total sleep.
                      This stage is crucial for physical recovery, immune function, and memory consolidation.
                    </p>
                  </div>
                </div>
                <div className="space-y-3">
                  <h4 className="font-medium text-gray-900">REM Sleep Analysis</h4>
                  <div className="p-3 bg-purple-50 rounded-lg border-l-4 border-purple-400">
                    <p className="text-sm text-purple-800">
                      REM sleep comprises {analysis.stageBreakdown.rem.percentage.toFixed(1)}% of your sleep.
                      This stage is essential for emotional processing, creativity, and learning.
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Quality Metrics Tab */}
      {activeTab === 'quality' && (
        <div className="space-y-6">
          {/* Quality Metrics Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {qualityMetricsData.map((metric, index) => (
              <Card key={index}>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="font-medium text-gray-900">{metric.metric}</h3>
                    <Timer className="h-4 w-4 text-gray-500" />
                  </div>
                  <div className="text-2xl font-bold text-blue-600">
                    {metric.value.toFixed(metric.metric === 'Wakeup Count' ? 1 : 0)}{metric.unit}
                  </div>
                  <div className="text-xs text-gray-500 mt-1">
                    Optimal: {metric.optimal}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Quality Metrics Chart */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="h-5 w-5" />
                Sleep Quality Metrics
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={qualityMetricsData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis
                      dataKey="metric"
                      angle={-45}
                      textAnchor="end"
                      height={80}
                      fontSize={12}
                    />
                    <YAxis />
                    <Tooltip />
                    <Bar dataKey="value" fill="#3B82F6" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          {/* Quality Insights */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Lightbulb className="h-5 w-5" />
                Quality Insights
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {analysis.insights.map((insight, index) => (
                  <div key={index} className="flex items-start gap-3 p-3 bg-blue-50 rounded-lg border-l-4 border-blue-400">
                    <div className="text-sm text-blue-800">{insight}</div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Sleep Patterns Tab */}
      {activeTab === 'patterns' && (
        <div className="space-y-6">
          {/* Pattern Metrics */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4 text-purple-600" />
                    <span className="font-medium">Bedtime</span>
                  </div>
                </div>
                <div className="text-2xl font-bold text-purple-600">
                  {analysis.sleepPattern.bedtimeConsistency}%
                </div>
                <div className="text-xs text-gray-500 mt-1">Consistency</div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <Activity className="h-4 w-4 text-green-600" />
                    <span className="font-medium">Wake Time</span>
                  </div>
                </div>
                <div className="text-2xl font-bold text-green-600">
                  {analysis.sleepPattern.waketimeConsistency}%
                </div>
                <div className="text-xs text-gray-500 mt-1">Consistency</div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <Timer className="h-4 w-4 text-blue-600" />
                    <span className="font-medium">Duration</span>
                  </div>
                </div>
                <div className="text-2xl font-bold text-blue-600">
                  {analysis.sleepPattern.sleepDurationConsistency}%
                </div>
                <div className="text-xs text-gray-500 mt-1">Consistency</div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-orange-600" />
                    <span className="font-medium">Weekend Delay</span>
                  </div>
                </div>
                <div className="text-2xl font-bold text-orange-600">
                  {Math.abs(analysis.sleepPattern.weekendDelay)}m
                </div>
                <div className="text-xs text-gray-500 mt-1">Social Jet Lag</div>
              </CardContent>
            </Card>
          </div>

          {/* Chronotype */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Zap className="h-5 w-5" />
                Chronotype & Sleep Personality
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-4 p-4 bg-gradient-to-r from-blue-50 to-purple-50 rounded-lg">
                <div className="text-4xl">
                  {analysis.sleepPattern.chronotype === 'morning' ? '🌅' :
                   analysis.sleepPattern.chronotype === 'evening' ? '🌙' : '⚖️'}
                </div>
                <div>
                  <h3 className="text-lg font-semibold capitalize">
                    {analysis.sleepPattern.chronotype === 'morning' ? 'Morning Lark' :
                     analysis.sleepPattern.chronotype === 'evening' ? 'Night Owl' : 'Balanced Sleeper'}
                  </h3>
                  <p className="text-sm text-gray-600">
                    {analysis.sleepPattern.chronotype === 'morning'
                      ? 'You naturally prefer early bedtimes and wake times. Schedule important tasks in the morning for peak performance.'
                      : analysis.sleepPattern.chronotype === 'evening'
                      ? 'You naturally prefer later bedtimes and wake times. Your peak performance may be in the evening.'
                      : 'You have a balanced sleep schedule without strong morning or evening preferences.'}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Pattern Recommendations */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Target className="h-5 w-5" />
                Pattern Optimization
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {analysis.recommendations.filter(rec => rec.includes('consistent') || rec.includes('schedule')).map((recommendation, index) => (
                  <div key={index} className="flex items-start gap-3 p-3 bg-green-50 rounded-lg border-l-4 border-green-400">
                    <CheckCircle className="h-4 w-4 text-green-600 mt-0.5 flex-shrink-0" />
                    <div className="text-sm text-green-800">{recommendation}</div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Trends & Analysis Tab */}
      {activeTab === 'trends' && (
        <div className="space-y-6">
          {/* Sleep Efficiency Trend */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5" />
                Sleep Efficiency Trend (Last 14 Days)
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={efficiencyTrendData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="day" />
                    <YAxis domain={[0, 100]} />
                    <Tooltip formatter={(value) => [`${value}%`, 'Sleep Efficiency']} />
                    <Line
                      type="monotone"
                      dataKey="efficiency"
                      stroke="#3B82F6"
                      strokeWidth={2}
                      dot={{ fill: '#3B82F6', strokeWidth: 2, r: 4 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          {/* Alerts and Concerns */}
          {analysis.alertsAndConcerns.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <AlertTriangle className="h-5 w-5 text-orange-600" />
                  Alerts & Concerns
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {analysis.alertsAndConcerns.map((alert, index) => (
                    <div key={index} className="flex items-start gap-3 p-3 bg-orange-50 rounded-lg border-l-4 border-orange-400">
                      <AlertTriangle className="h-4 w-4 text-orange-600 mt-0.5 flex-shrink-0" />
                      <div className="text-sm text-orange-800">{alert}</div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Personalized Recommendations */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="h-5 w-5" />
                Personalized Sleep Recommendations
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {analysis.recommendations.map((recommendation, index) => (
                  <div key={index} className="flex items-start gap-3 p-3 bg-blue-50 rounded-lg border-l-4 border-blue-400">
                    <Lightbulb className="h-4 w-4 text-blue-600 mt-0.5 flex-shrink-0" />
                    <div className="text-sm text-blue-800">{recommendation}</div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Sleep Analysis Summary */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Star className="h-5 w-5" />
                Sleep Analysis Summary
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="text-center p-4 bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg">
                  <div className="text-2xl font-bold text-blue-600">
                    {Object.values(analysis.stageBreakdown).filter(stage => stage.quality === 'excellent' || stage.quality === 'good').length}/4
                  </div>
                  <div className="text-sm text-blue-800">Sleep Stages Optimized</div>
                </div>
                <div className="text-center p-4 bg-gradient-to-br from-green-50 to-green-100 rounded-lg">
                  <div className="text-2xl font-bold text-green-600">
                    {Math.round((analysis.sleepPattern.bedtimeConsistency + analysis.sleepPattern.waketimeConsistency) / 2)}%
                  </div>
                  <div className="text-sm text-green-800">Schedule Consistency</div>
                </div>
                <div className="text-center p-4 bg-gradient-to-br from-purple-50 to-purple-100 rounded-lg">
                  <div className="text-2xl font-bold text-purple-600">
                    {analysis.qualityMetrics.circadianAlignment}%
                  </div>
                  <div className="text-sm text-purple-800">Circadian Alignment</div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}