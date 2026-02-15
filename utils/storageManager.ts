/**
 * Storage Manager
 * 
 * Manages localStorage with automatic cleanup and quota handling.
 * Prevents data loss when storage is full.
 */

import { logger } from './logger';

/**
 * Storage configuration
 */
const CONFIG = {
  MAX_SIZE: 4.5 * 1024 * 1024, // 4.5MB (safe limit, actual is ~5MB)
  WARNING_THRESHOLD: 0.8, // 80%
  EMERGENCY_THRESHOLD: 0.95, // 95%
};

/**
 * Storage item priority
 */
export enum StoragePriority {
  CRITICAL = 0, // Never delete (auth tokens, user profile)
  HIGH = 1, // Important data (contracts, customers)
  MEDIUM = 2, // Cached data (API responses)
  LOW = 3, // Temporary data (UI state)
}

/**
 * Storage item metadata
 */
interface StorageMetadata {
  key: string;
  size: number;
  priority: StoragePriority;
  lastAccessed: number;
  createdAt: number;
}

/**
 * Storage Manager Class
 */
class StorageManager {
  private metadata: Map<string, StorageMetadata> = new Map();
  private initialized = false;

  /**
   * Initialize storage manager
   */
  private initialize() {
    if (this.initialized) return;

    // Load metadata from localStorage
    try {
      const metadataStr = localStorage.getItem('__storage_metadata__');
      if (metadataStr) {
        const data = JSON.parse(metadataStr);
        this.metadata = new Map(Object.entries(data));
      }
    } catch (error) {
      logger.warn('[StorageManager] Failed to load metadata:', error);
    }

    this.initialized = true;
  }

  /**
   * Save metadata to localStorage
   */
  private saveMetadata() {
    try {
      const data = Object.fromEntries(this.metadata);
      localStorage.setItem('__storage_metadata__', JSON.stringify(data));
    } catch (error) {
      logger.error('[StorageManager] Failed to save metadata:', error);
    }
  }

  /**
   * Get current storage size in bytes
   */
  getStorageSize(): number {
    let total = 0;
    for (let key in localStorage) {
      if (localStorage.hasOwnProperty(key)) {
        total += (localStorage[key].length + key.length) * 2; // UTF-16 = 2 bytes per char
      }
    }
    return total;
  }

  /**
   * Get storage usage percentage
   */
  getUsagePercentage(): number {
    return (this.getStorageSize() / CONFIG.MAX_SIZE) * 100;
  }

  /**
   * Format bytes to human-readable string
   */
  private formatBytes(bytes: number): string {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
  }

  /**
   * Check if storage is approaching limit
   */
  private checkStorageHealth(): void {
    const usage = this.getUsagePercentage();
    const currentSize = this.getStorageSize();

    if (usage > CONFIG.EMERGENCY_THRESHOLD * 100) {
      logger.error(
        `[StorageManager] CRITICAL: Storage ${usage.toFixed(1)}% full (${this.formatBytes(currentSize)})`
      );
    } else if (usage > CONFIG.WARNING_THRESHOLD * 100) {
      logger.warn(
        `[StorageManager] WARNING: Storage ${usage.toFixed(1)}% full (${this.formatBytes(currentSize)})`
      );
    }
  }

  /**
   * Set item with automatic cleanup if needed
   */
  async setItem(
    key: string,
    value: string,
    priority: StoragePriority = StoragePriority.MEDIUM
  ): Promise<boolean> {
    this.initialize();

    const itemSize = (value.length + key.length) * 2;
    const currentSize = this.getStorageSize();
    const projectedSize = currentSize + itemSize;

    // Check if we need to free space
    if (projectedSize > CONFIG.MAX_SIZE) {
      logger.warn(
        `[StorageManager] Storage full, freeing space for ${key} (${this.formatBytes(itemSize)})`
      );

      const freed = await this.freeSpace(itemSize, priority);
      if (!freed) {
        logger.error(`[StorageManager] Failed to free enough space for ${key}`);
        return false;
      }
    }

    // Try to set item
    try {
      localStorage.setItem(key, value);

      // Update metadata
      this.metadata.set(key, {
        key,
        size: itemSize,
        priority,
        lastAccessed: Date.now(),
        createdAt: this.metadata.get(key)?.createdAt || Date.now(),
      });

      this.saveMetadata();
      this.checkStorageHealth();

      return true;
    } catch (error: any) {
      if (error.name === 'QuotaExceededError') {
        logger.error('[StorageManager] QuotaExceededError, attempting emergency cleanup');

        // Emergency cleanup
        const freed = await this.emergencyCleanup(priority);
        if (freed) {
          try {
            localStorage.setItem(key, value);
            this.metadata.set(key, {
              key,
              size: itemSize,
              priority,
              lastAccessed: Date.now(),
              createdAt: Date.now(),
            });
            this.saveMetadata();
            return true;
          } catch {
            return false;
          }
        }
      }

      logger.error('[StorageManager] Failed to set item:', error);
      return false;
    }
  }

