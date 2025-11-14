'use client';

import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area, Legend } from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { MovementData } from '@/types/ultrahuman';
import { Activity, Target, Zap } from 'lucide-react';

interface ActivityChartProps {
  data: MovementData[];
}

export function ActivityChart({ data }: ActivityChartProps) {
  const activityChartData = data.map(movement => ({
    date: new Date(movement.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
    steps: movement.steps,
    calories: movement.calories,
    distance: movement.distance,
    activeMinutes: movement.activeMinutes,
    vo2Max: movement.vo2Max || 0,
  }));

  const averageSteps = data.length > 0 ? Math.round(data.reduce((sum, day) => sum + day.steps, 0) / data.length) : 0;
  const totalDistance = data.reduce((sum, day) => sum + day.distance, 0);
  const totalCalories = data.reduce((sum, day) => sum + day.calories, 0);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Average Steps</p>
                <p className="text-2xl font-bold">{averageSteps.toLocaleString()}</p>
              </div>
              <Target className="h-8 w-8 text-blue-600" />
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Distance</p>
                <p className="text-2xl font-bold">{totalDistance.toFixed(1)} km</p>
              </div>
              <Activity className="h-8 w-8 text-green-600" />
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Calories</p>
                <p className="text-2xl font-bold">{totalCalories.toLocaleString()}</p>
              </div>
              <Zap className="h-8 w-8 text-orange-600" />
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Activity className="h-5 w-5" />
              Daily Steps
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={activityChartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis
                  dataKey="date"
                  label={{ value: 'Date', position: 'insideBottom', offset: -5 }}
                />
                <YAxis
                  label={{ value: 'Steps', angle: -90, position: 'insideLeft' }}
                />
                <Tooltip
                  formatter={(value: number) => [value.toLocaleString(), 'Steps']}
                />
                <Legend />
                <Area
                  type="monotone"
                  dataKey="steps"
                  stroke="#3b82f6"
                  fill="#3b82f6"
                  fillOpacity={0.6}
                  name="Daily Steps"
                />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Zap className="h-5 w-5" />
              Calories Burned
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={activityChartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis
                  dataKey="date"
                  label={{ value: 'Date', position: 'insideBottom', offset: -5 }}
                />
                <YAxis
                  label={{ value: 'Calories', angle: -90, position: 'insideLeft' }}
                />
                <Tooltip
                  formatter={(value: number) => [value.toLocaleString(), 'Calories']}
                />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="calories"
                  stroke="#f59e0b"
                  strokeWidth={2}
                  dot={{ fill: '#f59e0b' }}
                  name="Calories Burned"
                />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Target className="h-5 w-5" />
              Distance & Active Minutes
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={activityChartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis
                  dataKey="date"
                  label={{ value: 'Date', position: 'insideBottom', offset: -5 }}
                />
                <YAxis
                  yAxisId="left"
                  orientation="left"
                  label={{ value: 'Distance (km)', angle: -90, position: 'insideLeft' }}
                />
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  label={{ value: 'Active Minutes', angle: 90, position: 'insideRight' }}
                />
                <Tooltip
                  formatter={(value: number, name: string) => [
                    name === 'distance' ? `${value.toFixed(1)} km` : `${value} min`,
                    name === 'distance' ? 'Distance' : 'Active Minutes'
                  ]}
                />
                <Legend />
                <Line
                  yAxisId="left"
                  type="monotone"
                  dataKey="distance"
                  stroke="#10b981"
                  strokeWidth={2}
                  dot={{ fill: '#10b981' }}
                  name="Distance (km)"
                />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="activeMinutes"
                  stroke="#8b5cf6"
                  strokeWidth={2}
                  dot={{ fill: '#8b5cf6' }}
                  name="Active Minutes"
                />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {data.some(d => d.vo2Max) && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Activity className="h-5 w-5" />
                VO2 Max Trend
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={activityChartData.filter(d => d.vo2Max > 0)}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis
                    dataKey="date"
                    label={{ value: 'Date', position: 'insideBottom', offset: -5 }}
                  />
                  <YAxis
                    label={{ value: 'VO2 Max (ml/kg/min)', angle: -90, position: 'insideLeft' }}
                  />
                  <Tooltip
                    formatter={(value: number) => [`${value.toFixed(1)} ml/kg/min`, 'VO2 Max']}
                  />
                  <Legend />
                  <Line
                    type="monotone"
                    dataKey="vo2Max"
                    stroke="#ef4444"
                    strokeWidth={2}
                    dot={{ fill: '#ef4444' }}
                    name="VO2 Max"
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