/**
 * Unit Tests for Storage Manager
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { storageManager, StoragePriority } from '../storageManager';

describe('storageManager', () => {
  beforeEach(() => {
    // Clear localStorage before each test
    localStorage.clear();
    vi.clearAllMocks();
  });

  describe('setItem', () => {
    it('should store item with priority', async () => {
      await storageManager.setItem('test-key', 'test-value', StoragePriority.HIGH);
      const value = storageManager.getItem('test-key');
      expect(value).toBe('test-value');
    });

    it('should handle QuotaExceededError', async () => {
      // Mock localStorage to throw QuotaExceededError
      const originalSetItem = Storage.prototype.setItem;
      Storage.prototype.setItem = vi.fn(() => {
        throw new DOMException('QuotaExceededError');
      });

      await storageManager.setItem('test-key', 'test-value', StoragePriority.LOW);

      // Restore original
      Storage.prototype.setItem = originalSetItem;
    });
  });

  describe('getItem', () => {
    it('should retrieve stored item', async () => {
      await storageManager.setItem('test-key', 'test-value');
      const value = storageManager.getItem('test-key');
      expect(value).toBe('test-value');
    });

    it('should return null for non-existent key', () => {
      const value = storageManager.getItem('non-existent');
      expect(value).toBeNull();
    });
  });

  describe('removeItem', () => {
    it('should remove item', async () => {
      await storageManager.setItem('test-key', 'test-value');
      storageManager.removeItem('test-key');
      const value = storageManager.getItem('test-key');
      expect(value).toBeNull();
    });
  });

  describe('getStats', () => {
    it('should return storage statistics', async () => {
      await storageManager.setItem('test-key', 'test-value');
      const stats = storageManager.getStats();
      
      expect(stats).toHaveProperty('totalSize');
      expect(stats).toHaveProperty('itemCount');
      expect(stats).toHaveProperty('usagePercentage');
      expect(stats).toHaveProperty('formattedSize');
      expect(stats.itemCount).toBeGreaterThan(0);
    });
  });

  describe('clearAll', () => {
    it('should clear all items', async () => {
      await storageManager.setItem('key1', 'value1');
      await storageManager.setItem('key2', 'value2');
      
      storageManager.clearAll();
      
      expect(storageManager.getItem('key1')).toBeNull();
      expect(storageManager.getItem('key2')).toBeNull();
    });

    it('should keep critical items when keepCritical is true', async () => {
      await storageManager.setItem('critical', 'value', StoragePriority.CRITICAL);
      await storageManager.setItem('normal', 'value', StoragePriority.MEDIUM);
      
      storageManager.clearAll(true);
      
      expect(storageManager.getItem('critical')).toBe('value');
      expect(storageManager.getItem('normal')).toBeNull();
    });
  });

  describe('priority system', () => {
    it('should respect priority levels', async () => {
      await storageManager.setItem('critical', 'value', StoragePriority.CRITICAL);
      await storageManager.setItem('high', 'value', StoragePriority.HIGH);
      await storageManager.setItem('medium', 'value', StoragePriority.MEDIUM);
      await storageManager.setItem('low', 'value', StoragePriority.LOW);
      
      const stats = storageManager.getStats();
      expect(stats.itemCount).toBe(4);
    });
  });
});
