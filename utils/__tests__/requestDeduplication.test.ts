/**
 * Unit Tests for Request Deduplication
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { requestDeduplicator, withDeduplication } from '../requestDeduplication';

describe('requestDeduplication', () => {
  beforeEach(() => {
    requestDeduplicator.clear();
    vi.clearAllMocks();
  });

  describe('deduplicate', () => {
    it('should execute request only once for duplicate calls', async () => {
      const mockFn = vi.fn().mockResolvedValue('result');
      
      // Make two identical requests simultaneously
      const [result1, result2] = await Promise.all([
        requestDeduplicator.deduplicate('GET', '/api/test', mockFn),
        requestDeduplicator.deduplicate('GET', '/api/test', mockFn),
      ]);
      
      expect(result1).toBe('result');
      expect(result2).toBe('result');
      expect(mockFn).toHaveBeenCalledTimes(1); // Only called once
    });

    it('should execute separate requests for different endpoints', async () => {
      const mockFn1 = vi.fn().mockResolvedValue('result1');
      const mockFn2 = vi.fn().mockResolvedValue('result2');
      
      const [result1, result2] = await Promise.all([
        requestDeduplicator.deduplicate('GET', '/api/test1', mockFn1),
        requestDeduplicator.deduplicate('GET', '/api/test2', mockFn2),
      ]);
      
      expect(result1).toBe('result1');
      expect(result2).toBe('result2');
      expect(mockFn1).toHaveBeenCalledTimes(1);
      expect(mockFn2).toHaveBeenCalledTimes(1);
    });

    it('should handle errors correctly', async () => {
      const mockFn = vi.fn().mockRejectedValue(new Error('API error'));
      
      await expect(
        requestDeduplicator.deduplicate('GET', '/api/test', mockFn)
      ).rejects.toThrow('API error');
      
      expect(mockFn).toHaveBeenCalledTimes(1);
    });

    it('should differentiate requests with different data', async () => {
      const mockFn = vi.fn().mockResolvedValue('result');
      
      await Promise.all([
        requestDeduplicator.deduplicate('POST', '/api/test', mockFn, { id: 1 }),
        requestDeduplicator.deduplicate('POST', '/api/test', mockFn, { id: 2 }),
      ]);
      
      expect(mockFn).toHaveBeenCalledTimes(2); // Different data = different requests
    });
  });

  describe('withDeduplication', () => {
    it('should wrap request function with deduplication', async () => {
      const mockFn = vi.fn().mockResolvedValue('result');
      
      const result = await withDeduplication('GET', '/api/test', mockFn);
      
      expect(result).toBe('result');
      expect(mockFn).toHaveBeenCalledTimes(1);
    });
  });

  describe('getPendingCount', () => {
    it('should return number of pending requests', async () => {
      const mockFn = vi.fn().mockImplementation(() => 
        new Promise(resolve => setTimeout(() => resolve('result'), 100))
      );
      
      // Start multiple requests
      const promises = [
        requestDeduplicator.deduplicate('GET', '/api/test1', mockFn),
        requestDeduplicator.deduplicate('GET', '/api/test2', mockFn),
      ];
      
      expect(requestDeduplicator.getPendingCount()).toBeGreaterThan(0);
      
      await Promise.all(promises);
      
      expect(requestDeduplicator.getPendingCount()).toBe(0);
    });
  });

  describe('clear', () => {
    it('should clear all pending requests', () => {
      requestDeduplicator.clear();
      expect(requestDeduplicator.getPendingCount()).toBe(0);
    });
  });
});
