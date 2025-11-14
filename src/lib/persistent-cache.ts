import { formatDate } from './ultrahuman-api';

// Server-side only imports
let fs: any = null;
let path: any = null;

// Initialize server-side modules only when running on server
if (typeof window === 'undefined') {
  try {
    fs = require('fs').promises;
    path = require('path');
  } catch (error) {
    console.warn('Failed to load server-side modules:', error);
  }
}

interface CacheEntry {
  data: any;
  timestamp: number;
  date: string;
}

interface CacheIndex {
  [key: string]: {
    timestamp: number;
    date: string;
  };
}

class PersistentCache {
  private cacheDir: string = '';
  private indexFile: string = '';
  private memoryCache = new Map<string, CacheEntry>();
  private index: CacheIndex = {};
  private readonly CACHE_DURATION = 30 * 24 * 60 * 60 * 1000; // 30 days in milliseconds
  private initialized = false;
  private isServerSide = false;

  constructor() {
    this.isServerSide = typeof window === 'undefined' && fs && path;
    if (this.isServerSide) {
      this.cacheDir = path.join(process.cwd(), '.cache', 'ultrahuman');
      this.indexFile = path.join(this.cacheDir, 'index.json');
    }
  }

  private async ensureInitialized() {
    if (this.initialized) return;

    if (!this.isServerSide) {
      // On client side, use only memory cache
      this.initialized = true;
      return;
    }

    try {
      // Create cache directory if it doesn't exist
      await fs.mkdir(this.cacheDir, { recursive: true });

      // Load existing index
      await this.loadIndex();

      // Clean up old entries
      await this.cleanupExpiredEntries();

      this.initialized = true;
    } catch (error) {
      console.warn('Failed to initialize persistent cache:', error);
      this.initialized = true; // Continue with memory cache only
    }
  }

  private async loadIndex() {
    try {
      const indexData = await fs.readFile(this.indexFile, 'utf-8');
      this.index = JSON.parse(indexData);
    } catch (error) {
      // Index file doesn't exist or is corrupted, start fresh
      this.index = {};
    }
  }

  private async saveIndex() {
    try {
      await fs.writeFile(this.indexFile, JSON.stringify(this.index, null, 2));
    } catch (error) {
      console.warn('Failed to save cache index:', error);
    }
  }

  private async cleanupExpiredEntries() {
    const now = Date.now();
    const expiredKeys: string[] = [];

    // Find expired entries
    for (const [key, entry] of Object.entries(this.index)) {
      if (now - entry.timestamp > this.CACHE_DURATION) {
        expiredKeys.push(key);
      }
    }

    // Remove expired entries
    for (const key of expiredKeys) {
      await this.delete(key);
    }

    console.log(`Cleaned up ${expiredKeys.length} expired cache entries`);
  }

  private getCacheFileName(key: string): string {
    // Create a safe filename from the cache key
    const safeKey = key.replace(/[^a-zA-Z0-9-_]/g, '_');
    return path.join(this.cacheDir, `${safeKey}.json`);
  }

  async get(key: string): Promise<any | null> {
    await this.ensureInitialized();

    // Check memory cache first
    const memoryEntry = this.memoryCache.get(key);
    if (memoryEntry && Date.now() - memoryEntry.timestamp < this.CACHE_DURATION) {
      return memoryEntry.data;
    }

    // If not server-side or no persistent cache, return null
    if (!this.isServerSide) {
      return null;
    }

    // Check persistent cache
    const indexEntry = this.index[key];
    if (!indexEntry || Date.now() - indexEntry.timestamp > this.CACHE_DURATION) {
      return null;
    }

    try {
      const cacheFile = this.getCacheFileName(key);
      const fileData = await fs.readFile(cacheFile, 'utf-8');
      const entry: CacheEntry = JSON.parse(fileData);

      // Update memory cache
      this.memoryCache.set(key, entry);

      return entry.data;
    } catch (error) {
      console.warn(`Failed to read cache file for key ${key}:`, error);
      // Remove corrupted entry from index
      delete this.index[key];
      if (this.isServerSide) {
        await this.saveIndex();
      }
      return null;
    }
  }

