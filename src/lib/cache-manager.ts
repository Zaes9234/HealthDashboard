import { persistentCache } from './persistent-cache';

export class CacheManager {
  static async getCacheStats() {
    const stats = await persistentCache.getCacheStats();
    const cachedDates = await persistentCache.getCachedDates();

    return {
      ...stats,
      cachedDateRange: {
        start: cachedDates[0] || null,
        end: cachedDates[cachedDates.length - 1] || null,
        totalDays: cachedDates.length
      }
    };
  }

  static async clearOldCache() {
    const stats = await persistentCache.getCacheStats();
    console.log('Cache cleanup completed. Stats:', stats);
    return stats;
  }

  static async clearAllCache() {
    await persistentCache.clear();
    console.log('All cache cleared');
  }

  static async preloadDateRange(startDate: string, endDate: string) {
    const { missingDates, cachedDates } = await persistentCache.hasDataForDateRange(startDate, endDate);

    if (missingDates.length === 0) {
      console.log('✅ All dates in range are already cached');
      return { cached: true, preloadedDates: [], cachedDates };
    }

    console.log(`🔄 Preloading ${missingDates.length} missing dates:`, missingDates);

    try {
      // Import UltrahumanAPI dynamically to avoid circular dependency
      const { UltrahumanAPI } = await import('./ultrahuman-api');

      // Trigger actual data fetching for missing dates in small batches
      const batchSize = 2; // Very conservative to avoid rate limits
      const batches = [];
      for (let i = 0; i < missingDates.length; i += batchSize) {
        batches.push(missingDates.slice(i, i + batchSize));
      }

      const preloadedDates: string[] = [];

      for (const [batchIndex, batch] of batches.entries()) {
        if (batchIndex > 0) {
          // Wait between batches
          await new Promise(resolve => setTimeout(resolve, 10000)); // 10 seconds
        }

        const promises = batch.map(async (dateStr, index) => {
          // Stagger within batch
          await new Promise(resolve => setTimeout(resolve, index * 3000)); // 3 seconds

          try {
            const response = await UltrahumanAPI.getUltrahumanMetrics(dateStr);
            if (response.data && response.data.metric_data) {
              await UltrahumanAPI.parseUltrahumanData(response.data.metric_data, dateStr);
              preloadedDates.push(dateStr);
              console.log(`📥 Successfully preloaded data for ${dateStr}`);
            }
          } catch (error) {
            console.warn(`⚠️ Failed to preload data for ${dateStr}:`, error);
          }
        });

        await Promise.all(promises);
      }

      return {
        cached: false,
        preloadedDates,
        failedDates: missingDates.filter(date => !preloadedDates.includes(date)),
        cachedDates
      };
    } catch (error) {
      console.error('Error during preload:', error);
      return { cached: false, preloadedDates: [], error: error.message, cachedDates };
    }
  }

  static async warmupCache() {
    // Warm up cache with last 7 days of data
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(endDate.getDate() - 7);

    const endDateStr = endDate.toISOString().split('T')[0];
    const startDateStr = startDate.toISOString().split('T')[0];

    return await this.preloadDateRange(startDateStr, endDateStr);
  }

  // Log cache performance for debugging
  static async logCachePerformance() {
    const stats = await this.getCacheStats();

    console.log('=== Cache Performance Stats ===');
    console.log(`Total cached entries: ${stats.totalEntries}`);
    console.log(`Cache size: ${stats.cacheSize}`);
    console.log(`Date range: ${stats.cachedDateRange.start} to ${stats.cachedDateRange.end}`);
    console.log(`Total cached days: ${stats.cachedDateRange.totalDays}`);
    console.log('===============================');

    return stats;
  }
}

export default CacheManager;