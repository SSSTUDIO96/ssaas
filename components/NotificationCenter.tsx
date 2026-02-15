import React, { useState, useMemo } from 'react';
import { useNotification, Notification, NotificationDepartment, NotificationAction } from '../contexts/NotificationContext';
import { useAuth } from '../contexts/AuthContext';
import { Page } from '../types';
import { ChevronDownIcon, ChevronRightIcon } from '@heroicons/react/24/solid';

interface NotificationCenterProps {
    isOpen: boolean;
    onClose: () => void;
    onNavigate: (page: Page) => void;
}

// Department colors matching personnel groups
const DEPARTMENT_COLORS: Record<NotificationDepartment, { bg: string; text: string; border: string; badge: string }> = {
    'Sale': {
        bg: 'bg-green-50 dark:bg-green-900/20',
        text: 'text-green-700 dark:text-green-300',
        border: 'border-green-200 dark:border-green-800',
        badge: 'bg-green-500'
    },
    'Lễ Tân': {
        bg: 'bg-blue-50 dark:bg-blue-900/20',
        text: 'text-blue-700 dark:text-blue-300',
        border: 'border-blue-200 dark:border-blue-800',
        badge: 'bg-blue-500'
    },
    'Photo': {
        bg: 'bg-purple-50 dark:bg-purple-900/20',
        text: 'text-purple-700 dark:text-purple-300',
        border: 'border-purple-200 dark:border-purple-800',
        badge: 'bg-purple-500'
    },
    'Makeup': {
        bg: 'bg-pink-50 dark:bg-pink-900/20',
        text: 'text-pink-700 dark:text-pink-300',
        border: 'border-pink-200 dark:border-pink-800',
        badge: 'bg-pink-500'
    },
    'Chung': {
        bg: 'bg-gray-50 dark:bg-gray-800/50',
        text: 'text-gray-700 dark:text-gray-300',
        border: 'border-gray-200 dark:border-gray-700',
        badge: 'bg-gray-500'
    }
};

// Action labels in Vietnamese
const ACTION_LABELS: Record<NotificationAction, string> = {
    'contract_created': 'Tạo hợp đồng',
    'schedule_updated': 'Cập nhật lịch',
    'concept_updated': 'Cập nhật concept',
    'costume_assigned': 'Phân công trang phục',
    'costume_updated': 'Cập nhật trang phục',
    'payment_added': 'Thanh toán',
    'product_handover': 'Bàn giao ảnh',
    'costume_handover': 'Bàn giao trang phục',
    'work_completed': 'Hoàn thành công việc',
    'progress_updated': 'Cập nhật tiến trình',
    'time_updated': 'Cập nhật thời gian',
    'makeup_completed': 'Hoàn thành makeup',
    'schedule_assigned': 'Phân công lịch',
    'schedule_changed': 'Thay đổi lịch',
    'schedule_cancelled': 'Hủy lịch',
    'schedule_time_changed': 'Thay đổi ngày chụp',
    'personnel_changed': 'Đổi nhân sự',
    'order_received': 'Nhận đơn hàng',
    'system': 'Hệ thống',
    'other': 'Khác'
};

// Filter categories for notifications
// 'contract_search' is a special mode that allows searching by contract ID
type NotificationFilter = 'all' | 'schedule' | 'personnel' | 'inventory' | 'product' | 'contract_search';

const FILTER_LABELS: Record<NotificationFilter, string> = {
    'all': 'Tất cả',
    'schedule': 'Lịch làm việc',
    'personnel': 'Nhân sự',
    'inventory': 'Kho hàng',
    'product': 'Sản phẩm',
    'contract_search': 'Theo HĐ'
};

