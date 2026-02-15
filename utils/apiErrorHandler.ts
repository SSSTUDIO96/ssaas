/**
 * API Error Handler Utility
 * Provides consistent error handling and user feedback across all contexts
 */

export interface ApiErrorOptions {
    operation: string;
    context: string;
    showNotification?: boolean;
}

/**
 * Handle API errors with consistent logging and optional user notification
 */
export const handleApiError = (error: any, options: ApiErrorOptions): void => {
    const { operation, context, showNotification = true } = options;
    
    // Log error for debugging
    console.error(`[${context}] ${operation} failed:`, error);
    
    // Show user notification if enabled
    if (showNotification && typeof window !== 'undefined') {
        // Try to get notification context if available
        try {
            const notificationEvent = new CustomEvent('app-notification', {
                detail: {
                    title: 'Lỗi kết nối',
                    message: `Không thể ${operation}. Đã lưu tạm thời.`,
                    category: 'Hệ thống',
                    type: 'warning'
                }
            });
            window.dispatchEvent(notificationEvent);
        } catch (e) {
            // Fallback: console only
            console.warn(`[${context}] Could not show notification:`, e);
        }
    }
};

/**
 * Handle API success with optional user notification
 */
export const handleApiSuccess = (operation: string, context: string, showNotification: boolean = false): void => {
    console.log(`[${context}] ${operation} succeeded`);
    
    if (showNotification && typeof window !== 'undefined') {
        try {
            const notificationEvent = new CustomEvent('app-notification', {
                detail: {
                    title: 'Thành công',
                    message: `${operation} thành công`,
                    category: 'Hệ thống',
                    type: 'success'
                }
            });
            window.dispatchEvent(notificationEvent);
        } catch (e) {
            console.warn(`[${context}] Could not show notification:`, e);
        }
    }
};

/**
 * Extract error message from various error formats
 */
export const getErrorMessage = (error: any): string => {
    if (typeof error === 'string') return error;
    if (error?.response?.data?.message) return error.response.data.message;
    if (error?.message) return error.message;
    return 'Unknown error';
};
