'use client';

import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area, Legend } from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { GlucoseData } from '@/types/ultrahuman';
import { TrendingUp, Target, AlertCircle } from 'lucide-react';

interface GlucoseChartProps {
  data: GlucoseData[];
}

export function GlucoseChart({ data }: GlucoseChartProps) {
  const glucoseChartData = data.map(glucose => ({
    date: new Date(glucose.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
    average: glucose.averageGlucose,
    variability: glucose.glucoseVariability,
    timeInRange: glucose.timeInRange,
  }));

  const averageGlucose = data.length > 0 ? data.reduce((sum, day) => sum + day.averageGlucose, 0) / data.length : 0;
  const averageTimeInRange = data.length > 0 ? data.reduce((sum, day) => sum + day.timeInRange, 0) / data.length : 0;
  const averageVariability = data.length > 0 ? data.reduce((sum, day) => sum + day.glucoseVariability, 0) / data.length : 0;

  const latestDayWithReadings = data.find(d => d.readings && d.readings.length > 0);
  const realtimeData = latestDayWithReadings?.readings.map(reading => ({
    time: new Date(reading.timestamp).toLocaleTimeString('en-US', { 
      hour: '2-digit', 
      minute: '2-digit' 
    }),
    glucose: reading.value,
  })) || [];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Average Glucose</p>
                <p className="text-2xl font-bold">{averageGlucose.toFixed(0)} mg/dL</p>
              </div>
              <TrendingUp className="h-8 w-8 text-blue-600" />
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Time in Range</p>
                <p className="text-2xl font-bold">{averageTimeInRange.toFixed(0)}%</p>
              </div>
              <Target className="h-8 w-8 text-green-600" />
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Variability</p>
                <p className="text-2xl font-bold">{averageVariability.toFixed(1)}%</p>
              </div>
              <AlertCircle className="h-8 w-8 text-orange-600" />
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5" />
              Average Daily Glucose
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={glucoseChartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis
                  dataKey="date"
                  label={{ value: 'Date', position: 'insideBottom', offset: -5 }}
                />
                <YAxis
                  domain={[70, 140]}
                  label={{ value: 'Glucose (mg/dL)', angle: -90, position: 'insideLeft' }}
                />
                <Tooltip
                  formatter={(value: number) => [`${value.toFixed(0)} mg/dL`, 'Average Glucose']}
                />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="average"
                  stroke="#3b82f6"
                  strokeWidth={2}
                  dot={{ fill: '#3b82f6' }}
                  name="Average Glucose"
                />
              </LineChart>
            </ResponsiveContainer>
            <div className="mt-2 flex justify-center">
              <div className="flex items-center gap-4 text-xs text-gray-500">
                <div className="flex items-center gap-1">
                  <div className="w-3 h-0.5 bg-green-500"></div>
                  <span>Target Range (70-140 mg/dL)</span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Target className="h-5 w-5" />
              Time in Range
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={glucoseChartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis
                  dataKey="date"
                  label={{ value: 'Date', position: 'insideBottom', offset: -5 }}
                />
                <YAxis
                  domain={[0, 100]}
                  label={{ value: 'Time in Range (%)', angle: -90, position: 'insideLeft' }}
                />
                <Tooltip
                  formatter={(value: number) => [`${value.toFixed(0)}%`, 'Time in Range']}
                />
                <Legend />
                <Area
                  type="monotone"
                  dataKey="timeInRange"
                  stroke="#22c55e"
                  fill="#22c55e"
                  fillOpacity={0.6}
                  name="Time in Range"
                />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertCircle className="h-5 w-5" />
              Glucose Variability
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={glucoseChartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis
                  dataKey="date"
                  label={{ value: 'Date', position: 'insideBottom', offset: -5 }}
                />
                <YAxis
                  label={{ value: 'Variability (%)', angle: -90, position: 'insideLeft' }}
                />
                <Tooltip
                  formatter={(value: number) => [`${value.toFixed(1)}%`, 'Variability']}
                />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="variability"
                  stroke="#f59e0b"
                  strokeWidth={2}
                  dot={{ fill: '#f59e0b' }}
                  name="Glucose Variability"
                />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {realtimeData.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5" />
                Latest Day Glucose Readings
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
                    domain={[70, 180]}
                    label={{ value: 'Glucose (mg/dL)', angle: -90, position: 'insideLeft' }}
                  />
                  <Tooltip
                    formatter={(value: number) => [`${value} mg/dL`, 'Glucose']}
                  />
                  <Legend />
                  <Line
                    type="monotone"
                    dataKey="glucose"
                    stroke="#8b5cf6"
                    strokeWidth={2}
                    dot={{ fill: '#8b5cf6', r: 2 }}
                    name="Glucose Reading"
                  />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}