// Map actions to filter categories
// Schedule: All time-related events (shoot date, wedding date, pickup/return dates)
// Personnel: Staff assignment, leave requests, schedule changes
// Inventory: Orders, stock updates
// Product: Progress, handover status
const ACTION_TO_FILTER: Record<NotificationAction, NotificationFilter> = {
    // Schedule - Everything time-related
    'schedule_updated': 'schedule',
    'schedule_assigned': 'schedule',
    'schedule_changed': 'schedule',
    'schedule_cancelled': 'schedule',
    'schedule_time_changed': 'schedule', // Date/time changes
    'time_updated': 'schedule',
    'work_completed': 'schedule',
    'makeup_completed': 'schedule',
    'costume_handover': 'schedule', // Pickup/return costume dates
    'product_handover': 'schedule', // Pickup/return product dates


    // Personnel - Staff related
    'personnel_changed': 'personnel',

    // Inventory - Orders and stock
    'order_received': 'inventory',
    'costume_updated': 'inventory',

    // Product - Progress and status
    'progress_updated': 'product',
    'concept_updated': 'product',
    'costume_assigned': 'product',

    // Contract - General contract events
    'contract_created': 'all',
    'payment_added': 'all',

    // System
    'system': 'all',
    'other': 'all'
};

const DEPARTMENT_ORDER: NotificationDepartment[] = ['Sale', 'Lễ Tân', 'Photo', 'Makeup', 'Chung'];

