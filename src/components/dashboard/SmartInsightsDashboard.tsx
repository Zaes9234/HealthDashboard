'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { SmartInsightsEngine, SmartInsight, PersonalizedRecommendation } from '@/lib/smart-insights';
import { HealthScore } from '@/lib/health-score';
import { SleepData, MovementData, HeartRateData, GlucoseData } from '@/types/ultrahuman';
import {
  AlertTriangle,
  CheckCircle,
  TrendingUp,
  Lightbulb,
  Target,
  Award,
  Clock,
  ArrowRight,
  Star,
  Brain,
  Zap,
  Shield
} from 'lucide-react';

interface SmartInsightsDashboardProps {
  sleepData: SleepData[];
  movementData: MovementData[];
  heartRateData: HeartRateData[];
  glucoseData: GlucoseData[];
  healthScores: HealthScore[];
}

export function SmartInsightsDashboard({
  sleepData,
  movementData,
  heartRateData,
  glucoseData,
  healthScores
}: SmartInsightsDashboardProps) {
  const [insights, setInsights] = useState<SmartInsight[]>([]);
  const [recommendations, setRecommendations] = useState<PersonalizedRecommendation[]>([]);
  const [activeTab, setActiveTab] = useState<'insights' | 'recommendations'>('insights');

  useEffect(() => {
    const generatedInsights = SmartInsightsEngine.generateInsights(
      sleepData,
      movementData,
      heartRateData,
      glucoseData,
      healthScores
    );

    const generatedRecommendations = SmartInsightsEngine.generateRecommendations(
      sleepData,
      movementData,
      heartRateData,
      healthScores
    );

    setInsights(generatedInsights);
    setRecommendations(generatedRecommendations);
  }, [sleepData, movementData, heartRateData, glucoseData, healthScores]);

  const getInsightIcon = (type: string, severity: string) => {
    switch (type) {
      case 'alert':
        return <AlertTriangle className={`h-5 w-5 ${severity === 'high' ? 'text-red-600' : severity === 'medium' ? 'text-orange-600' : 'text-yellow-600'}`} />;
      case 'achievement':
        return <Award className="h-5 w-5 text-green-600" />;
      case 'pattern':
        return <TrendingUp className="h-5 w-5 text-blue-600" />;
      case 'prediction':
        return <Brain className="h-5 w-5 text-purple-600" />;
      default:
        return <Lightbulb className="h-5 w-5 text-blue-600" />;
    }
  };

  const getInsightBackground = (type: string, severity: string) => {
    switch (type) {
      case 'alert':
        return severity === 'high' ? 'bg-red-50 border-red-200' : severity === 'medium' ? 'bg-orange-50 border-orange-200' : 'bg-yellow-50 border-yellow-200';
      case 'achievement':
        return 'bg-green-50 border-green-200';
      case 'pattern':
        return 'bg-blue-50 border-blue-200';
      case 'prediction':
        return 'bg-purple-50 border-purple-200';
      default:
        return 'bg-gray-50 border-gray-200';
    }
  };

  const getPriorityIcon = (priority: string) => {
    switch (priority) {
      case 'high':
        return <Zap className="h-4 w-4 text-red-600" />;
      case 'medium':
        return <Target className="h-4 w-4 text-orange-600" />;
      default:
        return <Shield className="h-4 w-4 text-blue-600" />;
    }
  };

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'easy':
        return 'text-green-600 bg-green-100';
      case 'moderate':
        return 'text-orange-600 bg-orange-100';
      default:
        return 'text-red-600 bg-red-100';
    }
  };

  return (
    <div className="space-y-6">
      {/* Tab Navigation */}
      <div className="flex space-x-1 bg-gray-100 p-1 rounded-lg">
        <button
          onClick={() => setActiveTab('insights')}
          className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors ${
            activeTab === 'insights'
              ? 'bg-white text-blue-600 shadow-sm'
              : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          <div className="flex items-center justify-center gap-2">
            <Brain className="h-4 w-4" />
            Smart Insights ({insights.length})
          </div>
        </button>
        <button
          onClick={() => setActiveTab('recommendations')}
          className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors ${
            activeTab === 'recommendations'
              ? 'bg-white text-blue-600 shadow-sm'
              : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          <div className="flex items-center justify-center gap-2">
            <Target className="h-4 w-4" />
            Recommendations ({recommendations.length})
          </div>
        </button>
      </div>

      {/* Insights Tab */}
      {activeTab === 'insights' && (
        <div className="space-y-4">
          {insights.length > 0 ? (
            insights.map((insight, index) => (
              <Card key={insight.id} className={`${getInsightBackground(insight.type, insight.severity)} border-l-4`}>
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-3 flex-1">
                      {getInsightIcon(insight.type, insight.severity)}
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="font-semibold text-gray-900">{insight.title}</h3>
                          <span className="text-xs px-2 py-1 bg-white rounded-full capitalize font-medium">
                            {insight.type}
                          </span>
                        </div>
                        <p className="text-sm text-gray-700 mb-2">{insight.description}</p>

                        {insight.actions && insight.actions.length > 0 && (
                          <div className="mt-3">
                            <p className="text-xs font-medium text-gray-600 mb-2">Action Items:</p>
                            <ul className="space-y-1">
                              {insight.actions.map((action, actionIndex) => (
                                <li key={actionIndex} className="flex items-center gap-2 text-sm">
                                  <ArrowRight className="h-3 w-3 text-gray-400" />
                                  {action}
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}

                        <div className="flex items-center gap-4 mt-3 text-xs text-gray-500">
                          <span className="flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {insight.timeframe.replace('_', ' ')}
                          </span>
                          <span className="flex items-center gap-1">
                            <Star className="h-3 w-3" />
                            {insight.confidence}% confidence
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          ) : (
            <Card>
              <CardContent className="p-6 text-center">
                <Brain className="h-12 w-12 text-gray-400 mx-auto mb-3" />
                <p className="text-gray-500">No insights available yet. Keep tracking your health data for personalized insights!</p>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* Recommendations Tab */}
      {activeTab === 'recommendations' && (
        <div className="space-y-4">
          {recommendations.length > 0 ? (
            recommendations.map((rec, index) => (
              <Card key={rec.id} className="hover:shadow-md transition-shadow">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-3 flex-1">
                      {getPriorityIcon(rec.priority)}
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="font-semibold text-gray-900">{rec.title}</h3>
                          <span className={`text-xs px-2 py-1 rounded-full capitalize font-medium ${
                            rec.priority === 'high' ? 'bg-red-100 text-red-700' :
                            rec.priority === 'medium' ? 'bg-orange-100 text-orange-700' :
                            'bg-blue-100 text-blue-700'
                          }`}>
                            {rec.priority} priority
                          </span>
                          <span className={`text-xs px-2 py-1 rounded-full capitalize font-medium ${getDifficultyColor(rec.difficulty)}`}>
                            {rec.difficulty}
                          </span>
                        </div>

                        <p className="text-sm text-gray-700 mb-2">{rec.description}</p>

                        <div className="bg-blue-50 p-3 rounded-lg mb-3">
                          <p className="text-sm font-medium text-blue-900 mb-1">Expected Benefits:</p>
                          <p className="text-sm text-blue-800">{rec.expectedBenefit}</p>
                          <p className="text-xs text-blue-600 mt-1">Results in: {rec.timeToSeeResults}</p>
                        </div>

                        <div className="space-y-2">
                          <p className="text-xs font-medium text-gray-600">Specific Actions:</p>
                          {rec.specificActions.map((action, actionIndex) => (
                            <div key={actionIndex} className="flex items-start gap-2 p-2 bg-gray-50 rounded">
                              <CheckCircle className="h-4 w-4 text-green-600 mt-0.5 flex-shrink-0" />
                              <div className="flex-1">
                                <p className="text-sm font-medium">{action.action}</p>
                                <div className="flex gap-4 text-xs text-gray-500 mt-1">
                                  <span>⏰ {action.timing}</span>
                                  <span>🔄 {action.frequency}</span>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          ) : (
            <Card>
              <CardContent className="p-6 text-center">
                <Target className="h-12 w-12 text-gray-400 mx-auto mb-3" />
                <p className="text-gray-500">No specific recommendations yet. Your health metrics look good!</p>
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}