'use client';

import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area, Legend } from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { HeartRateData } from '@/types/ultrahuman';
import { Heart, Activity, TrendingDown } from 'lucide-react';

interface HeartRateChartProps {
  data: HeartRateData[];
}

export function HeartRateChart({ data }: HeartRateChartProps) {
  const heartRateChartData = data.map(hr => ({
    date: new Date(hr.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
    resting: hr.restingHeartRate,
    max: hr.maxHeartRate,
    average: hr.averageHeartRate,
    hrv: hr.hrv,
  }));

  const averageResting = data.length > 0 ? Math.round(data.reduce((sum, day) => sum + day.restingHeartRate, 0) / data.length) : 0;
  const averageHRV = data.length > 0 ? Math.round(data.reduce((sum, day) => sum + day.hrv, 0) / data.length) : 0;
  const averageMax = data.length > 0 ? Math.round(data.reduce((sum, day) => sum + day.maxHeartRate, 0) / data.length) : 0;

  const latestDayWithReadings = data.find(d => d.readings && d.readings.length > 0);
  const realtimeData = latestDayWithReadings?.readings.map(reading => ({
    time: new Date(reading.timestamp).toLocaleTimeString('en-US', { 
      hour: '2-digit', 
      minute: '2-digit' 
    }),
    heartRate: reading.value,
  })) || [];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Avg Resting HR</p>
                <p className="text-2xl font-bold">{averageResting} bpm</p>
              </div>
              <Heart className="h-8 w-8 text-red-600" />
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Average HRV</p>
                <p className="text-2xl font-bold">{averageHRV} ms</p>
              </div>
              <Activity className="h-8 w-8 text-blue-600" />
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Avg Max HR</p>
                <p className="text-2xl font-bold">{averageMax} bpm</p>
              </div>
              <TrendingDown className="h-8 w-8 text-orange-600" />
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Heart className="h-5 w-5" />
              Heart Rate Trends
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={heartRateChartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis
                  dataKey="date"
                  label={{ value: 'Date', position: 'insideBottom', offset: -5 }}
                />
                <YAxis
                  label={{ value: 'Heart Rate (bpm)', angle: -90, position: 'insideLeft' }}
                />
                <Tooltip
                  formatter={(value: number, name: string) => [
                    `${value} bpm`,
                    name === 'resting' ? 'Resting HR' :
                    name === 'max' ? 'Max HR' : 'Average HR'
                  ]}
                />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="resting"
                  stroke="#ef4444"
                  strokeWidth={2}
                  dot={{ fill: '#ef4444' }}
                  name="Resting HR"
                />
                <Line
                  type="monotone"
                  dataKey="average"
                  stroke="#3b82f6"
                  strokeWidth={2}
                  dot={{ fill: '#3b82f6' }}
                  name="Average HR"
                />
                <Line
                  type="monotone"
                  dataKey="max"
                  stroke="#f59e0b"
                  strokeWidth={2}
                  dot={{ fill: '#f59e0b' }}
                  name="Max HR"
                />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Activity className="h-5 w-5" />
              Heart Rate Variability (HRV)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={heartRateChartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis
                  dataKey="date"
                  label={{ value: 'Date', position: 'insideBottom', offset: -5 }}
                />
                <YAxis
                  label={{ value: 'HRV (ms)', angle: -90, position: 'insideLeft' }}
                />
                <Tooltip
                  formatter={(value: number) => [`${value} ms`, 'HRV']}
                />
                <Legend />
                <Area
                  type="monotone"
                  dataKey="hrv"
                  stroke="#8b5cf6"
                  fill="#8b5cf6"
                  fillOpacity={0.6}
                  name="Heart Rate Variability"
                />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {realtimeData.length > 0 && (
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Heart className="h-5 w-5" />
                Latest Day Heart Rate Readings
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={realtimeData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis
                    dataKey="time"
                    label={{ value: 'Time', position: 'insideBottom', offset: -5 }}
                  />
                  <YAxis
                    label={{ value: 'Heart Rate (bpm)', angle: -90, position: 'insideLeft' }}
                  />
                  <Tooltip
                    formatter={(value: number) => [`${value} bpm`, 'Heart Rate']}
                  />
                  <Legend />
                  <Line
                    type="monotone"
                    dataKey="heartRate"
                    stroke="#10b981"
                    strokeWidth={2}
                    dot={{ fill: '#10b981', r: 1 }}
                    name="Heart Rate"
                  />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        )}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Heart Rate Zone Analysis</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="text-center p-4 bg-green-50 rounded-lg">
              <div className="text-2xl font-bold text-green-700">Zone 1</div>
              <div className="text-sm text-green-600">Recovery</div>
              <div className="text-xs text-gray-500">50-60% Max HR</div>
            </div>
            <div className="text-center p-4 bg-blue-50 rounded-lg">
              <div className="text-2xl font-bold text-blue-700">Zone 2</div>
              <div className="text-sm text-blue-600">Aerobic Base</div>
              <div className="text-xs text-gray-500">60-70% Max HR</div>
            </div>
            <div className="text-center p-4 bg-yellow-50 rounded-lg">
              <div className="text-2xl font-bold text-yellow-700">Zone 3</div>
              <div className="text-sm text-yellow-600">Aerobic</div>
              <div className="text-xs text-gray-500">70-80% Max HR</div>
            </div>
            <div className="text-center p-4 bg-red-50 rounded-lg">
              <div className="text-2xl font-bold text-red-700">Zone 4-5</div>
              <div className="text-sm text-red-600">Anaerobic</div>
              <div className="text-xs text-gray-500">80-95% Max HR</div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}