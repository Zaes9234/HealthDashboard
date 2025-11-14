'use client';

import { useState, useEffect } from 'react';
import { HeartRateData } from '@/types/ultrahuman';
import { UltrahumanAPI, getDateRange } from '@/lib/ultrahuman-api';
import { HeartRateChart } from '@/components/charts/HeartRateChart';
import { ArrowLeft, Calendar, Heart } from 'lucide-react';
import Link from 'next/link';

export default function HeartRatePage() {
  const [heartRateData, setHeartRateData] = useState<HeartRateData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dateRange, setDateRange] = useState(30);

  useEffect(() => {
    const fetchHeartRateData = async () => {
      try {
        setLoading(true);
        setError(null);
        const { startDate, endDate } = getDateRange(dateRange);
        const data = await UltrahumanAPI.getHeartRateData(startDate, endDate);
        setHeartRateData(data);
      } catch (err) {
        setError('Failed to fetch heart rate data. Please check your API connection.');
        console.error('Error fetching heart rate data:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchHeartRateData();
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
            <Heart className="h-8 w-8 text-red-600" />
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
              Heart Rate Analysis
            </h1>
          </div>
          
          <p className="text-gray-600 dark:text-gray-300 mb-6">
            Track your heart rate zones, HRV, and cardiovascular health trends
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
                      ? 'bg-red-600 text-white'
                      : 'bg-white text-gray-600 hover:bg-gray-50 border border-gray-200'
                  }`}
                >
                  {days} days
                </button>
              ))}
            </div>
          </div>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6">
            <span>{error}</span>
          </div>
        )}

        {heartRateData.length > 0 ? (
          <HeartRateChart data={heartRateData} />
        ) : (
          <div className="text-center py-8">
            <Heart className="h-16 w-16 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-500">No heart rate data available for the selected period</p>
          </div>
        )}
      </div>
    </div>
  );
}