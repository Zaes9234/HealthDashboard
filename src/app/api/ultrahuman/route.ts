import { NextRequest, NextResponse } from 'next/server';
import axios from 'axios';

const API_BASE_URL = process.env.ULTRAHUMAN_BASE_URL || 'https://partner.ultrahuman.com/api/v1';
const API_KEY = process.env.ULTRAHUMAN_API_KEY;
const VISION_API_KEY = process.env.ULTRAHUMAN_VISION_API_KEY;
const VISION_ACCESS_CODE = process.env.ULTRAHUMAN_VISION_ACCESS_CODE;
const EMAIL = process.env.ULTRAHUMAN_EMAIL || 'patrick.garber9234@gmail.com';

// Simple in-memory rate limiting
const requestTimestamps: number[] = [];
const MAX_REQUESTS_PER_MINUTE = 20; // More generous for faster loading

// Function to merge responses from both APIs
function mergeApiResponses(regularResponse: any, visionResponse: any, preferVision: boolean = false) {
  let regularData = null;
  let visionData = null;
  const errors: string[] = [];

  // Extract data from fulfilled responses
  if (regularResponse.status === 'fulfilled') {
    regularData = regularResponse.value.data;
  } else {
    errors.push(`Regular API: ${regularResponse.reason?.message || 'Failed'}`);
  }

  if (visionResponse.status === 'fulfilled') {
    visionData = visionResponse.value.data;
  } else {
    errors.push(`Vision API: ${visionResponse.reason?.message || 'Failed'}`);
  }

  // If both failed, return error
  if (!regularData && !visionData) {
    throw new Error(`Both APIs failed: ${errors.join(', ')}`);
  }

  // If only one succeeded, return that data
  if (!regularData) return { ...visionData, source: 'vision_only', errors };
  if (!visionData) return { ...regularData, source: 'regular_only', errors };

  // Merge metric_data arrays from both APIs
  const regularMetrics = regularData.data?.metric_data || [];
  const visionMetrics = visionData.data?.metric_data || [];

  // Create a map to track metrics by type
  const metricMap = new Map();

  // Add regular metrics first
  regularMetrics.forEach((metric: any) => {
    metricMap.set(metric.type, {
      ...metric,
      source: 'regular'
    });
  });

  // Add vision metrics, prioritizing vision data if preferVision is true
  visionMetrics.forEach((metric: any) => {
    const existing = metricMap.get(metric.type);

    if (!existing) {
      // New metric only in vision
      metricMap.set(metric.type, {
        ...metric,
        source: 'vision'
      });
    } else if (preferVision || hasMoreData(metric, existing)) {
      // Prefer vision data if requested or if it has more complete data
      metricMap.set(metric.type, {
        ...mergeMetricObjects(existing, metric),
        source: 'vision_preferred'
      });
    } else {
      // Keep regular data but add any additional properties from vision
      metricMap.set(metric.type, {
        ...mergeMetricObjects(metric, existing),
        source: 'regular_preferred'
      });
    }
  });

  // Convert back to array
  const mergedMetrics = Array.from(metricMap.values());

  // Convert temperature units in merged data
  const processedMetrics = mergedMetrics.map(metric => {
    if (metric.type === 'temp' && metric.object?.unit === '°C') {
      return {
        ...metric,
        object: {
          ...metric.object,
          unit: '°F', // Update unit display after conversion
          // Also convert individual readings if they exist
          values: metric.object.values?.map((reading: any) => ({
            ...reading,
            value: (reading.value * 9/5) + 32 // Convert each reading to Fahrenheit
          })) || [],
          last_reading: metric.object.last_reading ?
            (metric.object.last_reading * 9/5) + 32 : metric.object.last_reading
        }
      };
    }
    return metric;
  });

  return {
    data: {
      metric_data: processedMetrics,
      latest_time_zone: regularData.data?.latest_time_zone || visionData.data?.latest_time_zone
    },
    error: null,
    status: 200,
    source: 'merged',
    api_sources: {
      regular: regularData ? 'success' : 'failed',
      vision: visionData ? 'success' : 'failed'
    },
    errors: errors.length > 0 ? errors : undefined
  };
}

// Helper function to check if one metric has more data than another
function hasMoreData(metric1: any, metric2: any): boolean {
  const data1 = metric1.object;
  const data2 = metric2.object;

  if (!data1 && !data2) return false;
  if (!data1) return false;
  if (!data2) return true;

  // Check for non-null values
  const values1 = Object.values(data1).filter(v => v !== null && v !== undefined);
  const values2 = Object.values(data2).filter(v => v !== null && v !== undefined);

  return values1.length > values2.length;
}

// Helper function to merge metric objects
function mergeMetricObjects(base: any, overlay: any): any {
  if (!base.object && !overlay.object) return base;
  if (!base.object) return overlay;
  if (!overlay.object) return base;

  return {
    ...base,
    object: {
      ...base.object,
      ...overlay.object,
      // Prefer non-null values
      ...Object.fromEntries(
        Object.entries(overlay.object).filter(([_, value]) => value !== null && value !== undefined)
      )
    }
  };
}

export async function GET(request: NextRequest) {
  try {
    // Rate limiting check
    const now = Date.now();
    const oneMinuteAgo = now - 60000;

    // Clean old timestamps
    while (requestTimestamps.length > 0 && requestTimestamps[0] < oneMinuteAgo) {
      requestTimestamps.shift();
    }

    // Check rate limit
    if (requestTimestamps.length >= MAX_REQUESTS_PER_MINUTE) {
      return NextResponse.json(
        { error: 'Rate limit exceeded. Please wait before making more requests.' },
        { status: 429 }
      );
    }

    // Add current request timestamp
    requestTimestamps.push(now);

    const { searchParams } = new URL(request.url);
    const date = searchParams.get('date');
    const email = searchParams.get('email') || EMAIL;
    const useVisionAPI = searchParams.get('vision') === 'true';

    if (!date) {
      return NextResponse.json({ error: 'Date parameter is required' }, { status: 400 });
    }

    if (!API_KEY || !VISION_API_KEY) {
      return NextResponse.json({
        error: 'Both API keys must be configured for merged data access'
      }, { status: 500 });
    }

    // Fetch from both APIs simultaneously for comprehensive data
    const [regularResponse, visionResponse] = await Promise.allSettled([
      // Regular API call
      axios.get(`${API_BASE_URL}/metrics`, {
        params: { email, date },
        headers: {
          'Authorization': API_KEY,
          'Content-Type': 'application/json',
        },
        timeout: 15000,
      }),
      // Vision API call
      axios.get(`${API_BASE_URL}/metrics`, {
        params: {
          email,
          date,
          access_code: VISION_ACCESS_CODE
        },
        headers: {
          'Authorization': VISION_API_KEY,
          'Content-Type': 'application/json',
        },
        timeout: 15000,
      })
    ]);

    // Merge the data from both APIs
    const mergedData = mergeApiResponses(regularResponse, visionResponse, useVisionAPI);

    return NextResponse.json(mergedData);
  } catch (error) {
    console.error('UltraHuman API error:', error);

    if (axios.isAxiosError(error)) {
      const status = error.response?.status || 500;
      return NextResponse.json(
        { error: 'Failed to fetch from UltraHuman API', details: error.message, status },
        { status }
      );
    }

    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}