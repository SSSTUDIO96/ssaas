/**
 * Unit Tests for Date Validation Utility
 */

import { describe, it, expect } from 'vitest';
import {
  isValidDate,
  parseDate,
  addDays,
  subtractDays,
  formatDate,
  formatDateVN,
  compareDates,
  isBefore,
  isAfter,
  daysDifference,
  getStartOfMonth,
  getEndOfMonth,
  isValidDateRange,
  getCurrentMonth,
  getPreviousMonth,
} from '../dateValidation';

describe('dateValidation', () => {
  describe('isValidDate', () => {
    it('should return true for valid dates', () => {
      expect(isValidDate('2024-01-15')).toBe(true);
      expect(isValidDate('2024-12-31')).toBe(true);
    });

    it('should return false for invalid dates', () => {
      expect(isValidDate('invalid')).toBe(false);
      expect(isValidDate('2024-13-01')).toBe(false);
      expect(isValidDate('2024-02-30')).toBe(false);
      expect(isValidDate('')).toBe(false);
    });
  });

  describe('parseDate', () => {
    it('should parse valid dates', () => {
      const date = parseDate('2024-01-15');
      expect(date).toBeInstanceOf(Date);
      expect(date?.getFullYear()).toBe(2024);
      expect(date?.getMonth()).toBe(0); // January
      expect(date?.getDate()).toBe(15);
    });

    it('should return null for invalid dates', () => {
      expect(parseDate('invalid')).toBeNull();
      expect(parseDate('')).toBeNull();
    });
  });

  describe('addDays', () => {
    it('should add days correctly', () => {
      expect(addDays('2024-01-15', 5)).toBe('2024-01-20');
      expect(addDays('2024-01-28', 5)).toBe('2024-02-02');
    });

    it('should return null for invalid dates', () => {
      expect(addDays('invalid', 5)).toBeNull();
    });
  });

  describe('subtractDays', () => {
    it('should subtract days correctly', () => {
      expect(subtractDays('2024-01-20', 5)).toBe('2024-01-15');
      expect(subtractDays('2024-02-02', 5)).toBe('2024-01-28');
    });
  });

  describe('formatDate', () => {
    it('should format date as YYYY-MM-DD', () => {
      const date = new Date('2024-01-15');
      expect(formatDate(date)).toBe('2024-01-15');
    });
  });

  describe('formatDateVN', () => {
    it('should format date as DD/MM/YYYY', () => {
      expect(formatDateVN('2024-01-15')).toBe('15/01/2024');
      expect(formatDateVN('2024-12-31')).toBe('31/12/2024');
    });

    it('should return empty string for invalid dates', () => {
      expect(formatDateVN('invalid')).toBe('');
    });
  });

  describe('compareDates', () => {
    it('should compare dates correctly', () => {
      expect(compareDates('2024-01-15', '2024-01-20')).toBeLessThan(0);
      expect(compareDates('2024-01-20', '2024-01-15')).toBeGreaterThan(0);
      expect(compareDates('2024-01-15', '2024-01-15')).toBe(0);
    });
  });

  describe('isBefore', () => {
    it('should check if date is before another', () => {
      expect(isBefore('2024-01-15', '2024-01-20')).toBe(true);
      expect(isBefore('2024-01-20', '2024-01-15')).toBe(false);
    });
  });

  describe('isAfter', () => {
    it('should check if date is after another', () => {
      expect(isAfter('2024-01-20', '2024-01-15')).toBe(true);
      expect(isAfter('2024-01-15', '2024-01-20')).toBe(false);
    });
  });

  describe('daysDifference', () => {
    it('should calculate days difference', () => {
      expect(daysDifference('2024-01-15', '2024-01-20')).toBe(5);
      expect(daysDifference('2024-01-20', '2024-01-15')).toBe(-5);
    });
  });

  describe('getStartOfMonth', () => {
    it('should get start of month', () => {
      expect(getStartOfMonth('2024-01-15')).toBe('2024-01-01');
      expect(getStartOfMonth('2024-12-31')).toBe('2024-12-01');
    });
  });

  describe('getEndOfMonth', () => {
    it('should get end of month', () => {
      expect(getEndOfMonth('2024-01-15')).toBe('2024-01-31');
      expect(getEndOfMonth('2024-02-15')).toBe('2024-02-29'); // Leap year
      expect(getEndOfMonth('2023-02-15')).toBe('2023-02-28'); // Non-leap year
    });
  });

  describe('isValidDateRange', () => {
    it('should validate date ranges', () => {
      expect(isValidDateRange('2024-01-15', '2024-01-20')).toBe(true);
      expect(isValidDateRange('2024-01-20', '2024-01-15')).toBe(false);
      expect(isValidDateRange('invalid', '2024-01-20')).toBe(false);
    });
  });

  describe('getCurrentMonth', () => {
    it('should return current month in YYYY-MM format', () => {
      const result = getCurrentMonth();
      expect(result).toMatch(/^\d{4}-\d{2}$/);
    });
  });

  describe('getPreviousMonth', () => {
    it('should return previous month', () => {
      expect(getPreviousMonth('2024-02')).toBe('2024-01');
      expect(getPreviousMonth('2024-01')).toBe('2023-12');
    });
  });
});
