'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Activity, Heart, Moon, TrendingUp, Zap, Thermometer } from 'lucide-react';
import { HealthMetrics } from '@/types/ultrahuman';

interface OverviewCardsProps {
  data: HealthMetrics | null;
  loading: boolean;
}

export function OverviewCards({ data, loading }: OverviewCardsProps) {
  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {[...Array(6)].map((_, i) => (
          <Card key={i} className="animate-pulse">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium bg-gray-200 h-4 w-24 rounded"></CardTitle>
              <div className="bg-gray-200 h-4 w-4 rounded"></div>
            </CardHeader>
            <CardContent>
              <div className="bg-gray-200 h-8 w-16 rounded mb-2"></div>
              <div className="bg-gray-200 h-3 w-32 rounded"></div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  if (!data) {
    return (
      <div className="text-center py-8">
        <p className="text-gray-500">No data available</p>
      </div>
    );
  }

  const latestSleep = data.sleep[data.sleep.length - 1];
  const latestMovement = data.movement[data.movement.length - 1];
  const latestGlucose = data.glucose[data.glucose.length - 1];
  const latestHeartRate = data.heartRate[data.heartRate.length - 1];

  const avgSleepDuration = data.sleep.reduce((sum, day) => sum + day.sleepDuration, 0) / data.sleep.length;
  const avgSteps = data.movement.reduce((sum, day) => sum + day.steps, 0) / data.movement.length;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Sleep Quality</CardTitle>
          <Moon className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">
            {latestSleep ? `${(latestSleep.sleepDuration / 60).toFixed(1)}h` : 'N/A'}
          </div>
          <p className="text-xs text-muted-foreground">
            Avg: {(avgSleepDuration / 60).toFixed(1)}h | Efficiency: {latestSleep?.sleepEfficiency && typeof latestSleep.sleepEfficiency === 'number' ? latestSleep.sleepEfficiency.toFixed(0) : 0}%
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Activity</CardTitle>
          <Activity className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">
            {latestMovement ? latestMovement.steps.toLocaleString() : 'N/A'}
          </div>
          <p className="text-xs text-muted-foreground">
            Avg: {Math.round(avgSteps).toLocaleString()} steps
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Heart Rate</CardTitle>
          <Heart className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">
            {latestHeartRate ? `${latestHeartRate.restingHeartRate} bpm` : 'N/A'}
          </div>
          <p className="text-xs text-muted-foreground">
            HRV: {latestHeartRate?.hrv.toFixed(0)}ms
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Glucose</CardTitle>
          <TrendingUp className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">
            {latestGlucose ? `${latestGlucose.averageGlucose.toFixed(0)} mg/dL` : 'N/A'}
          </div>
          <p className="text-xs text-muted-foreground">
            Time in range: {latestGlucose?.timeInRange.toFixed(0)}%
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Recovery</CardTitle>
          <Zap className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">
            {latestSleep ? `${latestSleep.recoveryIndex.toFixed(0)}/100` : 'N/A'}
          </div>
          <p className="text-xs text-muted-foreground">
            Recovery Index
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Temperature</CardTitle>
          <Thermometer className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">
            {latestSleep ?
              // Temperature is already in Fahrenheit, reasonable range for skin temp is 85-100°F
              latestSleep.temperature > 0 && latestSleep.temperature >= 85 && latestSleep.temperature <= 100 ?
                `${latestSleep.temperature.toFixed(1)}°F` :
                'N/A'
              : 'N/A'}
          </div>
          <p className="text-xs text-muted-foreground">
            Skin temperature
          </p>
        </CardContent>
      </Card>
    </div>
  );
}