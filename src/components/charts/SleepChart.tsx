'use client';

import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, Legend } from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { SleepData } from '@/types/ultrahuman';
import { Moon, Clock, Activity } from 'lucide-react';

interface SleepChartProps {
  data: SleepData[];
}

export function SleepChart({ data }: SleepChartProps) {
  const sleepChartData = data.map(sleep => ({
    date: new Date(sleep.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
    duration: (sleep.sleepDuration / 60), // Convert minutes to hours for display
    efficiency: sleep.sleepEfficiency,
    deep: (sleep.deepSleep / 60), // Convert minutes to hours for display
    light: (sleep.lightSleep / 60), // Convert minutes to hours for display
    rem: (sleep.remSleep / 60), // Convert minutes to hours for display
    recovery: sleep.recoveryIndex,
  }));

  const sleepStageData = data.slice(-7).map(sleep => ({
    date: new Date(sleep.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
    deep: (sleep.deepSleep / 60), // Convert minutes to hours for display
    light: (sleep.lightSleep / 60), // Convert minutes to hours for display
    rem: (sleep.remSleep / 60), // Convert minutes to hours for display
  }));

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Moon className="h-5 w-5" />
            Sleep Duration & Efficiency
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={sleepChartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis
                dataKey="date"
                label={{ value: 'Date', position: 'insideBottom', offset: -5 }}
              />
              <YAxis
                yAxisId="left"
                orientation="left"
                label={{ value: 'Hours', angle: -90, position: 'insideLeft' }}
              />
              <YAxis
                yAxisId="right"
                orientation="right"
                label={{ value: 'Efficiency (%)', angle: 90, position: 'insideRight' }}
              />
              <Tooltip
                formatter={(value: number, name: string) => [
                  name === 'duration' ? `${value.toFixed(1)}h` :
                  name === 'efficiency' ? `${value.toFixed(0)}%` : value,
                  name === 'duration' ? 'Sleep Duration' :
                  name === 'efficiency' ? 'Sleep Efficiency' : name
                ]}
              />
              <Legend />
              <Line
                yAxisId="left"
                type="monotone"
                dataKey="duration"
                stroke="#8884d8"
                strokeWidth={2}
                dot={{ fill: '#8884d8' }}
                name="Sleep Duration (hours)"
              />
              <Line
                yAxisId="right"
                type="monotone"
                dataKey="efficiency"
                stroke="#82ca9d"
                strokeWidth={2}
                dot={{ fill: '#82ca9d' }}
                name="Sleep Efficiency (%)"
              />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="h-5 w-5" />
            Sleep Stages (Last 7 Days)
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={sleepStageData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis
                dataKey="date"
                label={{ value: 'Date', position: 'insideBottom', offset: -5 }}
              />
              <YAxis
                label={{ value: 'Hours', angle: -90, position: 'insideLeft' }}
              />
              <Tooltip
                formatter={(value: number, name: string) => [
                  `${value.toFixed(1)}h`,
                  name === 'deep' ? 'Deep Sleep' :
                  name === 'light' ? 'Light Sleep' :
                  name === 'rem' ? 'REM Sleep' : name
                ]}
              />
              <Legend />
              <Bar dataKey="deep" stackId="a" fill="#1e40af" name="Deep Sleep" />
              <Bar dataKey="light" stackId="a" fill="#3b82f6" name="Light Sleep" />
              <Bar dataKey="rem" stackId="a" fill="#60a5fa" name="REM Sleep" />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <Card className="lg:col-span-2">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="h-5 w-5" />
            Recovery Index Trend
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={sleepChartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis
                dataKey="date"
                label={{ value: 'Date', position: 'insideBottom', offset: -5 }}
              />
              <YAxis
                domain={[0, 100]}
                label={{ value: 'Recovery Score (0-100)', angle: -90, position: 'insideLeft' }}
              />
              <Tooltip
                formatter={(value: number) => [`${value.toFixed(0)}/100`, 'Recovery Score']}
              />
              <Legend />
              <Line
                type="monotone"
                dataKey="recovery"
                stroke="#f59e0b"
                strokeWidth={3}
                dot={{ fill: '#f59e0b', strokeWidth: 2, r: 4 }}
                name="Recovery Index"
              />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );
}