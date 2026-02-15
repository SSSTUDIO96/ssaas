import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { getTenantItem, setTenantItem } from '../utils/tenantStorage';

export type NotificationCategory = 'Lịch chụp' | 'Hợp đồng' | 'Kho trang phục' | 'Tài chính' | 'Hệ thống';
export type NotificationType = 'info' | 'success' | 'warning' | 'error';

// New: Department groups for notifications
export type NotificationDepartment = 'Sale' | 'Lễ Tân' | 'Photo' | 'Makeup' | 'Chung';

// New: Action types within each department
export type NotificationAction =
    // Sale
    | 'contract_created' | 'schedule_updated' | 'concept_updated' | 'costume_assigned'
    // Lễ Tân
    | 'costume_updated' | 'payment_added' | 'product_handover' | 'costume_handover'
    // Photo
    | 'work_completed' | 'progress_updated'
    // Makeup
    | 'time_updated' | 'makeup_completed'
    // Chung / Schedule triggers
    | 'schedule_assigned' | 'schedule_changed' | 'schedule_cancelled' | 'schedule_time_changed' | 'personnel_changed'
    | 'order_received' | 'system' | 'other';

export interface Notification {
    id: string;
    title: string;
    message: string;
    category: NotificationCategory;
    type: NotificationType;
    timestamp: string;
    read: boolean;
    link?: string;
    // New fields
    department?: NotificationDepartment;
    action?: NotificationAction;
    // For schedule-related notifications
    targetUserId?: string; // User who should receive this notification
}

interface NotificationContextType {
    notifications: Notification[];
    unreadCount: number;
    notify: (title: string, message: string, category: NotificationCategory, type?: NotificationType, link?: string) => void;
    notifyDepartment: (options: DepartmentNotifyOptions) => void;
    markAsRead: (id: string) => void;
    markAllAsRead: () => void;
    clearAll: () => void;
}

// Options for department-based notifications
export interface DepartmentNotifyOptions {
    title: string;
    message: string;
    department: NotificationDepartment;
    action: NotificationAction;
    type?: NotificationType;
    link?: string;
    targetUserId?: string;
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

export const NotificationProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
    const [notifications, setNotifications] = useState<Notification[]>(() => {
        if (typeof window !== 'undefined') {
            const saved = getTenantItem('app_notifications');
            return saved ? JSON.parse(saved) : [];
        }
        return [];
    });

    useEffect(() => {
        setTenantItem('app_notifications', JSON.stringify(notifications));
    }, [notifications]);

    // Listen for app-notification events from API error handler
    useEffect(() => {
        const handleNotificationEvent = (event: any) => {
            const { title, message, category, type, link } = event.detail;
            notify(title, message, category, type, link);
        };

        if (typeof window !== 'undefined') {
            window.addEventListener('app-notification', handleNotificationEvent);
            return () => {
                window.removeEventListener('app-notification', handleNotificationEvent);
            };
        }
    }, []);

    const unreadCount = notifications.filter(n => !n.read).length;

    const notify = (title: string, message: string, category: NotificationCategory, type: NotificationType = 'info', link?: string) => {
        const newNotification: Notification = {
            id: `notif-${Date.now()}-${Math.random()}`,
            title,
            message,
            category,
            type,
            timestamp: new Date().toISOString(),
            read: false,
            link
        };
        setNotifications(prev => [newNotification, ...prev]);
    };

    // Helper to map department to legacy category
    const mapDepartmentToCategory = (dept: NotificationDepartment): NotificationCategory => {
        switch (dept) {
            case 'Sale': return 'Hợp đồng';
            case 'Lễ Tân': return 'Kho trang phục';
            case 'Photo': return 'Lịch chụp';
            case 'Makeup': return 'Lịch chụp';
            case 'Chung': return 'Hệ thống';
            default: return 'Hệ thống';
        }
    };

    // New notify function with department support and deduplication
    const notifyDepartment = (options: DepartmentNotifyOptions) => {
        const { title, message, department, action, type = 'info', link, targetUserId } = options;

        // Deduplication: Check if similar notification exists within 1 minute
        setNotifications(prev => {
            const oneMinuteAgo = Date.now() - 60000;

            // Check for duplicate: same action, same link (contract), same targetUserId
            const isDuplicate = prev.some(existing => {
                const existingTime = new Date(existing.timestamp).getTime();
                return (
                    existingTime > oneMinuteAgo &&
                    existing.action === action &&
                    existing.link === link &&
                    existing.targetUserId === targetUserId &&
                    existing.department === department
                );
            });

            if (isDuplicate) {
                console.log('[Notification] Skipped duplicate:', title, action, link);
                return prev; // Don't add duplicate
            }

            const newNotification: Notification = {
                id: `notif-${Date.now()}-${Math.random()}`,
                title,
                message,
                category: mapDepartmentToCategory(department),
                type,
                timestamp: new Date().toISOString(),
                read: false,
                link,
                department,
                action,
                targetUserId
            };

            return [newNotification, ...prev];
        });
    };

    const markAsRead = (id: string) => {
        setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
    };

    const markAllAsRead = () => {
        setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    };

    const clearAll = () => {
        setNotifications([]);
    };

    return (
        <NotificationContext.Provider value={{ notifications, unreadCount, notify, notifyDepartment, markAsRead, markAllAsRead, clearAll }}>
            {children}
        </NotificationContext.Provider>
    );
};

export const useNotification = () => {
    const context = useContext(NotificationContext);
    if (!context) throw new Error("useNotification must be used within NotificationProvider");
    return context;
};
