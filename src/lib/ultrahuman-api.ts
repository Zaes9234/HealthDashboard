import axios from 'axios';
import { HealthMetrics, SleepData, MovementData, GlucoseData, HeartRateData, UserProfile } from '@/types/ultrahuman';
import { persistentCache } from './persistent-cache';
import { requestQueue } from './request-queue';

const API_BASE_URL = process.env.ULTRAHUMAN_BASE_URL || 'https://partner.ultrahuman.com/api/v1';
const API_KEY = process.env.ULTRAHUMAN_API_KEY;
const USE_MOCK_DATA = process.env.NEXT_PUBLIC_USE_MOCK_DATA === 'true';

// Legacy cache duration constants (now handled by persistent cache)
const CACHE_DURATION = 10 * 60 * 1000; // 10 minutes
const PARSED_CACHE_DURATION = 15 * 60 * 1000; // 15 minutes

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Authorization': API_KEY,
    'Content-Type': 'application/json',
  },
  timeout: 10000,
});

const generateMockData = {
  profile: (): UserProfile => ({
    id: 'demo-user-123',
    name: 'Demo User',
    email: 'demo@example.com',
    dateOfBirth: '1990-01-01',
    gender: 'male',
    height: 175,
    weight: 70,
  }),

  sleep: (days: number): SleepData[] => {
    const data: SleepData[] = [];
    for (let i = days - 1; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      data.push({
        date: formatDate(date),
        sleepDuration: 420 + Math.random() * 120, // 7-9 hours in minutes
        deepSleep: 80 + Math.random() * 40, // 1.3-2 hours
        lightSleep: 200 + Math.random() * 60, // 3.3-4.3 hours
        remSleep: 90 + Math.random() * 30, // 1.5-2 hours
        sleepEfficiency: 75 + Math.random() * 20, // 75-95%
        hrv: 30 + Math.random() * 40, // 30-70ms
        restingHeartRate: 55 + Math.random() * 15, // 55-70 bpm
        temperature: 36.2 + Math.random() * 0.8, // 36.2-37°C
        recoveryIndex: 60 + Math.random() * 35, // 60-95
      });
    }
    return data;
  },

  movement: (days: number): MovementData[] => {
    const data: MovementData[] = [];
    for (let i = days - 1; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      data.push({
        date: formatDate(date),
        steps: 5000 + Math.random() * 10000, // 5k-15k steps
        distance: 3 + Math.random() * 8, // 3-11 km
        calories: 1800 + Math.random() * 800, // 1800-2600 calories
        activeMinutes: 30 + Math.random() * 90, // 30-120 minutes
        vo2Max: Math.random() > 0.7 ? 40 + Math.random() * 20 : undefined, // Occasionally include VO2 Max
      });
    }
    return data;
  },

  glucose: (days: number): GlucoseData[] => {
    const data: GlucoseData[] = [];
    for (let i = days - 1; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);

      const readings = [];
      for (let hour = 0; hour < 24; hour += 2) {
        const timestamp = new Date(date);
        timestamp.setHours(hour, Math.random() * 60);
        readings.push({
          timestamp: timestamp.toISOString(),
          value: 85 + Math.random() * 30, // 85-115 mg/dL
        });
      }

      data.push({
        date: formatDate(date),
        averageGlucose: 95 + Math.random() * 15, // 95-110 mg/dL
        glucoseVariability: 10 + Math.random() * 15, // 10-25%
        timeInRange: 70 + Math.random() * 25, // 70-95%
        readings,
      });
    }
    return data;
  },

  heartRate: (days: number): HeartRateData[] => {
    const data: HeartRateData[] = [];
    for (let i = days - 1; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);

      const readings = [];
      for (let hour = 6; hour < 22; hour++) {
        for (let minute = 0; minute < 60; minute += 15) {
          const timestamp = new Date(date);
          timestamp.setHours(hour, minute);
          readings.push({
            timestamp: timestamp.toISOString(),
            value: 60 + Math.random() * 40, // 60-100 bpm
          });
        }
      }

      data.push({
        date: formatDate(date),
        restingHeartRate: 55 + Math.random() * 15, // 55-70 bpm
        maxHeartRate: 160 + Math.random() * 40, // 160-200 bpm
        averageHeartRate: 70 + Math.random() * 20, // 70-90 bpm
        hrv: 30 + Math.random() * 40, // 30-70ms
        readings,
      });
    }
    return data;
  },
};

