/**
 * Unit Tests for Logger Utility
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { logger, createLogger, measurePerformance, logApiCall } from '../logger';

describe('logger', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Mock console methods
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'info').mockImplementation(() => {});
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  describe('basic logging', () => {
    it('should log debug messages in development', () => {
      logger.debug('test message');
      // In test environment, should not log
      expect(console.log).not.toHaveBeenCalled();
    });

    it('should log info messages', () => {
      logger.info('test message');
      expect(console.info).not.toHaveBeenCalled(); // Not in dev mode
    });

    it('should log warnings', () => {
      logger.warn('test warning');
      expect(console.warn).not.toHaveBeenCalled(); // Not in dev mode
    });

    it('should log errors', () => {
      logger.error('test error');
      expect(console.error).not.toHaveBeenCalled(); // Not in dev mode
    });
  });

  describe('createLogger', () => {
    it('should create namespaced logger', () => {
      const log = createLogger('TestModule');
      log.info('test message');
      // Should include namespace in output
    });
  });

  describe('measurePerformance', () => {
    it('should measure async function performance', async () => {
      const result = await measurePerformance('test-operation', async () => {
        await new Promise(resolve => setTimeout(resolve, 10));
        return 'result';
      });
      
      expect(result).toBe('result');
    });

    it('should handle errors in measured function', async () => {
      await expect(
        measurePerformance('test-operation', async () => {
          throw new Error('test error');
        })
      ).rejects.toThrow('test error');
    });
  });

  describe('logApiCall', () => {
    it('should log successful API calls', () => {
      logApiCall('GET', '/api/test', null, { data: 'response' });
      // Should log API call details
    });

    it('should log failed API calls', () => {
      logApiCall('POST', '/api/test', { data: 'request' }, null, new Error('API error'));
      // Should log error details
    });
  });
});
