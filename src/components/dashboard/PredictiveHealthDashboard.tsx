'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { PredictiveHealthEngine, HealthPrediction, HealthAlert, RiskAssessment, HealthTrend } from '@/lib/predictive-health';
import { SleepData, MovementData, HeartRateData, GlucoseData } from '@/types/ultrahuman';
import { HealthScore } from '@/lib/health-score';
import {
  AlertTriangle,
  TrendingUp,
  TrendingDown,
  Shield,
  Target,
  Clock,
  Zap,
  Brain,
  Heart,
  Activity,
  Moon,
  Gauge,
  Bell,
  CheckCircle,
  XCircle,
  Info,
  ArrowUp,
  ArrowDown,
  Minus,
  Star,
  Calendar,
  BarChart3
} from 'lucide-react';

interface PredictiveHealthDashboardProps {
  sleepData: SleepData[];
  movementData: MovementData[];
  heartRateData: HeartRateData[];
  glucoseData: GlucoseData[];
  healthScores: HealthScore[];
}

export function PredictiveHealthDashboard({
  sleepData,
  movementData,
  heartRateData,
  glucoseData,
  healthScores
}: PredictiveHealthDashboardProps) {
  const [predictions, setPredictions] = useState<HealthPrediction[]>([]);
  const [alerts, setAlerts] = useState<HealthAlert[]>([]);
  const [risks, setRisks] = useState<RiskAssessment[]>([]);
  const [trends, setTrends] = useState<HealthTrend[]>([]);
  const [activeTab, setActiveTab] = useState<'predictions' | 'alerts' | 'risks' | 'trends'>('predictions');

  useEffect(() => {
    if (sleepData.length > 0) {
      const generatedPredictions = PredictiveHealthEngine.generatePredictions(
        sleepData,
        movementData,
        heartRateData,
        glucoseData,
        healthScores
      );

      const generatedAlerts = PredictiveHealthEngine.generateHealthAlerts(
        sleepData,
        movementData,
        heartRateData,
        glucoseData,
        healthScores
      );

      const riskAssessments = PredictiveHealthEngine.assessHealthRisks(
        sleepData,
        movementData,
        heartRateData,
        glucoseData
      );

      const healthTrends = PredictiveHealthEngine.analyzeHealthTrends(
        sleepData,
        movementData,
        heartRateData,
        healthScores
      );

      setPredictions(generatedPredictions);
      setAlerts(generatedAlerts);
      setRisks(riskAssessments);
      setTrends(healthTrends);
    }
  }, [sleepData, movementData, heartRateData, glucoseData, healthScores]);

  const getPredictionIcon = (type: string) => {
    switch (type) {
      case 'wellness': return <Star className="h-5 w-5 text-blue-600" />;
      case 'performance': return <Zap className="h-5 w-5 text-green-600" />;
      case 'risk': return <AlertTriangle className="h-5 w-5 text-red-600" />;
      case 'recovery': return <Heart className="h-5 w-5 text-purple-600" />;
      default: return <Target className="h-5 w-5 text-gray-600" />;
    }
  };

  const getPredictionBackground = (type: string, severity: string) => {
    if (severity === 'critical') return 'bg-red-50 border-red-200';
    if (severity === 'high') return 'bg-orange-50 border-orange-200';
    if (severity === 'medium') return 'bg-yellow-50 border-yellow-200';

    switch (type) {
      case 'wellness': return 'bg-blue-50 border-blue-200';
      case 'performance': return 'bg-green-50 border-green-200';
      case 'risk': return 'bg-red-50 border-red-200';
      case 'recovery': return 'bg-purple-50 border-purple-200';
      default: return 'bg-gray-50 border-gray-200';
    }
  };

  const getAlertIcon = (severity: string) => {
    switch (severity) {
      case 'critical': return <XCircle className="h-5 w-5 text-red-600" />;
      case 'warning': return <AlertTriangle className="h-5 w-5 text-orange-600" />;
      case 'info': return <Info className="h-5 w-5 text-blue-600" />;
      default: return <Bell className="h-5 w-5 text-gray-600" />;
    }
  };

  const getRiskColor = (risk: string) => {
    switch (risk) {
      case 'critical': return 'text-red-600 bg-red-100';
      case 'high': return 'text-orange-600 bg-orange-100';
      case 'moderate': return 'text-yellow-600 bg-yellow-100';
      default: return 'text-green-600 bg-green-100';
    }
  };

  const getTrendIcon = (direction: string) => {
    switch (direction) {
      case 'improving': return <TrendingUp className="h-4 w-4 text-green-600" />;
      case 'declining': return <TrendingDown className="h-4 w-4 text-red-600" />;
      default: return <Minus className="h-4 w-4 text-gray-600" />;
    }
  };

  const getTimeframeDisplay = (timeframe: string) => {
    switch (timeframe) {
      case 'next_24h': return '24 hours';
      case 'next_3d': return '3 days';
      case 'next_week': return '1 week';
      case 'next_month': return '1 month';
      default: return timeframe;
    }
  };

  return (
    <div className="space-y-6">
      {/* Tab Navigation */}
      <div className="flex space-x-1 bg-gray-100 p-1 rounded-lg">
        {[
          { id: 'predictions', label: 'Health Predictions', icon: Brain },
          { id: 'alerts', label: 'Active Alerts', icon: Bell },
          { id: 'risks', label: 'Risk Assessment', icon: Shield },
          { id: 'trends', label: 'Health Trends', icon: BarChart3 }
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
              {id === 'alerts' && alerts.length > 0 && (
                <span className="bg-red-500 text-white text-xs rounded-full px-2 py-0.5 ml-1">
                  {alerts.length}
                </span>
              )}
            </div>
          </button>
        ))}
      </div>

      {/* Health Predictions Tab */}
      {activeTab === 'predictions' && (
        <div className="space-y-4">
          {predictions.length > 0 ? (
            predictions.map((prediction) => (
              <Card key={prediction.id} className={`${getPredictionBackground(prediction.type, prediction.severity)} border-l-4`}>
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-3 flex-1">
                      {getPredictionIcon(prediction.type)}
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="font-semibold text-gray-900">{prediction.title}</h3>
                          <span className={`text-xs px-2 py-1 rounded-full capitalize font-medium ${
                            prediction.severity === 'critical' ? 'bg-red-100 text-red-700' :
                            prediction.severity === 'high' ? 'bg-orange-100 text-orange-700' :
                            prediction.severity === 'medium' ? 'bg-yellow-100 text-yellow-700' :
                            'bg-blue-100 text-blue-700'
                          }`}>
                            {prediction.severity}
                          </span>
                          <span className="text-xs px-2 py-1 bg-white rounded-full capitalize font-medium">
                            {prediction.type}
                          </span>
                        </div>

                        <p className="text-sm text-gray-700 mb-3">{prediction.description}</p>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-3">
                          <div className="space-y-2">
                            <p className="text-xs font-medium text-gray-600">Likelihood & Timeline:</p>
                            <div className="flex items-center gap-3 text-sm">
                              <span className="flex items-center gap-1">
                                <Gauge className="h-3 w-3" />
                                {prediction.likelihood}% likely
                              </span>
                              <span className="flex items-center gap-1">
                                <Clock className="h-3 w-3" />
                                {getTimeframeDisplay(prediction.timeframe)}
                              </span>
                              <span className="flex items-center gap-1">
                                <Star className="h-3 w-3" />
                                {prediction.confidence}% confidence
                              </span>
                            </div>
                          </div>

                          <div className="space-y-2">
                            <p className="text-xs font-medium text-gray-600">Based on:</p>
                            <div className="flex flex-wrap gap-1">
                              {prediction.basedOn.map((metric, index) => (
                                <span key={index} className="text-xs bg-gray-100 px-2 py-1 rounded">
                                  {metric}
                                </span>
                              ))}
                            </div>
                          </div>
                        </div>

                        <div className="space-y-2">
                          <p className="text-xs font-medium text-gray-600">Preventative Actions:</p>
                          <ul className="space-y-1">
                            {prediction.preventativeActions.map((action, index) => (
                              <li key={index} className="flex items-center gap-2 text-sm">
                                <CheckCircle className="h-3 w-3 text-green-600" />
                                {action}
                              </li>
                            ))}
                          </ul>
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
                <p className="text-gray-500">No health predictions available. Keep tracking your data for AI-powered insights!</p>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* Health Alerts Tab */}
      {activeTab === 'alerts' && (
        <div className="space-y-4">
          {alerts.length > 0 ? (
            alerts.map((alert) => (
              <Card key={alert.id} className={`border-l-4 ${
                alert.severity === 'critical' ? 'border-red-500 bg-red-50' :
                alert.severity === 'warning' ? 'border-orange-500 bg-orange-50' :
                'border-blue-500 bg-blue-50'
              }`}>
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-3 flex-1">
                      {getAlertIcon(alert.severity)}
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="font-semibold text-gray-900">{alert.title}</h3>
                          <span className={`text-xs px-2 py-1 rounded-full capitalize font-medium ${
                            alert.severity === 'critical' ? 'bg-red-100 text-red-700' :
                            alert.severity === 'warning' ? 'bg-orange-100 text-orange-700' :
                            'bg-blue-100 text-blue-700'
                          }`}>
                            {alert.severity}
                          </span>
                          <span className="text-xs px-2 py-1 bg-white rounded-full capitalize font-medium">
                            {alert.category}
                          </span>
                        </div>

                        <p className="text-sm text-gray-700 mb-2">{alert.message}</p>

                        <div className="flex items-center gap-4 mb-3 text-xs text-gray-500">
                          <span className="flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {new Date(alert.timestamp).toLocaleDateString()}
                          </span>
                          <span className="flex items-center gap-1">
                            {getTrendIcon(alert.trend)}
                            {alert.trend}
                          </span>
                          {alert.actionRequired && (
                            <span className="text-red-600 font-medium">Action Required</span>
                          )}
                        </div>

                        {alert.suggestedActions.length > 0 && (
                          <div className="space-y-2">
                            <p className="text-xs font-medium text-gray-600">Suggested Actions:</p>
                            <ul className="space-y-1">
                              {alert.suggestedActions.map((action, index) => (
                                <li key={index} className="flex items-center gap-2 text-sm">
                                  <Target className="h-3 w-3 text-blue-600" />
                                  {action}
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          ) : (
            <Card>
              <CardContent className="p-6 text-center">
                <CheckCircle className="h-12 w-12 text-green-400 mx-auto mb-3" />
                <p className="text-gray-500">No active health alerts. Your metrics are looking good!</p>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* Risk Assessment Tab */}
      {activeTab === 'risks' && (
        <div className="space-y-4">
          {risks.map((risk, index) => (
            <Card key={index}>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span>{risk.category}</span>
                  <span className={`text-sm px-3 py-1 rounded-full capitalize font-medium ${getRiskColor(risk.currentRisk)}`}>
                    {risk.currentRisk} Risk
                  </span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center gap-4">
                    <div className="flex-1">
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div
                          className={`h-2 rounded-full ${
                            risk.currentRisk === 'critical' ? 'bg-red-600' :
                            risk.currentRisk === 'high' ? 'bg-orange-600' :
                            risk.currentRisk === 'moderate' ? 'bg-yellow-600' :
                            'bg-green-600'
                          }`}
                          style={{ width: `${risk.riskScore}%` }}
                        />
                      </div>
                    </div>
                    <span className="text-sm font-medium">{risk.riskScore}/100</span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {risk.riskFactors.length > 0 && (
                      <div>
                        <h4 className="font-medium text-red-700 mb-2">Risk Factors:</h4>
                        <ul className="space-y-1">
                          {risk.riskFactors.map((factor, factorIndex) => (
                            <li key={factorIndex} className="flex items-center gap-2 text-sm text-red-600">
                              <XCircle className="h-3 w-3" />
                              {factor}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {risk.protectiveFactors.length > 0 && (
                      <div>
                        <h4 className="font-medium text-green-700 mb-2">Protective Factors:</h4>
                        <ul className="space-y-1">
                          {risk.protectiveFactors.map((factor, factorIndex) => (
                            <li key={factorIndex} className="flex items-center gap-2 text-sm text-green-600">
                              <CheckCircle className="h-3 w-3" />
                              {factor}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>

                  <div className="space-y-3">
                    <div>
                      <h4 className="font-medium text-gray-700 mb-2">Recommendations:</h4>
                      <ul className="space-y-1">
                        {risk.recommendations.map((rec, recIndex) => (
                          <li key={recIndex} className="flex items-center gap-2 text-sm text-blue-700">
                            <Target className="h-3 w-3" />
                            {rec}
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div>
                      <h4 className="font-medium text-gray-700 mb-2">Monitoring Plan:</h4>
                      <ul className="space-y-1">
                        {risk.monitoringPlan.map((plan, planIndex) => (
                          <li key={planIndex} className="flex items-center gap-2 text-sm text-gray-600">
                            <Calendar className="h-3 w-3" />
                            {plan}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Health Trends Tab */}
      {activeTab === 'trends' && (
        <div className="space-y-4">
          {trends.length > 0 ? (
            trends.map((trend, index) => (
              <Card key={index}>
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-3 flex-1">
                      {getTrendIcon(trend.direction)}
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="font-semibold text-gray-900">{trend.metric}</h3>
                          <span className={`text-xs px-2 py-1 rounded-full capitalize font-medium ${
                            trend.direction === 'improving' ? 'bg-green-100 text-green-700' :
                            trend.direction === 'declining' ? 'bg-red-100 text-red-700' :
                            'bg-gray-100 text-gray-700'
                          }`}>
                            {trend.direction}
                          </span>
                          <span className={`text-xs px-2 py-1 rounded-full capitalize font-medium ${
                            trend.significance === 'major' ? 'bg-purple-100 text-purple-700' :
                            trend.significance === 'moderate' ? 'bg-blue-100 text-blue-700' :
                            'bg-gray-100 text-gray-700'
                          }`}>
                            {trend.significance}
                          </span>
                        </div>

                        <p className="text-sm text-gray-700 mb-2">{trend.projectedOutcome}</p>

                        <div className="flex items-center gap-4 text-xs text-gray-500">
                          <span className="flex items-center gap-1">
                            {trend.direction === 'improving' ? <ArrowUp className="h-3 w-3" /> :
                             trend.direction === 'declining' ? <ArrowDown className="h-3 w-3" /> :
                             <Minus className="h-3 w-3" />}
                            {trend.changePercentage.toFixed(1)}% change
                          </span>
                          <span>
                            Range: {trend.confidenceInterval.min.toFixed(1)} - {trend.confidenceInterval.max.toFixed(1)}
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
                <BarChart3 className="h-12 w-12 text-gray-400 mx-auto mb-3" />
                <p className="text-gray-500">No significant health trends detected yet. Keep tracking for trend analysis!</p>
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}