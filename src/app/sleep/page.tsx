'use client';

import { useState, useEffect } from 'react';
import { SleepData, MovementData, HeartRateData, GlucoseData } from '@/types/ultrahuman';
import { UltrahumanAPI, getDateRange } from '@/lib/ultrahuman-api';
import { SleepChart } from '@/components/charts/SleepChart';
import { AdvancedSleepAnalysis } from '@/components/dashboard/AdvancedSleepAnalysis';
import { SmartInsightsDashboard } from '@/components/dashboard/SmartInsightsDashboard';
import { HealthScoreCalculator } from '@/lib/health-score';
import { ArrowLeft, Calendar, Moon, Brain, BarChart3 } from 'lucide-react';
import Link from 'next/link';

export default function SleepPage() {
  const [sleepData, setSleepData] = useState<SleepData[]>([]);
  const [movementData, setMovementData] = useState<MovementData[]>([]);
  const [heartRateData, setHeartRateData] = useState<HeartRateData[]>([]);
  const [glucoseData, setGlucoseData] = useState<GlucoseData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dateRange, setDateRange] = useState(30);
  const [activeTab, setActiveTab] = useState<'overview' | 'analysis' | 'insights'>('overview');

  useEffect(() => {
    const fetchAllData = async () => {
      try {
        setLoading(true);
        setError(null);
        const { startDate, endDate } = getDateRange(dateRange);

        // Fetch all data for comprehensive analysis
        const [sleep, movement, heartRate, glucose] = await Promise.all([
          UltrahumanAPI.getSleepData(startDate, endDate),
          UltrahumanAPI.getMovementData(startDate, endDate),
          UltrahumanAPI.getHeartRateData(startDate, endDate),
          UltrahumanAPI.getGlucoseData(startDate, endDate)
        ]);

        setSleepData(sleep);
        setMovementData(movement);
        setHeartRateData(heartRate);
        setGlucoseData(glucose);
      } catch (err) {
        setError('Failed to fetch health data. Please check your API connection.');
        console.error('Error fetching health data:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchAllData();
  }, [dateRange]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800">
        <div className="container mx-auto px-4 py-8">
          <div className="animate-pulse">
            <div className="h-8 bg-gray-200 rounded w-1/4 mb-4"></div>
            <div className="h-4 bg-gray-200 rounded w-1/2 mb-8"></div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="h-96 bg-gray-200 rounded-lg"></div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800">
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <Link 
            href="/" 
            className="inline-flex items-center gap-2 text-blue-600 hover:text-blue-700 mb-4"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Dashboard
          </Link>
          
          <div className="flex items-center gap-3 mb-4">
            <Moon className="h-8 w-8 text-blue-600" />
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
              Sleep Analysis
            </h1>
          </div>
          
          <p className="text-gray-600 dark:text-gray-300 mb-6">
            Deep dive into your sleep patterns, stages, and recovery metrics with AI-powered insights
          </p>

          <div className="flex items-center gap-4 mb-6">
            <Calendar className="h-5 w-5 text-gray-500" />
            <div className="flex gap-2">
              {[7, 30, 90].map((days) => (
                <button
                  key={days}
                  onClick={() => setDateRange(days)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                    dateRange === days
                      ? 'bg-blue-600 text-white'
                      : 'bg-white text-gray-600 hover:bg-gray-50 border border-gray-200'
                  }`}
                >
                  {days} days
                </button>
              ))}
            </div>
          </div>

          {/* Tab Navigation */}
          <div className="flex space-x-1 bg-gray-100 p-1 rounded-lg mb-6">
            {[
              { id: 'overview', label: 'Sleep Overview', icon: Moon },
              { id: 'analysis', label: 'Advanced Analysis', icon: BarChart3 },
              { id: 'insights', label: 'AI Insights', icon: Brain }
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
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6">
            <span>{error}</span>
          </div>
        )}

        {sleepData.length > 0 ? (
          <div className="space-y-6">
            {/* Sleep Overview Tab */}
            {activeTab === 'overview' && <SleepChart data={sleepData} />}

            {/* Advanced Analysis Tab */}
            {activeTab === 'analysis' && <AdvancedSleepAnalysis sleepData={sleepData} />}

            {/* AI Insights Tab */}
            {activeTab === 'insights' && (
              <SmartInsightsDashboard
                sleepData={sleepData}
                movementData={movementData}
                heartRateData={heartRateData}
                glucoseData={glucoseData}
                healthScores={sleepData.map((sleep, index) =>
                  HealthScoreCalculator.calculateDailyHealthScore(
                    sleep,
                    movementData[index] || {} as MovementData,
                    heartRateData[index] || {} as HeartRateData
                  )
                )}
              />
            )}
          </div>
        ) : (
          <div className="text-center py-8">
            <Moon className="h-16 w-16 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-500">No sleep data available for the selected period</p>
          </div>
        )}
      </div>
    </div>
  );
}