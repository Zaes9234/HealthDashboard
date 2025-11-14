import axios from 'axios';

const VISION_API_BASE_URL = 'https://vision.ultrahuman.com/api/v1'; // Assumed based on standard pattern
const VISION_API_KEY = process.env.ULTRAHUMAN_VISION_API_KEY;
const VISION_ACCESS_CODE = process.env.ULTRAHUMAN_VISION_ACCESS_CODE;

// Vision API client configuration
const visionApiClient = axios.create({
  baseURL: VISION_API_BASE_URL,
  headers: {
    'Authorization': VISION_API_KEY,
    'Content-Type': 'application/json',
  },
  timeout: 10000,
});

// Vision-specific data types (ring device data)
export interface RingData {
  date: string;
  batteryLevel?: number;
  temperature?: number;
  heartRate?: {
    resting: number;
    average: number;
    max: number;
    readings: Array<{
      timestamp: string;
      value: number;
    }>;
  };
  activity?: {
    steps: number;
    calories: number;
    activeMinutes: number;
  };
  sleep?: {
    duration: number;
    efficiency: number;
    stages: {
      deep: number;
      light: number;
      rem: number;
    };
  };
  recovery?: {
    score: number;
    hrv: number;
  };
}

export class UltrahumanVisionAPI {
  /**
   * Test Vision API connectivity
   */
  static async testConnection(): Promise<boolean> {
    try {
      // Try a basic endpoint to test connectivity
      const response = await visionApiClient.get('/health');
      return response.status === 200;
    } catch (error) {
      console.error('Vision API connection test failed:', error);
      return false;
    }
  }

  /**
   * Get ring device data for a specific date
   */
  static async getRingData(date: string, accessCode?: string): Promise<RingData | null> {
    try {
      const params: any = { date };
      if (accessCode || VISION_ACCESS_CODE) {
        params.access_code = accessCode || VISION_ACCESS_CODE;
      }

      const response = await visionApiClient.get('/ring/data', { params });
      return this.parseRingData(response.data, date);
    } catch (error) {
      console.error('Error fetching ring data:', error);
      if (axios.isAxiosError(error)) {
        console.error('Response status:', error.response?.status);
        console.error('Response data:', error.response?.data);
      }
      return null;
    }
  }

  /**
   * Get ring device metrics (alternative endpoint)
   */
  static async getRingMetrics(date: string, accessCode?: string): Promise<RingData | null> {
    try {
      const params: any = { date };
      if (accessCode || VISION_ACCESS_CODE) {
        params.access_code = accessCode || VISION_ACCESS_CODE;
      }

      const response = await visionApiClient.get('/metrics', { params });
      return this.parseRingData(response.data, date);
    } catch (error) {
      console.error('Error fetching ring metrics:', error);
      return null;
    }
  }

  /**
   * Parse raw Vision API response into structured ring data
   */
  private static parseRingData(rawData: any, date: string): RingData {
    const ringData: RingData = { date };

    // This will need to be updated based on actual API response structure
    if (rawData) {
      // Battery level
      if (rawData.battery_level !== undefined) {
        ringData.batteryLevel = rawData.battery_level;
      }

      // Temperature data
      if (rawData.temperature !== undefined) {
        ringData.temperature = rawData.temperature;
      }

      // Heart rate data
      if (rawData.heart_rate || rawData.hr) {
        const hrData = rawData.heart_rate || rawData.hr;
        ringData.heartRate = {
          resting: hrData.resting || hrData.resting_hr || 0,
          average: hrData.average || hrData.avg_hr || 0,
          max: hrData.max || hrData.max_hr || 0,
          readings: hrData.readings || []
        };
      }

      // Activity data
      if (rawData.activity || rawData.movement) {
        const activityData = rawData.activity || rawData.movement;
        ringData.activity = {
          steps: activityData.steps || 0,
          calories: activityData.calories || 0,
          activeMinutes: activityData.active_minutes || 0
        };
      }

      // Sleep data
      if (rawData.sleep) {
        ringData.sleep = {
          duration: rawData.sleep.duration || 0,
          efficiency: rawData.sleep.efficiency || 0,
          stages: {
            deep: rawData.sleep.deep_sleep || 0,
            light: rawData.sleep.light_sleep || 0,
            rem: rawData.sleep.rem_sleep || 0
          }
        };
      }

      // Recovery data
      if (rawData.recovery) {
        ringData.recovery = {
          score: rawData.recovery.score || 0,
          hrv: rawData.recovery.hrv || 0
        };
      }
    }

    return ringData;
  }

  /**
   * Get ring data for a date range
   */
  static async getRingDataRange(startDate: string, endDate: string): Promise<RingData[]> {
    const data: RingData[] = [];
    const start = new Date(startDate);
    const end = new Date(endDate);

    // Limit to prevent too many API calls
    const maxDays = 7;
    let dayCount = 0;

    for (let d = new Date(start); d <= end && dayCount < maxDays; d.setDate(d.getDate() + 1)) {
      const dateStr = d.toISOString().split('T')[0];

      try {
        // Stagger requests to avoid rate limiting
        if (dayCount > 0) {
          await new Promise(resolve => setTimeout(resolve, 500));
        }

        const ringData = await this.getRingData(dateStr);
        if (ringData) {
          data.push(ringData);
        }
        dayCount++;
      } catch (error) {
        console.warn(`Failed to fetch ring data for ${dateStr}:`, error);
      }
    }

    return data;
  }
}

export const formatDate = (date: Date): string => {
  return date.toISOString().split('T')[0];
};