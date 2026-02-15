/**
 * Request Deduplication Utility
 * 
 * Prevents duplicate API calls when user clicks rapidly.
 * Tracks pending requests and returns existing promise if same request is in flight.
 */

interface PendingRequest {
  promise: Promise<any>;
  timestamp: number;
}

class RequestDeduplicator {
  private pendingRequests: Map<string, PendingRequest> = new Map();
  private readonly CACHE_DURATION = 5000; // 5 seconds

  /**
   * Generate unique key for request
   */
  private generateKey(method: string, url: string, data?: any): string {
    const dataStr = data ? JSON.stringify(data) : '';
    return `${method}:${url}:${dataStr}`;
  }

  /**
   * Clean up expired requests
   */
  private cleanup(): void {
    const now = Date.now();
    for (const [key, request] of this.pendingRequests.entries()) {
      if (now - request.timestamp > this.CACHE_DURATION) {
        this.pendingRequests.delete(key);
      }
    }
  }

  /**
   * Execute request with deduplication
   */
  async deduplicate<T>(
    method: string,
    url: string,
    requestFn: () => Promise<T>,
    data?: any
  ): Promise<T> {
    // Clean up old requests
    this.cleanup();

    // Generate unique key
    const key = this.generateKey(method, url, data);

    // Check if request is already pending
    const pending = this.pendingRequests.get(key);
    if (pending) {
      console.log(`[RequestDedup] Reusing pending request: ${method} ${url}`);
      return pending.promise as Promise<T>;
    }

    // Execute new request
    const promise = requestFn()
      .then((result) => {
        // Remove from pending after completion
        this.pendingRequests.delete(key);
        return result;
      })
      .catch((error) => {
        // Remove from pending on error
        this.pendingRequests.delete(key);
        throw error;
      });

    // Store pending request
    this.pendingRequests.set(key, {
      promise,
      timestamp: Date.now(),
    });

    return promise;
  }

  /**
   * Clear all pending requests
   */
  clear(): void {
    this.pendingRequests.clear();
  }

  /**
   * Get number of pending requests
   */
  getPendingCount(): number {
    this.cleanup();
    return this.pendingRequests.size;
  }
}

// Singleton instance
export const requestDeduplicator = new RequestDeduplicator();

/**
 * Decorator for deduplicating API calls
 */
export function withDeduplication<T>(
  method: string,
  url: string,
  requestFn: () => Promise<T>,
  data?: any
): Promise<T> {
  return requestDeduplicator.deduplicate(method, url, requestFn, data);
}

/**
 * React hook for request deduplication
 */
export function useRequestDeduplication() {
  return {
    deduplicate: <T>(
      method: string,
      url: string,
      requestFn: () => Promise<T>,
      data?: any
    ) => requestDeduplicator.deduplicate(method, url, requestFn, data),
    
    clear: () => requestDeduplicator.clear(),
    
    getPendingCount: () => requestDeduplicator.getPendingCount(),
  };
}

export default requestDeduplicator;
