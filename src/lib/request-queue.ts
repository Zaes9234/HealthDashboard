interface QueuedRequest {
  id: string;
  url: string;
  options?: RequestInit;
  retries: number;
  priority: number;
  timestamp: number;
  resolve: (value: Response) => void;
  reject: (error: Error) => void;
}

class RequestQueue {
  private queue: QueuedRequest[] = [];
  private processing = false;
  private lastRequestTime = 0;
  private readonly MIN_DELAY = 2000; // 2 seconds minimum between requests
  private readonly MAX_RETRIES = 5;
  private readonly RATE_LIMIT_DELAY = 30000; // 30 seconds for rate limit backoff
  private readonly EXPONENTIAL_BASE = 2; // Base for exponential backoff

  private generateId(): string {
    return Math.random().toString(36).substring(2, 15);
  }

  async enqueue(url: string, options?: RequestInit, priority = 0): Promise<Response> {
    return new Promise<Response>((resolve, reject) => {
      const request: QueuedRequest = {
        id: this.generateId(),
        url,
        options,
        retries: 0,
        priority,
        timestamp: Date.now(),
        resolve,
        reject,
      };

      // Insert based on priority (higher priority first)
      const insertIndex = this.queue.findIndex(req => req.priority < priority);
      if (insertIndex === -1) {
        this.queue.push(request);
      } else {
        this.queue.splice(insertIndex, 0, request);
      }

      console.log(`Queued request ${request.id} for ${url} (priority: ${priority}, queue length: ${this.queue.length})`);
      this.processQueue();
    });
  }

  private async processQueue(): Promise<void> {
    if (this.processing || this.queue.length === 0) {
      return;
    }

    this.processing = true;

    while (this.queue.length > 0) {
      const request = this.queue.shift()!;

      try {
        // Calculate delay since last request
        const timeSinceLastRequest = Date.now() - this.lastRequestTime;
        const baseDelay = Math.max(0, this.MIN_DELAY - timeSinceLastRequest);

        // Add exponential backoff for retries
        const retryDelay = request.retries > 0
          ? Math.pow(this.EXPONENTIAL_BASE, request.retries) * 1000
          : 0;

        const totalDelay = baseDelay + retryDelay;

        if (totalDelay > 0) {
          console.log(`Waiting ${totalDelay}ms before request ${request.id} (retry ${request.retries})`);
          await this.delay(totalDelay);
        }

        this.lastRequestTime = Date.now();
        console.log(`Processing request ${request.id} to ${request.url}`);

        const response = await fetch(request.url, request.options);

        if (response.status === 429) {
          // Rate limited - retry with exponential backoff
          if (request.retries < this.MAX_RETRIES) {
            request.retries++;
            const backoffDelay = this.RATE_LIMIT_DELAY * Math.pow(this.EXPONENTIAL_BASE, request.retries - 1);

            console.log(`Rate limited (429) for request ${request.id}, retrying in ${backoffDelay}ms (attempt ${request.retries}/${this.MAX_RETRIES})`);

            // Wait for rate limit backoff
            await this.delay(backoffDelay);

            // Re-queue with higher priority
            request.priority += 10;
            const insertIndex = this.queue.findIndex(req => req.priority < request.priority);
            if (insertIndex === -1) {
              this.queue.push(request);
            } else {
              this.queue.splice(insertIndex, 0, request);
            }
            continue;
          } else {
            // Max retries exceeded
            console.error(`Max retries exceeded for request ${request.id}`);
            request.reject(new Error(`Rate limit exceeded after ${this.MAX_RETRIES} retries`));
            continue;
          }
        }

        if (!response.ok && response.status >= 500) {
          // Server error - retry with exponential backoff
          if (request.retries < this.MAX_RETRIES) {
            request.retries++;
            const backoffDelay = 5000 * Math.pow(this.EXPONENTIAL_BASE, request.retries - 1);

            console.log(`Server error (${response.status}) for request ${request.id}, retrying in ${backoffDelay}ms (attempt ${request.retries}/${this.MAX_RETRIES})`);

            await this.delay(backoffDelay);

            // Re-queue with same priority
            this.queue.unshift(request);
            continue;
          } else {
            console.error(`Max retries exceeded for request ${request.id} due to server errors`);
            request.reject(new Error(`Server error ${response.status} after ${this.MAX_RETRIES} retries`));
            continue;
          }
        }

        // Success
        console.log(`Request ${request.id} completed successfully (${response.status})`);
        request.resolve(response);

      } catch (error) {
        console.error(`Request ${request.id} failed:`, error);

        if (request.retries < this.MAX_RETRIES) {
          request.retries++;
          const backoffDelay = 3000 * Math.pow(this.EXPONENTIAL_BASE, request.retries - 1);

          console.log(`Network error for request ${request.id}, retrying in ${backoffDelay}ms (attempt ${request.retries}/${this.MAX_RETRIES})`);

          await this.delay(backoffDelay);

          // Re-queue with same priority
          this.queue.unshift(request);
          continue;
        } else {
          console.error(`Max retries exceeded for request ${request.id} due to network errors`);
          request.reject(error as Error);
        }
      }
    }

    this.processing = false;
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  // Get queue statistics
  getStats() {
    return {
      queueLength: this.queue.length,
      processing: this.processing,
      lastRequestTime: this.lastRequestTime,
      timeSinceLastRequest: Date.now() - this.lastRequestTime,
    };
  }

  // Clear the queue (for testing/debugging)
  clear() {
    this.queue.forEach(request => {
      request.reject(new Error('Queue cleared'));
    });
    this.queue = [];
    this.processing = false;
  }

  // Pause processing
  pause() {
    this.processing = true;
  }

  // Resume processing
  resume() {
    this.processing = false;
    this.processQueue();
  }
}

// Export singleton instance
export const requestQueue = new RequestQueue();
export default requestQueue;