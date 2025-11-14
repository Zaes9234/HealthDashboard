import { NextRequest, NextResponse } from 'next/server';
import axios from 'axios';

const VISION_API_KEY = process.env.ULTRAHUMAN_VISION_API_KEY;
const VISION_ACCESS_CODE = process.env.ULTRAHUMAN_VISION_ACCESS_CODE;

// Common Vision API base URLs to try
const POTENTIAL_BASE_URLS = [
  'https://vision.ultrahuman.com/api/v1',
  'https://api.vision.ultrahuman.com/v1',
  'https://partner.ultrahuman.com/api/v1', // Might be same as existing
];

// Common endpoint patterns to test
const ENDPOINT_PATTERNS = [
  '/ring/data',
  '/ring/metrics',
  '/metrics',
  '/data',
  '/health',
  '/status'
];

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const testEndpoint = searchParams.get('test');
    const date = searchParams.get('date') || new Date().toISOString().split('T')[0];

    if (!VISION_API_KEY) {
      return NextResponse.json({ error: 'Vision API key not configured' }, { status: 500 });
    }

    const results: any[] = [];

    // If specific endpoint test requested
    if (testEndpoint) {
      for (const baseUrl of POTENTIAL_BASE_URLS) {
        try {
          const response = await axios.get(`${baseUrl}${testEndpoint}`, {
            params: {
              date,
              access_code: VISION_ACCESS_CODE
            },
            headers: {
              'Authorization': VISION_API_KEY,
              'Content-Type': 'application/json',
            },
            timeout: 5000,
          });

          results.push({
            baseUrl,
            endpoint: testEndpoint,
            status: response.status,
            success: true,
            data: response.data
          });
        } catch (error) {
          if (axios.isAxiosError(error)) {
            results.push({
              baseUrl,
              endpoint: testEndpoint,
              status: error.response?.status || 'timeout',
              success: false,
              error: error.response?.data || error.message
            });
          }
        }
      }
    } else {
      // Test all combinations
      for (const baseUrl of POTENTIAL_BASE_URLS) {
        for (const endpoint of ENDPOINT_PATTERNS) {
          try {
            const response = await axios.get(`${baseUrl}${endpoint}`, {
              params: {
                date,
                access_code: VISION_ACCESS_CODE
              },
              headers: {
                'Authorization': VISION_API_KEY,
                'Content-Type': 'application/json',
              },
              timeout: 3000,
            });

            results.push({
              baseUrl,
              endpoint,
              status: response.status,
              success: true,
              dataKeys: Object.keys(response.data || {})
            });
          } catch (error) {
            if (axios.isAxiosError(error)) {
              results.push({
                baseUrl,
                endpoint,
                status: error.response?.status || 'timeout',
                success: false,
                error: error.response?.data?.message || error.message
              });
            }
          }
        }
      }
    }

    // Filter successful results
    const successful = results.filter(r => r.success);
    const failed = results.filter(r => !r.success);

    return NextResponse.json({
      summary: {
        total: results.length,
        successful: successful.length,
        failed: failed.length
      },
      successful,
      failed: failed.slice(0, 5) // Limit failed results for readability
    });

  } catch (error) {
    console.error('Vision API test error:', error);
    return NextResponse.json(
      { error: 'Internal server error', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}

// Test specific endpoint with POST
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { baseUrl, endpoint, params } = body;

    if (!VISION_API_KEY) {
      return NextResponse.json({ error: 'Vision API key not configured' }, { status: 500 });
    }

    const response = await axios.get(`${baseUrl}${endpoint}`, {
      params: {
        ...params,
        access_code: VISION_ACCESS_CODE
      },
      headers: {
        'Authorization': VISION_API_KEY,
        'Content-Type': 'application/json',
      },
      timeout: 10000,
    });

    return NextResponse.json({
      success: true,
      status: response.status,
      data: response.data
    });

  } catch (error) {
    console.error('Vision API specific test error:', error);

    if (axios.isAxiosError(error)) {
      return NextResponse.json({
        success: false,
        status: error.response?.status || 'timeout',
        error: error.response?.data || error.message,
        headers: error.response?.headers
      });
    }

    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}