export class UltrahumanAPI {
  static async getUserProfile(): Promise<UserProfile> {
    if (USE_MOCK_DATA) {
      await new Promise(resolve => setTimeout(resolve, 500));
      return generateMockData.profile();
    }

    // UltraHuman doesn't have a separate profile endpoint, return default
    return {
      id: 'ultrahuman-user',
      name: 'UltraHuman User',
      email: 'patrick.garber9234@gmail.com',
      dateOfBirth: '1990-01-01',
      gender: 'male',
      height: 175,
      weight: 70,
    };
  }

  static async getUltrahumanMetrics(date: string, email?: string) {
    const cacheKey = `raw-${date}-${email || 'default'}`;

    // Check persistent cache first (more aggressive caching)
    const cached = await persistentCache.get(cacheKey);
    if (cached) {
      console.log(`✅ Persistent cache hit for ${date} - avoiding API call`);
      return cached;
    }

    // Check if we should even attempt the API call based on recent failures
    const failureKey = `failure-${date}`;
    const recentFailure = await persistentCache.get(failureKey);
    if (recentFailure && Date.now() - recentFailure.timestamp < 60000) { // 1 minute cooldown
      console.log(`⏳ Recent failure for ${date}, skipping API call for now`);
      throw new Error(`Recently failed for ${date}, try again later`);
    }

    try {
      const params = new URLSearchParams({ date });
      if (email) params.append('email', email);

      console.log(`🌐 Making API request for ${date} via request queue`);

      // Use request queue with high priority for recent dates
      const isRecent = new Date(date) > new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
      const priority = isRecent ? 10 : 1;

      // Build full URL for the request queue (server-side fetch needs absolute URL)
      const baseUrl = typeof window !== 'undefined'
        ? window.location.origin
        : (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : 'http://localhost:3005');

      const response = await requestQueue.enqueue(`${baseUrl}/api/ultrahuman?${params}`, undefined, priority);

      if (!response.ok) {
        // Store failure to prevent immediate retries
        await persistentCache.set(failureKey, { timestamp: Date.now() }, date);
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();

      // Cache the response in persistent cache
      await persistentCache.set(cacheKey, data, date);
      console.log(`💾 Cached data for ${date} in persistent storage`);

      // Clear any failure marker on success
      const failureCached = await persistentCache.get(failureKey);
      if (failureCached) {
        await persistentCache.delete(failureKey);
      }

      return data;
    } catch (error) {
      console.error(`❌ Error fetching UltraHuman metrics for ${date}:`, error);

      // Store failure to prevent immediate retries
      await persistentCache.set(failureKey, { timestamp: Date.now() }, date);

      throw error;
    }
  }

  static async parseUltrahumanData(metricsData: Array<{type: string; object?: Record<string, any>}>, date: string) {
    // Check persistent parsed data cache first
    const parsedCacheKey = `parsed-${date}`;
    const cachedParsed = await persistentCache.get(parsedCacheKey);
    if (cachedParsed) {
      console.log(`Persistent cache hit for parsed data ${date}`);
      return cachedParsed;
    }

    console.log(`Parsing data for ${date}:`, metricsData);

    // Log all metric types to see what's available
    const allMetricTypes = metricsData.map(m => m.type);
    console.log(`All metric types for ${date}:`, allMetricTypes);

    // Log each metric type to understand the structure
    metricsData.forEach(metric => {
      if (metric.type === 'steps' || metric.type === 'recovery_index' || metric.type === 'Sleep' || metric.type === 'hrv' || metric.type === 'temp') {
        console.log(`${metric.type} details:`, metric);
        if (metric.type === 'Sleep' && metric.object) {
          console.log(`Sleep object full:`, metric.object);
          console.log(`Sleep object details:`, metric.object.details);
          console.log(`Sleep object keys:`, Object.keys(metric.object));
        }
        if (metric.type === 'temp' && metric.object) {
          console.log(`Temperature object:`, metric.object);
        }
      }
    });

    const sleepData: SleepData = {
      date,
      sleepDuration: 0,
      deepSleep: 0,
      lightSleep: 0,
      remSleep: 0,
      sleepEfficiency: 0,
      hrv: 0,
      restingHeartRate: 0,
      temperature: 36.5,
      recoveryIndex: 0,
    };

    const movementData: MovementData = {
      date,
      steps: 0,
      distance: 0,
      calories: 0,
      activeMinutes: 0,
    };

    const glucoseData: GlucoseData = {
      date,
      averageGlucose: 0,
      glucoseVariability: 0,
      timeInRange: 0,
      readings: [],
    };

    const heartRateData: HeartRateData = {
      date,
      restingHeartRate: 0,
      maxHeartRate: 0,
      averageHeartRate: 0,
      hrv: 0,
      readings: [],
    };

    // Parse each metric type
    metricsData.forEach(metric => {
      const obj = metric.object || {};

      switch (metric.type) {
        case 'sleep':
        case 'Sleep':
          console.log('Sleep object received:', obj);
          // Direct access to sleep properties (new structure)
          if (obj.total_sleep) {
            // total_sleep could be in seconds or minutes, check if it's reasonable
            const totalValue = obj.total_sleep;
            sleepData.sleepDuration = totalValue > 1000 ? totalValue / 60 : totalValue; // Convert seconds to minutes if > 1000
          }
          if (obj.sleep_efficiency) {
            // Handle both number and object formats
            sleepData.sleepEfficiency = typeof obj.sleep_efficiency === 'number'
              ? obj.sleep_efficiency
              : obj.sleep_efficiency.percentage || obj.sleep_efficiency.value || obj.sleep_efficiency.score || 0;
            console.log('Sleep efficiency data:', obj.sleep_efficiency, 'Parsed as:', sleepData.sleepEfficiency);
          }
          if (obj.deep_sleep) {
            let deepValue = 0;
            if (typeof obj.deep_sleep === 'number') {
              deepValue = obj.deep_sleep;
            } else if (obj.deep_sleep.minutes) {
              deepValue = obj.deep_sleep.minutes;
            } else if (obj.deep_sleep.seconds) {
              deepValue = obj.deep_sleep.seconds / 60;
            } else if (obj.deep_sleep.duration) {
              deepValue = obj.deep_sleep.duration / 60;
            } else if (obj.deep_sleep.value) {
              deepValue = obj.deep_sleep.value;
            }
            sleepData.deepSleep = deepValue;
            console.log('Deep sleep found:', obj.deep_sleep, 'Parsed as minutes:', sleepData.deepSleep);
          }
          if (obj.light_sleep) {
            let lightValue = 0;
            if (typeof obj.light_sleep === 'number') {
              lightValue = obj.light_sleep;
            } else if (obj.light_sleep.minutes) {
              lightValue = obj.light_sleep.minutes;
            } else if (obj.light_sleep.seconds) {
              lightValue = obj.light_sleep.seconds / 60;
            } else if (obj.light_sleep.duration) {
              lightValue = obj.light_sleep.duration / 60;
            } else if (obj.light_sleep.value) {
              lightValue = obj.light_sleep.value;
            }
            sleepData.lightSleep = lightValue;
            console.log('Light sleep found:', obj.light_sleep, 'Parsed as minutes:', sleepData.lightSleep);
          }
          if (obj.rem_sleep) {
            let remValue = 0;
            if (typeof obj.rem_sleep === 'number') {
              remValue = obj.rem_sleep;
            } else if (obj.rem_sleep.minutes) {
              remValue = obj.rem_sleep.minutes;
            } else if (obj.rem_sleep.seconds) {
              remValue = obj.rem_sleep.seconds / 60;
            } else if (obj.rem_sleep.duration) {
              remValue = obj.rem_sleep.duration / 60;
            } else if (obj.rem_sleep.value) {
              remValue = obj.rem_sleep.value;
            }
            sleepData.remSleep = remValue;
            console.log('REM sleep found:', obj.rem_sleep, 'Parsed as minutes:', sleepData.remSleep);
          }

          // Check for alternative sleep stage field names
          console.log('Available sleep fields:', Object.keys(obj).filter(key => key.includes('sleep') || key.includes('stage') || key.includes('deep') || key.includes('light') || key.includes('rem')));

          // Quick metrics array (fallback)
          if (obj.quick_metrics && Array.isArray(obj.quick_metrics)) {
            obj.quick_metrics.forEach((metric: any) => {
              switch (metric.type) {
                case 'total_sleep':
                  if (!sleepData.sleepDuration) sleepData.sleepDuration = metric.value / 60;
                  break;
                case 'sleep_efic':
                case 'sleep_efficiency':
                  if (!sleepData.sleepEfficiency) sleepData.sleepEfficiency = metric.value;
                  break;
                case 'avg_hr':
                  sleepData.restingHeartRate = metric.value;
                  heartRateData.restingHeartRate = metric.value;
                  heartRateData.averageHeartRate = metric.value;
                  break;
                case 'avg_hrv':
                  sleepData.hrv = metric.value;
                  heartRateData.hrv = metric.value;
                  break;
              }
            });
          }

          // Sleep stages array
          if (obj.sleep_stages && Array.isArray(obj.sleep_stages)) {
            console.log('Sleep stages found:', obj.sleep_stages);
            obj.sleep_stages.forEach((stage: any) => {
              // Try different possible duration fields
              let minutes = 0;
              if (stage.minutes) {
                minutes = stage.minutes;
              } else if (stage.duration) {
                minutes = stage.duration / 60; // Convert seconds to minutes
              } else if (stage.seconds) {
                minutes = stage.seconds / 60; // Convert seconds to minutes
              }

              console.log('Processing sleep stage:', stage.type, 'Duration:', minutes, 'minutes', 'Raw stage data:', stage);
              switch (stage.type) {
                case 'deep_sleep':
                  if (!sleepData.deepSleep) sleepData.deepSleep = minutes;
                  break;
                case 'light_sleep':
                  if (!sleepData.lightSleep) sleepData.lightSleep = minutes;
                  break;
                case 'rem_sleep':
                  if (!sleepData.remSleep) sleepData.remSleep = minutes;
                  break;
              }
            });
          }

          console.log(`Sleep data parsed:`, {
            duration: sleepData.sleepDuration,
            efficiency: sleepData.sleepEfficiency,
            deep: sleepData.deepSleep,
            light: sleepData.lightSleep,
            rem: sleepData.remSleep
          });
          break;

        case 'recovery':
        case 'recovery_index':
          const recoveryValue = obj.score || obj.value;
          if (recoveryValue !== null && recoveryValue !== undefined) {
            sleepData.recoveryIndex = recoveryValue;
          }
          break;

        case 'avg_sleep_hrv':
          const avgSleepHrv = obj.value;
          if (avgSleepHrv !== null && avgSleepHrv !== undefined) {
            sleepData.hrv = avgSleepHrv;
            heartRateData.hrv = avgSleepHrv;
          }
          break;

        case 'hrv':
          const hrvValue = obj.avg || obj.value;
          if (hrvValue !== null && hrvValue !== undefined) {
            sleepData.hrv = hrvValue;
            heartRateData.hrv = hrvValue;
          }
          break;

        case 'night_rhr':
        case 'sleep_rhr':
          const rhrValue = obj.avg || obj.value;
          if (rhrValue !== null && rhrValue !== undefined) {
            sleepData.restingHeartRate = rhrValue;
            heartRateData.restingHeartRate = rhrValue;
          }
          break;

        case 'hr':
          if (obj.values && Array.isArray(obj.values)) {
            // Convert readings for heart rate chart
            heartRateData.readings = obj.values.map((reading: any) => ({
              timestamp: new Date(reading.timestamp * 1000).toISOString(),
              value: reading.value
            }));

            // Calculate max and average
            const values = obj.values.map((r: any) => r.value).filter((v: number) => v > 0);
            if (values.length > 0) {
              heartRateData.maxHeartRate = Math.max(...values);
              if (!heartRateData.averageHeartRate) {
                heartRateData.averageHeartRate = Math.round(values.reduce((a: number, b: number) => a + b, 0) / values.length);
              }
            }
          }
          break;

        case 'temp':
          if (obj.last_reading) {
            // Temperature is already in Fahrenheit according to unit field
            sleepData.temperature = obj.last_reading;
          } else if (obj.values && Array.isArray(obj.values) && obj.values.length > 0) {
            const temps = obj.values.map((r: any) => r.value).filter((v: number) => v > 0);
            if (temps.length > 0) {
              const avgTemp = temps.reduce((a: number, b: number) => a + b, 0) / temps.length;
              // Temperature is already in Fahrenheit according to unit field
              sleepData.temperature = avgTemp;
            }
          }
          console.log(`Temperature data:`, obj, `Parsed temperature:`, sleepData.temperature);
          break;

        case 'steps':
          if (obj.total !== null && obj.total !== undefined) {
            movementData.steps = Math.round(obj.total);
          } else if (obj.values && Array.isArray(obj.values) && obj.values.length > 0) {
            const totalSteps = obj.values.reduce((sum: number, v: any) => sum + (v.value || 0), 0);
            movementData.steps = totalSteps;
          } else if (obj.avg !== null && obj.avg !== undefined) {
            movementData.steps = Math.round(obj.avg);
          }
          console.log(`Steps data:`, obj, `Parsed steps:`, movementData.steps);
          break;

        case 'motion':
          // Use motion data for additional activity metrics if available
          if (obj.avg) {
            movementData.activeMinutes = Math.round(obj.avg);
          }
          break;

        case 'active_minutes':
          const activeMinutesValue = obj.value;
          if (activeMinutesValue !== null && activeMinutesValue !== undefined) {
            movementData.activeMinutes = activeMinutesValue;
          }
          break;

        case 'movement_index':
          const movementIndexValue = obj.value;
          if (movementIndexValue !== null && movementIndexValue !== undefined) {
            // Use movement index as a fallback for active minutes if not already set
            if (movementData.activeMinutes === 0) {
              movementData.activeMinutes = movementIndexValue;
            }
          }
          break;

        case 'vo2_max':
          movementData.vo2Max = obj.value;
          break;

        case 'glucose':
          if (obj.values && Array.isArray(obj.values)) {
            glucoseData.readings = obj.values.map((reading: any) => ({
              timestamp: new Date(reading.timestamp * 1000).toISOString(),
              value: reading.value
            }));
          }
          break;

        case 'average_glucose':
          glucoseData.averageGlucose = obj.value || 0;
          break;

        case 'glucose_variability':
          glucoseData.glucoseVariability = obj.value || 0;
          break;

        case 'time_in_target':
          glucoseData.timeInRange = obj.value || 0;
          break;

        case 'metabolic_score':
          // We could add this to glucose data as an additional metric
          break;
      }
    });

    // Estimate missing movement data if we have steps
    if (movementData.steps > 0) {
      // Rough estimates based on typical values
      movementData.distance = (movementData.steps * 0.0008); // ~0.8m per step in km
      movementData.calories = Math.round(movementData.steps * 0.04); // ~0.04 calories per step
      if (!movementData.activeMinutes) {
        movementData.activeMinutes = Math.round(movementData.steps / 100); // Rough estimate
      }
    }


    console.log(`Final parsed data for ${date}:`, {
      sleep: sleepData,
      movement: movementData,
      glucose: glucoseData,
      heartRate: heartRateData
    });

    console.log('Final parsed sleep data:', {
      sleepDuration: sleepData.sleepDuration,
      deepSleep: sleepData.deepSleep,
      lightSleep: sleepData.lightSleep,
      remSleep: sleepData.remSleep,
      sleepEfficiency: sleepData.sleepEfficiency
    });

    const result = { sleepData, movementData, glucoseData, heartRateData };

    // Cache the parsed result in persistent storage
    await persistentCache.set(parsedCacheKey, result, date);

    return result;
  }

  static async getSleepData(startDate?: string, endDate?: string): Promise<SleepData[]> {
    if (USE_MOCK_DATA) {
      await new Promise(resolve => setTimeout(resolve, 200)); // Faster mock loading
      const days = startDate && endDate ?
        Math.ceil((new Date(endDate).getTime() - new Date(startDate).getTime()) / (1000 * 60 * 60 * 24)) + 1 : 7;
      return generateMockData.sleep(days);
    }

    // Use optimized data loading
    const data = await this.getOptimizedHealthData(startDate, endDate);
    return data.sleep;
  }

  static async getMovementData(startDate?: string, endDate?: string): Promise<MovementData[]> {
    if (USE_MOCK_DATA) {
      await new Promise(resolve => setTimeout(resolve, 150));
      const days = startDate && endDate ?
        Math.ceil((new Date(endDate).getTime() - new Date(startDate).getTime()) / (1000 * 60 * 60 * 24)) + 1 : 7;
      return generateMockData.movement(days);
    }

    const data = await this.getOptimizedHealthData(startDate, endDate);
    return data.movement;
  }

  static async getGlucoseData(startDate?: string, endDate?: string): Promise<GlucoseData[]> {
    if (USE_MOCK_DATA) {
      await new Promise(resolve => setTimeout(resolve, 100));
      const days = startDate && endDate ?
        Math.ceil((new Date(endDate).getTime() - new Date(startDate).getTime()) / (1000 * 60 * 60 * 24)) + 1 : 7;
      return generateMockData.glucose(days);
    }

    const data = await this.getOptimizedHealthData(startDate, endDate);
    return data.glucose;
  }

  static async getHeartRateData(startDate?: string, endDate?: string): Promise<HeartRateData[]> {
    if (USE_MOCK_DATA) {
      await new Promise(resolve => setTimeout(resolve, 50));
      const days = startDate && endDate ?
        Math.ceil((new Date(endDate).getTime() - new Date(startDate).getTime()) / (1000 * 60 * 60 * 24)) + 1 : 7;
      return generateMockData.heartRate(days);
    }

    const data = await this.getOptimizedHealthData(startDate, endDate);
    return data.heartRate;
  }

  static async getAllHealthMetrics(startDate?: string, endDate?: string): Promise<HealthMetrics> {
    if (USE_MOCK_DATA) {
      const days = startDate && endDate ?
        Math.ceil((new Date(endDate).getTime() - new Date(startDate).getTime()) / (1000 * 60 * 60 * 24)) + 1 : 30;

      return {
        profile: generateMockData.profile(),
        sleep: generateMockData.sleep(days),
        movement: generateMockData.movement(days),
        glucose: generateMockData.glucose(days),
        heartRate: generateMockData.heartRate(days),
      };
    }

    try {
      // Get all data from a single optimized call instead of separate requests
      const profile = await this.getUserProfile();
      const data = await this.getOptimizedHealthData(startDate, endDate);

      return {
        profile,
        sleep: data.sleep,
        movement: data.movement,
        glucose: data.glucose,
        heartRate: data.heartRate,
      };
    } catch (error) {
      console.error('Error fetching all health metrics:', error);
      throw error;
    }
  }

  static async getOptimizedHealthData(startDate?: string, endDate?: string) {
    // Ultra-aggressive caching strategy to minimize API calls
    let start: Date, end: Date;

    if (startDate && endDate) {
      start = new Date(startDate);
      end = new Date(endDate);
    } else {
      // Use dates that have data - found through testing
      start = new Date('2025-09-20');
      end = new Date('2025-09-22');
    }

    // Check if we have a full dataset cached for this date range
    const rangeKey = `range-${formatDate(start)}-${formatDate(end)}`;
    const cachedRange = await persistentCache.get(rangeKey);
    if (cachedRange) {
      console.log(`🎯 Full range cache hit for ${formatDate(start)} to ${formatDate(end)} - zero API calls needed!`);
      return cachedRange;
    }

    const allSleep: SleepData[] = [];
    const allMovement: MovementData[] = [];
    const allGlucose: GlucoseData[] = [];
    const allHeartRate: HeartRateData[] = [];

    // Get all dates in range
    const dates: Date[] = [];
    for (let d = new Date(start); d <= end && dates.length < 30; d.setDate(d.getDate() + 1)) {
      dates.push(new Date(d));
    }

    // First pass: collect all cached data
    const datesToFetch: Date[] = [];
    const cachedResults: any[] = [];

    for (const date of dates) {
      const dateStr = formatDate(date);
      const parsedCacheKey = `parsed-${dateStr}`;
      const cachedParsed = await persistentCache.get(parsedCacheKey);

      if (cachedParsed) {
        cachedResults.push(cachedParsed);
      } else {
        datesToFetch.push(date);
      }
    }

    console.log(`📊 Cache analysis: ${cachedResults.length} cached, ${datesToFetch.length} need fetching`);

    // If we have more than 70% cached, prioritize avoiding API calls
    const cacheRatio = cachedResults.length / dates.length;
    if (cacheRatio > 0.7) {
      console.log(`🚀 High cache hit ratio (${Math.round(cacheRatio * 100)}%) - using cached data only to avoid rate limits`);

      // Use only cached data to avoid API calls
      cachedResults.forEach(result => {
        allSleep.push(result.sleepData);
        allMovement.push(result.movementData);
        allGlucose.push(result.glucoseData);
        allHeartRate.push(result.heartRateData);
      });
    } else {
      // Add cached results first
      cachedResults.forEach(result => {
        allSleep.push(result.sleepData);
        allMovement.push(result.movementData);
        allGlucose.push(result.glucoseData);
        allHeartRate.push(result.heartRateData);
      });

      // Batch processing for missing dates - limit to 3 concurrent requests max
      if (datesToFetch.length > 0) {
        const batchSize = Math.min(3, datesToFetch.length);
        const batches = [];
        for (let i = 0; i < datesToFetch.length; i += batchSize) {
          batches.push(datesToFetch.slice(i, i + batchSize));
        }

        console.log(`📦 Processing ${batches.length} batches of up to ${batchSize} requests each`);

        for (const [batchIndex, batch] of batches.entries()) {
          // Wait between batches to respect rate limits
          if (batchIndex > 0) {
            const batchDelay = 5000; // 5 seconds between batches
            console.log(`⏱️  Waiting ${batchDelay}ms between batches to respect rate limits`);
            await new Promise(resolve => setTimeout(resolve, batchDelay));
          }

          const batchPromises = batch.map(async (date, index) => {
            const dateStr = formatDate(date);

            // Small stagger within batch
            await new Promise(resolve => setTimeout(resolve, index * 1000));

            try {
              const response = await this.getUltrahumanMetrics(dateStr);
              if (response.data && response.data.metric_data) {
                return await this.parseUltrahumanData(response.data.metric_data, dateStr);
              }
            } catch (error) {
              console.warn(`❌ Failed to fetch data for ${dateStr}:`, error);
              return null;
            }
          });

          const batchResults = await Promise.all(batchPromises);

          // Process successful results from this batch
          batchResults.forEach(result => {
            if (result) {
              allSleep.push(result.sleepData);
              allMovement.push(result.movementData);
              allGlucose.push(result.glucoseData);
              allHeartRate.push(result.heartRateData);
            }
          });
        }
      }
    }

    // Sort by date
    allSleep.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    allMovement.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    allGlucose.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    allHeartRate.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

    const result = {
      sleep: allSleep,
      movement: allMovement,
      glucose: allGlucose,
      heartRate: allHeartRate,
    };

    // Cache the full range result for ultra-fast future access
    await persistentCache.set(rangeKey, result, formatDate(start));
    console.log(`💾 Cached full range ${formatDate(start)} to ${formatDate(end)} for future zero-API-call access`);

    return result;
  }
}

export const formatDate = (date: Date): string => {
  return date.toISOString().split('T')[0];
};

export const getDateRange = (days: number = 30): { startDate: string; endDate: string } => {
  const endDate = new Date();
  const startDate = new Date();
  startDate.setDate(endDate.getDate() - days);
  
  return {
    startDate: formatDate(startDate),
    endDate: formatDate(endDate),
  };
};