import { NextRequest, NextResponse } from 'next/server';
import { CacheManager } from '@/lib/cache-manager';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const action = searchParams.get('action');

    switch (action) {
      case 'stats':
        const stats = await CacheManager.getCacheStats();
        return NextResponse.json({ success: true, stats });

      case 'clear':
        await CacheManager.clearAllCache();
        return NextResponse.json({ success: true, message: 'Cache cleared' });

      case 'performance':
        const perfStats = await CacheManager.logCachePerformance();
        return NextResponse.json({ success: true, stats: perfStats });

      default:
        const defaultStats = await CacheManager.getCacheStats();
        return NextResponse.json({
          success: true,
          stats: defaultStats,
          availableActions: ['stats', 'clear', 'performance']
        });
    }
  } catch (error) {
    console.error('Cache API error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { action, startDate, endDate } = body;

    if (action === 'preload' && startDate && endDate) {
      const result = await CacheManager.preloadDateRange(startDate, endDate);
      return NextResponse.json({ success: true, result });
    }

    if (action === 'warmup') {
      const result = await CacheManager.warmupCache();
      return NextResponse.json({ success: true, result });
    }

    return NextResponse.json(
      { success: false, error: 'Invalid action or missing parameters' },
      { status: 400 }
    );
  } catch (error) {
    console.error('Cache API POST error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}