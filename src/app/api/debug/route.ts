import { NextRequest, NextResponse } from 'next/server';
import axios from 'axios';

const API_BASE_URL = process.env.ULTRAHUMAN_BASE_URL || 'https://partner.ultrahuman.com/api/v1';
const API_KEY = process.env.ULTRAHUMAN_API_KEY;
const VISION_API_KEY = process.env.ULTRAHUMAN_VISION_API_KEY;
const VISION_ACCESS_CODE = process.env.ULTRAHUMAN_VISION_ACCESS_CODE;
const EMAIL = process.env.ULTRAHUMAN_EMAIL || 'patrick.garber9234@gmail.com';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const date = searchParams.get('date');
    const useEpoch = searchParams.get('epoch') === 'true';
    const api = searchParams.get('api') || 'regular'; // 'regular' or 'vision'

    const selectedAPIKey = api === 'vision' ? VISION_API_KEY : API_KEY;
    const params: any = { email: EMAIL };

    if (useEpoch) {
      // Use epoch timestamps for last 7 days
      const endEpoch = Math.floor(Date.now() / 1000);
      const startEpoch = endEpoch - (7 * 24 * 60 * 60); // 7 days ago
      params.start_epoch = startEpoch;
      params.end_epoch = endEpoch;
    } else {
      params.date = date || '2024-09-22';
    }

    if (api === 'vision' && VISION_ACCESS_CODE) {
      params.access_code = VISION_ACCESS_CODE;
    }

    const response = await axios.get(`${API_BASE_URL}/metrics`, {
      params,
      headers: {
        'Authorization': selectedAPIKey,
        'Content-Type': 'application/json',
      },
      timeout: 15000,
    });

    // Return raw response for debugging
    return NextResponse.json({
      api_used: api,
      raw_response: response.data,
      specific_metrics: {
        sleep: response.data.data?.metric_data?.find((m: any) => m.type === 'Sleep'),
        steps: response.data.data?.metric_data?.find((m: any) => m.type === 'steps'),
        hrv: response.data.data?.metric_data?.find((m: any) => m.type === 'hrv'),
        hr: response.data.data?.metric_data?.find((m: any) => m.type === 'hr'),
        temp: response.data.data?.metric_data?.find((m: any) => m.type === 'temp'),
        recovery: response.data.data?.metric_data?.find((m: any) => m.type === 'recovery_index')
      }
    });

  } catch (error) {
    console.error('Debug API error:', error);
    return NextResponse.json(
      { error: 'Debug API error', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}