  async set(key: string, data: any, date?: string): Promise<void> {
    await this.ensureInitialized();

    const timestamp = Date.now();
    const cacheDate = date || formatDate(new Date());
    const entry: CacheEntry = { data, timestamp, date: cacheDate };

    // Always update memory cache
    this.memoryCache.set(key, entry);

    // Only update persistent cache on server side
    if (!this.isServerSide) {
      return;
    }

    try {
      // Save to persistent cache
      const cacheFile = this.getCacheFileName(key);
      await fs.writeFile(cacheFile, JSON.stringify(entry, null, 2));

      // Update index
      this.index[key] = { timestamp, date: cacheDate };
      await this.saveIndex();

    } catch (error) {
      console.warn(`Failed to save cache entry for key ${key}:`, error);
    }
  }

  async delete(key: string): Promise<void> {
    await this.ensureInitialized();

    try {
      // Remove from persistent cache
      const cacheFile = this.getCacheFileName(key);
      await fs.unlink(cacheFile).catch(() => {}); // Ignore if file doesn't exist

      // Remove from index
      delete this.index[key];
      await this.saveIndex();

      // Remove from memory cache
      this.memoryCache.delete(key);

    } catch (error) {
      console.warn(`Failed to delete cache entry for key ${key}:`, error);
    }
  }

  async clear(): Promise<void> {
    await this.ensureInitialized();

    try {
      // Clear all cache files
      const files = await fs.readdir(this.cacheDir);
      for (const file of files) {
        if (file.endsWith('.json') && file !== 'index.json') {
          await fs.unlink(path.join(this.cacheDir, file)).catch(() => {});
        }
      }

      // Clear index and memory cache
      this.index = {};
      await this.saveIndex();
      this.memoryCache.clear();

    } catch (error) {
      console.warn('Failed to clear cache:', error);
    }
  }

  async getCacheStats(): Promise<{
    totalEntries: number;
    oldestEntry: string | null;
    newestEntry: string | null;
    cacheSize: string;
  }> {
    await this.ensureInitialized();

    const entries = Object.entries(this.index);
    const totalEntries = entries.length;

    let oldestEntry: string | null = null;
    let newestEntry: string | null = null;
    let oldestTime = Date.now();
    let newestTime = 0;

    for (const [key, entry] of entries) {
      if (entry.timestamp < oldestTime) {
        oldestTime = entry.timestamp;
        oldestEntry = entry.date;
      }
      if (entry.timestamp > newestTime) {
        newestTime = entry.timestamp;
        newestEntry = entry.date;
      }
    }

    // Calculate approximate cache size
    let cacheSize = '0 MB';
    if (this.isServerSide) {
      try {
        const files = await fs.readdir(this.cacheDir);
        let totalSize = 0;
        for (const file of files) {
          if (file.endsWith('.json')) {
            const stat = await fs.stat(path.join(this.cacheDir, file));
            totalSize += stat.size;
          }
        }
        cacheSize = `${(totalSize / 1024 / 1024).toFixed(2)} MB`;
      } catch (error) {
        // Ignore errors calculating size
      }
    }

    return {
      totalEntries,
      oldestEntry,
      newestEntry,
      cacheSize
    };
  }

  // Get cached dates in chronological order
  async getCachedDates(): Promise<string[]> {
    await this.ensureInitialized();

    const dates = Object.values(this.index)
      .map(entry => entry.date)
      .filter((date, index, arr) => arr.indexOf(date) === index) // Remove duplicates
      .sort();

    return dates;
  }

  // Check if we have data for a specific date range
  async hasDataForDateRange(startDate: string, endDate: string): Promise<{
    hasCachedData: boolean;
    missingDates: string[];
    cachedDates: string[];
  }> {
    await this.ensureInitialized();

    const cachedDates = await this.getCachedDates();
    const requestedDates: string[] = [];

    // Generate all dates in range
    const start = new Date(startDate);
    const end = new Date(endDate);
    for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
      requestedDates.push(formatDate(d));
    }

    const missingDates = requestedDates.filter(date => !cachedDates.includes(date));

    return {
      hasCachedData: missingDates.length < requestedDates.length,
      missingDates,
      cachedDates: requestedDates.filter(date => cachedDates.includes(date))
    };
  }
}

// Export singleton instance
export const persistentCache = new PersistentCache();
export default persistentCache;