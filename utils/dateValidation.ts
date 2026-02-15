/**
 * Date Validation and Manipulation Utilities
 * 
 * Provides safe date parsing and manipulation functions
 * to prevent Invalid Date errors throughout the application.
 */

/**
 * Check if a date string is valid
 * @param dateString - Date string to validate (YYYY-MM-DD or ISO format)
 * @returns true if valid, false otherwise
 */
export const isValidDate = (dateString: string | undefined | null): boolean => {
  if (!dateString || typeof dateString !== 'string') {
    return false;
  }

  const date = new Date(dateString);
  return date instanceof Date && !isNaN(date.getTime());
};

/**
 * Safely parse a date string
 * @param dateString - Date string to parse
 * @returns Date object or null if invalid
 */
export const parseDate = (dateString: string | undefined | null): Date | null => {
  if (!isValidDate(dateString)) {
    return null;
  }
  return new Date(dateString!);
};

/**
 * Safely add days to a date string
 * @param dateString - Date string in YYYY-MM-DD format
 * @param days - Number of days to add (can be negative)
 * @returns New date string in YYYY-MM-DD format, or empty string if invalid
 */
export const addDays = (dateString: string | undefined | null, days: number): string => {
  const date = parseDate(dateString);
  if (!date) {
    console.warn('[dateValidation] Invalid date string:', dateString);
    return '';
  }

  date.setDate(date.getDate() + days);
  return formatDate(date);
};

/**
 * Format Date object to YYYY-MM-DD string
 * @param date - Date object
 * @returns Formatted date string
 */
export const formatDate = (date: Date): string => {
  if (!(date instanceof Date) || isNaN(date.getTime())) {
    console.warn('[dateValidation] Invalid date object:', date);
    return '';
  }

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

/**
 * Format Date object to ISO string (YYYY-MM-DDTHH:mm:ss.sssZ)
 * @param date - Date object
 * @returns ISO formatted string
 */
export const formatISO = (date: Date): string => {
  if (!(date instanceof Date) || isNaN(date.getTime())) {
    console.warn('[dateValidation] Invalid date object:', date);
    return '';
  }

  return date.toISOString();
};

/**
 * Get today's date in YYYY-MM-DD format
 * @returns Today's date string
 */
export const getToday = (): string => {
  return formatDate(new Date());
};

/**
 * Compare two date strings
 * @param date1 - First date string
 * @param date2 - Second date string
 * @returns -1 if date1 < date2, 0 if equal, 1 if date1 > date2, null if invalid
 */
export const compareDates = (
  date1: string | undefined | null,
  date2: string | undefined | null
): number | null => {
  const d1 = parseDate(date1);
  const d2 = parseDate(date2);

  if (!d1 || !d2) {
    return null;
  }

  const time1 = d1.getTime();
  const time2 = d2.getTime();

  if (time1 < time2) return -1;
  if (time1 > time2) return 1;
  return 0;
};

/**
 * Check if date1 is before date2
 * @param date1 - First date string
 * @param date2 - Second date string
 * @returns true if date1 is before date2
 */
export const isBefore = (
  date1: string | undefined | null,
  date2: string | undefined | null
): boolean => {
  const result = compareDates(date1, date2);
  return result === -1;
};

/**
 * Check if date1 is after date2
 * @param date1 - First date string
 * @param date2 - Second date string
 * @returns true if date1 is after date2
 */
export const isAfter = (
  date1: string | undefined | null,
  date2: string | undefined | null
): boolean => {
  const result = compareDates(date1, date2);
  return result === 1;
};

/**
 * Calculate difference in days between two dates
 * @param date1 - First date string
 * @param date2 - Second date string
 * @returns Number of days difference, or null if invalid
 */
export const daysDifference = (
  date1: string | undefined | null,
  date2: string | undefined | null
): number | null => {
  const d1 = parseDate(date1);
  const d2 = parseDate(date2);

  if (!d1 || !d2) {
    return null;
  }

  const diffTime = Math.abs(d2.getTime() - d1.getTime());
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  return diffDays;
};

/**
 * Format date for display (Vietnamese format)
 * @param dateString - Date string
 * @param includeTime - Whether to include time
 * @returns Formatted date string (e.g., "15/01/2024" or "15/01/2024 14:30")
 */
export const formatDateVN = (
  dateString: string | undefined | null,
  includeTime = false
): string => {
  const date = parseDate(dateString);
  if (!date) {
    return '';
  }

  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = date.getFullYear();

  if (includeTime) {
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    return `${day}/${month}/${year} ${hours}:${minutes}`;
  }

  return `${day}/${month}/${year}`;
};

/**
 * Get month name in Vietnamese
 * @param monthNumber - Month number (1-12)
 * @returns Vietnamese month name
 */
export const getMonthNameVN = (monthNumber: number): string => {
  const months = [
    'Tháng 1', 'Tháng 2', 'Tháng 3', 'Tháng 4',
    'Tháng 5', 'Tháng 6', 'Tháng 7', 'Tháng 8',
    'Tháng 9', 'Tháng 10', 'Tháng 11', 'Tháng 12'
  ];

  if (monthNumber < 1 || monthNumber > 12) {
    return '';
  }

  return months[monthNumber - 1];
};

/**
 * Parse Vietnamese date format (DD/MM/YYYY) to YYYY-MM-DD
 * @param vnDate - Date in DD/MM/YYYY format
 * @returns Date in YYYY-MM-DD format
 */
export const parseVNDate = (vnDate: string | undefined | null): string => {
  if (!vnDate || typeof vnDate !== 'string') {
    return '';
  }

  const parts = vnDate.split('/');
  if (parts.length !== 3) {
    return '';
  }

  const [day, month, year] = parts;
  const dateString = `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;

  if (!isValidDate(dateString)) {
    return '';
  }

  return dateString;
};

/**
 * Get start of month for a given date
 * @param dateString - Date string
 * @returns First day of the month in YYYY-MM-DD format
 */
export const getStartOfMonth = (dateString: string | undefined | null): string => {
  const date = parseDate(dateString);
  if (!date) {
    return '';
  }

  date.setDate(1);
  return formatDate(date);
};

/**
 * Get end of month for a given date
 * @param dateString - Date string
 * @returns Last day of the month in YYYY-MM-DD format
 */
export const getEndOfMonth = (dateString: string | undefined | null): string => {
  const date = parseDate(dateString);
  if (!date) {
    return '';
  }

  date.setMonth(date.getMonth() + 1);
  date.setDate(0);
  return formatDate(date);
};

/**
 * Validate date range
 * @param startDate - Start date string
 * @param endDate - End date string
 * @returns true if valid range (start <= end)
 */
export const isValidDateRange = (
  startDate: string | undefined | null,
  endDate: string | undefined | null
): boolean => {
  if (!isValidDate(startDate) || !isValidDate(endDate)) {
    return false;
  }

  const result = compareDates(startDate, endDate);
  return result !== null && result <= 0;
};