  /**
   * Get item and update last accessed time
   */
  getItem(key: string): string | null {
    this.initialize();

    const value = localStorage.getItem(key);
    if (value && this.metadata.has(key)) {
      const meta = this.metadata.get(key)!;
      meta.lastAccessed = Date.now();
      this.metadata.set(key, meta);
      this.saveMetadata();
    }

    return value;
  }

  /**
   * Remove item
   */
  removeItem(key: string): void {
    this.initialize();

    localStorage.removeItem(key);
    this.metadata.delete(key);
    this.saveMetadata();
  }

  /**
   * Free space by removing low-priority items
   */
  private async freeSpace(needed: number, minPriority: StoragePriority): Promise<boolean> {
    let freed = 0;

    // Sort items by priority (low to high) and last accessed (old to new)
    const items = Array.from(this.metadata.values())
      .filter(item => item.priority > minPriority) // Don't delete items with same or higher priority
      .sort((a, b) => {
        if (a.priority !== b.priority) {
          return b.priority - a.priority; // Higher priority number = lower priority
        }
        return a.lastAccessed - b.lastAccessed; // Older first
      });

    for (const item of items) {
      if (freed >= needed) break;

      logger.debug(`[StorageManager] Removing ${item.key} (${this.formatBytes(item.size)})`);
      this.removeItem(item.key);
      freed += item.size;
    }

    return freed >= needed;
  }

  /**
   * Emergency cleanup - remove all non-critical items
   */
  private async emergencyCleanup(minPriority: StoragePriority): Promise<boolean> {
    logger.warn('[StorageManager] Emergency cleanup initiated');

    const items = Array.from(this.metadata.values())
      .filter(item => item.priority > minPriority);

    for (const item of items) {
      logger.debug(`[StorageManager] Emergency removing ${item.key}`);
      this.removeItem(item.key);
    }

    return items.length > 0;
  }

  /**
   * Clear all storage (except critical items)
   */
  clearAll(keepCritical = true): void {
    this.initialize();

    if (keepCritical) {
      const items = Array.from(this.metadata.values())
        .filter(item => item.priority !== StoragePriority.CRITICAL);

      for (const item of items) {
        this.removeItem(item.key);
      }
    } else {
      localStorage.clear();
      this.metadata.clear();
    }

    this.saveMetadata();
    logger.info('[StorageManager] Storage cleared');
  }

  /**
   * Get storage statistics
   */
  getStats() {
    this.initialize();

    const size = this.getStorageSize();
    const usage = this.getUsagePercentage();

    const byPriority = {
      critical: 0,
      high: 0,
      medium: 0,
      low: 0,
    };

    for (const item of this.metadata.values()) {
      switch (item.priority) {
        case StoragePriority.CRITICAL:
          byPriority.critical += item.size;
          break;
        case StoragePriority.HIGH:
          byPriority.high += item.size;
          break;
        case StoragePriority.MEDIUM:
          byPriority.medium += item.size;
          break;
        case StoragePriority.LOW:
          byPriority.low += item.size;
          break;
      }
    }

    return {
      totalSize: size,
      formattedSize: this.formatBytes(size),
      maxSize: CONFIG.MAX_SIZE,
      formattedMaxSize: this.formatBytes(CONFIG.MAX_SIZE),
      usagePercentage: usage,
      itemCount: this.metadata.size,
      byPriority: {
        critical: this.formatBytes(byPriority.critical),
        high: this.formatBytes(byPriority.high),
        medium: this.formatBytes(byPriority.medium),
        low: this.formatBytes(byPriority.low),
      },
    };
  }
}

// Export singleton instance
export const storageManager = new StorageManager();

// Export helper functions for backward compatibility
export const setTenantItem = (key: string, value: string, priority?: StoragePriority) => {
  return storageManager.setItem(key, value, priority || StoragePriority.MEDIUM);
};

export const getTenantItem = (key: string) => {
  return storageManager.getItem(key);
};

export const removeTenantItem = (key: string) => {
  return storageManager.removeItem(key);
};

export default storageManager;
