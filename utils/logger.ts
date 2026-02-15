/**
 * Logger Utility
 * 
 * Provides conditional logging that only outputs in development mode.
 * Prevents console clutter and potential security issues in production.
 */

const isDev = import.meta.env.DEV;
const isTest = import.meta.env.MODE === 'test';

/**
 * Log levels
 */
export enum LogLevel {
  DEBUG = 'DEBUG',
  INFO = 'INFO',
  WARN = 'WARN',
  ERROR = 'ERROR',
}

/**
 * Logger configuration
 */
interface LoggerConfig {
  enableInProduction?: boolean;
  minLevel?: LogLevel;
  prefix?: string;
}

const defaultConfig: LoggerConfig = {
  enableInProduction: false,
  minLevel: LogLevel.DEBUG,
  prefix: '',
};

let config = { ...defaultConfig };

/**
 * Configure logger
 * @param newConfig - Logger configuration
 */
export const configureLogger = (newConfig: Partial<LoggerConfig>) => {
  config = { ...config, ...newConfig };
};

/**
 * Check if logging is enabled for a given level
 */
const isEnabled = (level: LogLevel): boolean => {
  // Always log errors
  if (level === LogLevel.ERROR) {
    return true;
  }

  // Don't log in test mode
  if (isTest) {
    return false;
  }

  // Check if enabled in production
  if (!isDev && !config.enableInProduction) {
    return false;
  }

  // Check minimum level
  const levels = [LogLevel.DEBUG, LogLevel.INFO, LogLevel.WARN, LogLevel.ERROR];
  const currentLevelIndex = levels.indexOf(level);
  const minLevelIndex = levels.indexOf(config.minLevel || LogLevel.DEBUG);

  return currentLevelIndex >= minLevelIndex;
};

/**
 * Format log message with timestamp and prefix
 */
const formatMessage = (level: LogLevel, ...args: any[]): any[] => {
  const timestamp = new Date().toISOString();
  const prefix = config.prefix ? `[${config.prefix}]` : '';
  const levelStr = `[${level}]`;

  return [
    `${timestamp} ${levelStr}${prefix}`,
    ...args,
  ];
};

/**
 * Logger object with methods for different log levels
 */
export const logger = {
  /**
   * Debug level logging (most verbose)
   * Only shown in development mode
   */
  debug: (...args: any[]) => {
    if (isEnabled(LogLevel.DEBUG)) {
      console.log(...formatMessage(LogLevel.DEBUG, ...args));
    }
  },

  /**
   * Info level logging
   * General information about app state
   */
  info: (...args: any[]) => {
    if (isEnabled(LogLevel.INFO)) {
      console.log(...formatMessage(LogLevel.INFO, ...args));
    }
  },

  /**
   * Warning level logging
   * Potential issues that don't prevent app from working
   */
  warn: (...args: any[]) => {
    if (isEnabled(LogLevel.WARN)) {
      console.warn(...formatMessage(LogLevel.WARN, ...args));
    }
  },

  /**
   * Error level logging
   * Always logged, even in production
   */
  error: (...args: any[]) => {
    console.error(...formatMessage(LogLevel.ERROR, ...args));

    // TODO: Send to error tracking service in production
    // if (!isDev) {
    //   Sentry.captureException(args[0]);
    // }
  },

  /**
   * Group logging (for related logs)
   */
  group: (label: string, fn: () => void) => {
    if (isDev) {
      console.group(label);
      fn();
      console.groupEnd();
    } else {
      fn();
    }
  },

  /**
   * Table logging (for arrays/objects)
   */
  table: (data: any) => {
    if (isDev) {
      console.table(data);
    }
  },

  /**
   * Time measurement
   */
  time: (label: string) => {
    if (isDev) {
      console.time(label);
    }
  },

  timeEnd: (label: string) => {
    if (isDev) {
      console.timeEnd(label);
    }
  },

  /**
   * Assert logging
   */
  assert: (condition: boolean, ...args: any[]) => {
    if (isDev) {
      console.assert(condition, ...args);
    }
  },
};

/**
 * Create a namespaced logger
 * @param namespace - Namespace for the logger (e.g., 'PersonnelContext')
 * @returns Logger with namespace prefix
 */
export const createLogger = (namespace: string) => {
  return {
    debug: (...args: any[]) => logger.debug(`[${namespace}]`, ...args),
    info: (...args: any[]) => logger.info(`[${namespace}]`, ...args),
    warn: (...args: any[]) => logger.warn(`[${namespace}]`, ...args),
    error: (...args: any[]) => logger.error(`[${namespace}]`, ...args),
    group: (label: string, fn: () => void) => logger.group(`[${namespace}] ${label}`, fn),
    table: (data: any) => logger.table(data),
    time: (label: string) => logger.time(`[${namespace}] ${label}`),
    timeEnd: (label: string) => logger.timeEnd(`[${namespace}] ${label}`),
  };
};

/**
 * Performance logger
 * Measures execution time of async functions
 */
export const measurePerformance = async <T>(
  label: string,
  fn: () => Promise<T>
): Promise<T> => {
  if (!isDev) {
    return fn();
  }

  const start = performance.now();
  logger.debug(`[Performance] ${label} - Started`);

  try {
    const result = await fn();
    const duration = performance.now() - start;
    logger.debug(`[Performance] ${label} - Completed in ${duration.toFixed(2)}ms`);
    return result;
  } catch (error) {
    const duration = performance.now() - start;
    logger.error(`[Performance] ${label} - Failed after ${duration.toFixed(2)}ms`, error);
    throw error;
  }
};

/**
 * API call logger
 * Logs API requests and responses
 */
export const logApiCall = (
  method: string,
  endpoint: string,
  data?: any,
  response?: any,
  error?: any
) => {
  if (!isDev) return;

  logger.group(`API ${method} ${endpoint}`, () => {
    if (data) {
      logger.debug('Request:', data);
    }
    if (response) {
      logger.debug('Response:', response);
    }
    if (error) {
      logger.error('Error:', error);
    }
  });
};

// Export default logger
export default logger;
