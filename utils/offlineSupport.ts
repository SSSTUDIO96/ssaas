/**
 * Offline Support Utilities
 * 
 * Provides network detection, sync queue management, and offline fallback
 */

export interface QueuedOperation {
  id: string;
  type: 'create' | 'update' | 'delete';
  endpoint: string;
  data?: any;
  timestamp: number;
  retries: number;
}

class OfflineManager {
  private isOnline: boolean = navigator.onLine;
  private syncQueue: QueuedOperation[] = [];
  private listeners: Set<(isOnline: boolean) => void> = new Set();
  private syncInProgress: boolean = false;

  constructor() {
    this.loadQueue();
    this.setupListeners();
  }

  /**
   * Setup online/offline event listeners
   */
  private setupListeners() {
    window.addEventListener('online', () => {
      console.log('[OfflineManager] Network online');
      this.isOnline = true;
      this.notifyListeners(true);
      this.processSyncQueue();
    });

    window.addEventListener('offline', () => {
      console.log('[OfflineManager] Network offline');
      this.isOnline = false;
      this.notifyListeners(false);
    });
  }

  /**
   * Load sync queue from localStorage
   */
  private loadQueue() {
    try {
      const saved = localStorage.getItem('offline_sync_queue');
      if (saved) {
        this.syncQueue = JSON.parse(saved);
        console.log(`[OfflineManager] Loaded ${this.syncQueue.length} queued operations`);
      }
    } catch (error) {
      console.error('[OfflineManager] Failed to load sync queue:', error);
    }
  }

  /**
   * Save sync queue to localStorage
   */
  private saveQueue() {
    try {
      localStorage.setItem('offline_sync_queue', JSON.stringify(this.syncQueue));
    } catch (error) {
      console.error('[OfflineManager] Failed to save sync queue:', error);
    }
  }

  /**
   * Add operation to sync queue
   */
  queueOperation(operation: Omit<QueuedOperation, 'id' | 'timestamp' | 'retries'>) {
    const queuedOp: QueuedOperation = {
      ...operation,
      id: `op-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      timestamp: Date.now(),
      retries: 0,
    };

    this.syncQueue.push(queuedOp);
    this.saveQueue();
    console.log(`[OfflineManager] Queued operation: ${operation.type} ${operation.endpoint}`);

    // Try to sync immediately if online
    if (this.isOnline) {
      this.processSyncQueue();
    }
  }

  /**
   * Process sync queue
   */
  async processSyncQueue() {
    if (this.syncInProgress || !this.isOnline || this.syncQueue.length === 0) {
      return;
    }

    this.syncInProgress = true;
    console.log(`[OfflineManager] Processing ${this.syncQueue.length} queued operations`);

    const operations = [...this.syncQueue];
    const failed: QueuedOperation[] = [];

    for (const operation of operations) {
      try {
        await this.executeOperation(operation);
        console.log(`[OfflineManager] Synced: ${operation.type} ${operation.endpoint}`);
      } catch (error) {
        console.error(`[OfflineManager] Failed to sync operation:`, error);
        operation.retries++;
        
        // Keep in queue if retries < 3
        if (operation.retries < 3) {
          failed.push(operation);
        } else {
          console.error(`[OfflineManager] Max retries exceeded for operation:`, operation);
        }
      }
    }

    this.syncQueue = failed;
    this.saveQueue();
    this.syncInProgress = false;

    if (this.syncQueue.length > 0) {
      console.log(`[OfflineManager] ${this.syncQueue.length} operations still in queue`);
    } else {
      console.log('[OfflineManager] Sync queue empty');
    }
  }

  /**
   * Execute a queued operation
   */
  private async executeOperation(operation: QueuedOperation): Promise<void> {
    const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';
    const url = `${API_BASE_URL}${operation.endpoint}`;

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };

    const token = localStorage.getItem('auth_token');
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const options: RequestInit = {
      method: operation.type === 'create' ? 'POST' : operation.type === 'update' ? 'PUT' : 'DELETE',
      headers,
    };

    if (operation.data) {
      options.body = JSON.stringify(operation.data);
    }

    const response = await fetch(url, options);

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
  }

  /**
   * Subscribe to online/offline status changes
   */
  subscribe(listener: (isOnline: boolean) => void) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  /**
   * Notify all listeners of status change
   */
  private notifyListeners(isOnline: boolean) {
    this.listeners.forEach(listener => listener(isOnline));
  }

  /**
   * Get current online status
   */
  getOnlineStatus(): boolean {
    return this.isOnline;
  }

  /**
   * Get queue length
   */
  getQueueLength(): number {
    return this.syncQueue.length;
  }

  /**
   * Clear sync queue (use with caution)
   */
  clearQueue() {
    this.syncQueue = [];
    this.saveQueue();
    console.log('[OfflineManager] Sync queue cleared');
  }
}

// Singleton instance
export const offlineManager = new OfflineManager();

/**
 * React hook for offline support
 */
export const useOfflineSupport = () => {
  const [isOnline, setIsOnline] = React.useState(offlineManager.getOnlineStatus());
  const [queueLength, setQueueLength] = React.useState(offlineManager.getQueueLength());

  React.useEffect(() => {
    const unsubscribe = offlineManager.subscribe((online) => {
      setIsOnline(online);
      setQueueLength(offlineManager.getQueueLength());
    });

    // Update queue length periodically
    const interval = setInterval(() => {
      setQueueLength(offlineManager.getQueueLength());
    }, 5000);

    return () => {
      unsubscribe();
      clearInterval(interval);
    };
  }, []);

  return {
    isOnline,
    queueLength,
    queueOperation: offlineManager.queueOperation.bind(offlineManager),
    processSyncQueue: offlineManager.processSyncQueue.bind(offlineManager),
    clearQueue: offlineManager.clearQueue.bind(offlineManager),
  };
};

// Add React import for the hook
import React from 'react';
