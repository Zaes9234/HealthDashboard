'use client';

import { useState, useEffect } from 'react';
import { HealthMetrics } from '@/types/ultrahuman';
import { UltrahumanAPI, getDateRange } from '@/lib/ultrahuman-api';
import { OverviewCards } from '@/components/dashboard/OverviewCards';
import { HealthScoreDashboard } from '@/components/dashboard/HealthScoreDashboard';
import { SmartInsightsDashboard } from '@/components/dashboard/SmartInsightsDashboard';
import { HealthScoreCalculator } from '@/lib/health-score';
import { Activity, Calendar, TrendingUp, Moon, Heart, Brain } from 'lucide-react';
import Link from 'next/link';

export default function Home() {
  const [healthData, setHealthData] = useState<HealthMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dateRange, setDateRange] = useState(30);

  useEffect(() => {
    const fetchHealthData = async () => {
      try {
        setLoading(true);
        setError(null);
        const { startDate, endDate } = getDateRange(dateRange);
        const data = await UltrahumanAPI.getAllHealthMetrics(startDate, endDate);
        setHealthData(data);
      } catch (err) {
        setError('Failed to fetch health data. Please check your API connection.');
        console.error('Error fetching health data:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchHealthData();
  }, [dateRange]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800">
      <div className="container mx-auto px-4 py-8">
        <header className="mb-8">
          <div className="flex items-center gap-3 mb-4">
            <Activity className="h-8 w-8 text-blue-600" />
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
              UltraHuman Health Dashboard
            </h1>
            <div className="flex items-center gap-2 px-3 py-1 bg-green-100 dark:bg-green-900 rounded-full">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
              <span className="text-xs font-medium text-green-700 dark:text-green-300">
                Dual API
              </span>
            </div>
          </div>
          <p className="text-gray-600 dark:text-gray-300 mb-6">
            Comprehensive overview and deep dive into your health metrics
            <span className="text-xs text-gray-500 block mt-1">
              Powered by UltraHuman Regular API + Vision API for maximum data coverage
            </span>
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
        </header>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5" />
              <span>{error}</span>
            </div>
          </div>
        )}

        <div className="space-y-8">
          <section>
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
              Health Overview
            </h2>
            <OverviewCards data={healthData} loading={loading} />
          </section>

          {healthData && !loading && (
            <>
              <section>
                <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
                  Daily Health Score
                </h2>
                <HealthScoreDashboard
                  sleepData={healthData.sleep}
                  movementData={healthData.movement}
                  heartRateData={healthData.heartRate}
                />
              </section>

              <section>
                <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
                  <Brain className="h-6 w-6 text-purple-600" />
                  AI-Powered Smart Insights
                </h2>
                <SmartInsightsDashboard
                  sleepData={healthData.sleep}
                  movementData={healthData.movement}
                  heartRateData={healthData.heartRate}
                  glucoseData={healthData.glucose}
                  healthScores={healthData.sleep.map((sleep, index) =>
                    HealthScoreCalculator.calculateDailyHealthScore(
                      sleep,
                      healthData.movement[index] || {} as any,
                      healthData.heartRate[index] || {} as any
                    )
                  )}
                />
              </section>
            </>
          )}

          <section>
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
              Deep Dive Analysis
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <Link 
                href="/sleep" 
                className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-sm hover:shadow-md transition-shadow border border-gray-200 dark:border-gray-700"
              >
                <div className="flex items-center gap-3 mb-2">
                  <Moon className="h-6 w-6 text-blue-600" />
                  <h3 className="font-semibold text-gray-900 dark:text-white">Sleep Analysis</h3>
                </div>
                <p className="text-sm text-gray-600 dark:text-gray-300">
                  Detailed sleep stages, efficiency, and recovery metrics
                </p>
              </Link>

              <Link 
                href="/activity" 
                className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-sm hover:shadow-md transition-shadow border border-gray-200 dark:border-gray-700"
              >
                <div className="flex items-center gap-3 mb-2">
                  <Activity className="h-6 w-6 text-green-600" />
                  <h3 className="font-semibold text-gray-900 dark:text-white">Activity Tracking</h3>
                </div>
                <p className="text-sm text-gray-600 dark:text-gray-300">
                  Steps, calories, distance, and fitness trends
                </p>
              </Link>

              <Link 
                href="/heart-rate" 
                className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-sm hover:shadow-md transition-shadow border border-gray-200 dark:border-gray-700"
              >
                <div className="flex items-center gap-3 mb-2">
                  <Heart className="h-6 w-6 text-red-600" />
                  <h3 className="font-semibold text-gray-900 dark:text-white">Heart Rate</h3>
                </div>
                <p className="text-sm text-gray-600 dark:text-gray-300">
                  HRV, zones, and cardiovascular health insights
                </p>
              </Link>

              <Link 
                href="/glucose" 
                className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-sm hover:shadow-md transition-shadow border border-gray-200 dark:border-gray-700"
              >
                <div className="flex items-center gap-3 mb-2">
                  <TrendingUp className="h-6 w-6 text-purple-600" />
                  <h3 className="font-semibold text-gray-900 dark:text-white">Glucose Monitoring</h3>
                </div>
                <p className="text-sm text-gray-600 dark:text-gray-300">
                  Blood glucose trends and metabolic insights
                </p>
              </Link>
            </div>
          </section>

          {healthData && (
            <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-sm">
                <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">
                  Recent Sleep Trends
                </h3>
                <div className="space-y-3">
                  {healthData.sleep.slice(-7).map((sleep) => (
                    <div key={sleep.date} className="flex justify-between items-center py-2 border-b border-gray-100 dark:border-gray-700 last:border-b-0">
                      <span className="text-sm text-gray-600 dark:text-gray-300">{sleep.date}</span>
                      <div className="text-right">
                        <span className="text-sm font-medium text-gray-900 dark:text-white">
                          {(sleep.sleepDuration / 60).toFixed(1)}h
                        </span>
                        <span className="text-xs text-gray-500 ml-2">
                          {sleep.sleepEfficiency && typeof sleep.sleepEfficiency === 'number' ? sleep.sleepEfficiency.toFixed(0) : 0}%
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-sm">
                <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">
                  Activity Summary
                </h3>
                <div className="space-y-3">
                  {healthData.movement.slice(-7).map((movement) => (
                    <div key={movement.date} className="flex justify-between items-center py-2 border-b border-gray-100 dark:border-gray-700 last:border-b-0">
                      <span className="text-sm text-gray-600 dark:text-gray-300">{movement.date}</span>
                      <div className="text-right">
                        <span className="text-sm font-medium text-gray-900 dark:text-white">
                          {movement.steps.toLocaleString()}
                        </span>
                        <span className="text-xs text-gray-500 ml-2">
                          {movement.calories} cal
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