const NotificationCenter: React.FC<NotificationCenterProps> = ({ isOpen, onClose, onNavigate }) => {
    const { notifications, markAsRead, markAllAsRead, clearAll } = useNotification();
    const { user } = useAuth();
    const [expandedDepts, setExpandedDepts] = useState<Set<NotificationDepartment>>(new Set(DEPARTMENT_ORDER));
    const [activeFilter, setActiveFilter] = useState<NotificationFilter>('all');
    const [contractSearch, setContractSearch] = useState<string>(''); // For contract search mode

    // Filter notifications for current user and by filter category
    const userNotifications = useMemo(() => {
        if (!user) return [];

        const currentUserId = String(user.id);
        const isDirector = user.title === 'Giám Đốc' || user.title === 'Phó giám đốc';

        return notifications.filter(n => {
            // First, check user permission
            const hasPermission = !n.targetUserId ||
                n.targetUserId === currentUserId ||
                (isDirector && n.department === 'Chung');

            if (!hasPermission) return false;

            // Contract search mode - filter by contract ID in link or message
            if (activeFilter === 'contract_search') {
                if (!contractSearch.trim()) return true; // Show all if no search term
                const searchLower = contractSearch.toLowerCase().trim();
                return (
                    (n.link && n.link.toLowerCase().includes(searchLower)) ||
                    (n.message && n.message.toLowerCase().includes(searchLower)) ||
                    (n.title && n.title.toLowerCase().includes(searchLower))
                );
            }

            // Apply filter category - strict matching, no fallback to 'all'
            if (activeFilter === 'all') return true;

            const action = n.action || 'other';
            const filterCategory = ACTION_TO_FILTER[action] || 'all';
            // Only show if exact match - don't show 'all' category in specific filters
            return filterCategory === activeFilter;
        });
    }, [notifications, user, activeFilter, contractSearch]);

    // Helper to detect department from legacy notifications (without department field)
    const getDepartmentFromNotification = (n: Notification): NotificationDepartment => {
        // If department is set, use it
        if (n.department) return n.department;

        // Priority check: Photo-related keywords (should override category)
        if (n.title?.includes('Đã cập nhật') || n.title?.includes('tiến độ') ||
            n.message?.includes('ảnh') || n.message?.includes('folder') ||
            n.message?.includes('chuyển sang') || n.message?.includes('raw')) {
            return 'Photo';
        }

        // Detect from category (legacy notifications)
        switch (n.category) {
            case 'Lịch chụp':
                // Check if it's likely Photo or Makeup based on title/message
                if (n.title?.toLowerCase().includes('makeup') || n.message?.toLowerCase().includes('makeup')) {
                    return 'Makeup';
                }
                return 'Photo';
            case 'Hợp đồng':
                return 'Sale';
            case 'Kho trang phục':
                return 'Lễ Tân';
            case 'Tài chính':
                return 'Lễ Tân';
            case 'Hệ thống':
            default:
                return 'Chung';
        }
    };

    // Group notifications by department (using filtered list)
    const groupedNotifications = useMemo(() => {
        const groups: Record<NotificationDepartment, Notification[]> = {
            'Sale': [],
            'Lễ Tân': [],
            'Photo': [],
            'Makeup': [],
            'Chung': []
        };

        userNotifications.forEach(n => {
            const dept = getDepartmentFromNotification(n);
            if (!groups[dept]) groups[dept] = [];
            groups[dept].push(n);
        });

        return groups;
    }, [userNotifications]);

    // Count unread per department (using filtered list)
    const unreadCounts = useMemo(() => {
        const counts: Record<NotificationDepartment, number> = {
            'Sale': 0,
            'Lễ Tân': 0,
            'Photo': 0,
            'Makeup': 0,
            'Chung': 0
        };

        userNotifications.forEach(n => {
            if (!n.read) {
                const dept = getDepartmentFromNotification(n);
                if (counts[dept] === undefined) counts[dept] = 0;
                counts[dept]++;
            }
        });

        return counts;
    }, [userNotifications]);

    if (!isOpen) return null;

    const handleRead = (n: Notification) => {
        if (!n.read) markAsRead(n.id);

        if (n.link) {
            // Parse link: supports both 'page#params' and 'page?params' formats
            let pageId = n.link;
            let params = '';

            // Check for hash format first (priority)
            if (n.link.includes('#')) {
                const [page, hash] = n.link.split('#');
                pageId = page;
                params = hash;
            }
            // Fallback to query param format
            else if (n.link.includes('?')) {
                const [page, query] = n.link.split('?');
                pageId = page;
                params = query;
            }

            // Set hash and navigate
            if (params) {
                window.location.hash = params;
            }
            onNavigate(pageId as Page);
            onClose();
        }
    };

    const toggleDept = (dept: NotificationDepartment) => {
        setExpandedDepts(prev => {
            const newSet = new Set(prev);
            if (newSet.has(dept)) {
                newSet.delete(dept);
            } else {
                newSet.add(dept);
            }
            return newSet;
        });
    };

    const getTypeColor = (type: string) => {
        switch (type) {
            case 'success': return 'text-green-500 bg-green-50 dark:bg-green-900/20';
            case 'warning': return 'text-orange-500 bg-orange-50 dark:bg-orange-900/20';
            case 'error': return 'text-red-500 bg-red-50 dark:bg-red-900/20';
            default: return 'text-blue-500 bg-blue-50 dark:bg-blue-900/20';
        }
    };

    const totalUnread = (Object.values(unreadCounts) as number[]).reduce((a, b) => a + b, 0);

    return (
        <>
            {/* Backdrop */}
            <div className="fixed inset-0 z-40" onClick={onClose} />

            <div className="absolute left-full top-0 ml-2 w-80 md:w-[420px] bg-white dark:bg-gray-800 rounded-xl shadow-2xl border border-gray-200 dark:border-gray-700 z-50 overflow-hidden flex flex-col max-h-[85vh]">
                {/* Header */}
                <div className="p-4 border-b border-gray-100 dark:border-gray-700 bg-gradient-to-r from-gray-50 to-white dark:from-gray-900 dark:to-gray-800">
                    <div className="flex justify-between items-center">
                        <div className="flex items-center gap-2">
                            <h3 className="font-bold text-gray-800 dark:text-gray-100 text-lg">Thông báo</h3>
                            {totalUnread > 0 && (
                                <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-red-500 text-white">
                                    {totalUnread}
                                </span>
                            )}
                        </div>
                        <div className="flex gap-2">
                            <button onClick={markAllAsRead} className="text-xs text-blue-600 hover:text-blue-700 font-medium px-2 py-1 rounded hover:bg-blue-50 dark:hover:bg-blue-900/30 transition-colors">
                                Đọc tất cả
                            </button>
                            <button onClick={clearAll} className="text-xs text-gray-500 hover:text-gray-700 px-2 py-1 rounded hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors">
                                Xóa
                            </button>
                        </div>
                    </div>
                </div>

                {/* Filter Tabs */}
                <div className="px-4 py-2 border-b border-gray-100 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50">
                    <div className="flex gap-1 flex-wrap">
                        {(Object.keys(FILTER_LABELS) as NotificationFilter[]).map(filter => (
                            <button
                                key={filter}
                                onClick={() => {
                                    setActiveFilter(filter);
                                    if (filter !== 'contract_search') setContractSearch('');
                                }}
                                className={`px-2 py-1 text-[10px] font-medium rounded-full transition-all ${activeFilter === filter
                                    ? 'bg-blue-500 text-white'
                                    : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
                                    }`}
                            >
                                {FILTER_LABELS[filter]}
                            </button>
                        ))}
                    </div>

                    {/* Contract Search Input */}
                    {activeFilter === 'contract_search' && (
                        <div className="mt-2">
                            <input
                                type="text"
                                value={contractSearch}
                                onChange={(e) => setContractSearch(e.target.value)}
                                placeholder="Nhập mã HĐ (vd: TD.300126.99)"
                                className="w-full px-3 py-1.5 text-xs border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                                autoFocus
                            />
                        </div>
                    )}
                </div>


                {/* Notifications by Department */}
                <div className="overflow-y-auto flex-1 custom-scrollbar">
                    {userNotifications.length === 0 ? (
                        <div className="text-center py-12 text-gray-400 text-sm">
                            <div className="text-4xl mb-2">🔔</div>
                            Hong có thông báo nào mới nè!
                        </div>
                    ) : (
                        <div className="divide-y divide-gray-100 dark:divide-gray-700">
                            {DEPARTMENT_ORDER.map(dept => {
                                const deptNotifs = groupedNotifications[dept];
                                if (deptNotifs.length === 0) return null;

                                const colors = DEPARTMENT_COLORS[dept];
                                const isExpanded = expandedDepts.has(dept);
                                const unreadCount = unreadCounts[dept];

                                return (
                                    <div key={dept}>
                                        {/* Department Header */}
                                        <button
                                            onClick={() => toggleDept(dept)}
                                            className={`w-full px-4 py-3 flex items-center justify-between ${colors.bg} hover:opacity-90 transition-all`}
                                        >
                                            <div className="flex items-center gap-2">
                                                {isExpanded ? (
                                                    <ChevronDownIcon className={`h-4 w-4 ${colors.text}`} />
                                                ) : (
                                                    <ChevronRightIcon className={`h-4 w-4 ${colors.text}`} />
                                                )}
                                                <span className={`font-bold text-sm ${colors.text}`}>{dept}</span>
                                                <span className="text-xs text-gray-500">({deptNotifs.length})</span>
                                            </div>
                                            {unreadCount > 0 && (
                                                <span className={`px-2 py-0.5 text-[10px] font-bold rounded-full text-white ${colors.badge}`}>
                                                    {unreadCount}
                                                </span>
                                            )}
                                        </button>

                                        {/* Department Notifications */}
                                        {isExpanded && (
                                            <div className="bg-white dark:bg-gray-800">
                                                {deptNotifs.map(n => (
                                                    <div
                                                        key={n.id}
                                                        onClick={() => handleRead(n)}
                                                        className={`px-4 py-3 border-l-4 cursor-pointer transition-all hover:bg-gray-50 dark:hover:bg-gray-700/50 ${n.read
                                                            ? `${colors.border} opacity-60`
                                                            : `border-l-4 ${colors.border.replace('border-', 'border-l-')} bg-white dark:bg-gray-800 shadow-sm`
                                                            }`}
                                                        style={{ borderLeftColor: n.read ? undefined : colors.badge.replace('bg-', '') }}
                                                    >
                                                        <div className="flex justify-between items-start mb-1">
                                                            <div className="flex items-center gap-2">
                                                                {n.action && (
                                                                    <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded uppercase ${getTypeColor(n.type)}`}>
                                                                        {ACTION_LABELS[n.action] || n.action}
                                                                    </span>
                                                                )}
                                                            </div>
                                                            <span className="text-[10px] text-gray-400">
                                                                {new Date(n.timestamp).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
                                                            </span>
                                                        </div>
                                                        <h4 className={`text-sm font-semibold mb-1 ${n.read ? 'text-gray-600 dark:text-gray-400' : 'text-gray-900 dark:text-white'}`}>
                                                            {n.title}
                                                        </h4>
                                                        <p className={`text-xs text-gray-500 dark:text-gray-400 whitespace-pre-wrap ${n.read ? 'line-clamp-2' : ''}`}>
                                                            {n.message}
                                                        </p>
                                                        {n.link && (
                                                            <div className="mt-1.5 flex items-center gap-1 text-[10px] text-blue-500 hover:text-blue-600">
                                                                <span>📍</span>
                                                                <span className="underline">Xem chi tiết →</span>
                                                            </div>
                                                        )}
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>
        </>
    );
};

export default NotificationCenter;
