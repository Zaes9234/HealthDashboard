export interface SleepData {
  date: string;
  sleepDuration: number;
  deepSleep: number;
  lightSleep: number;
  remSleep: number;
  sleepEfficiency: number;
  hrv: number;
  restingHeartRate: number;
  temperature: number;
  recoveryIndex: number;
}

export interface MovementData {
  date: string;
  steps: number;
  distance: number;
  calories: number;
  activeMinutes: number;
  vo2Max?: number;
}

export interface GlucoseData {
  date: string;
  averageGlucose: number;
  glucoseVariability: number;
  timeInRange: number;
  readings: Array<{
    timestamp: string;
    value: number;
  }>;
}

export interface HeartRateData {
  date: string;
  restingHeartRate: number;
  maxHeartRate: number;
  averageHeartRate: number;
  hrv: number;
  readings: Array<{
    timestamp: string;
    value: number;
  }>;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  dateOfBirth: string;
  gender: string;
  height: number;
  weight: number;
}

export interface HealthMetrics {
  sleep: SleepData[];
  movement: MovementData[];
  glucose: GlucoseData[];
  heartRate: HeartRateData[];
  profile: UserProfile;
}

export interface ApiResponse<T> {
  data: T;
  status: string;
  message?: string;
}