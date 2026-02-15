import React, { useState, useEffect, useMemo } from 'react';
import { Page, Team } from '../types';
import { MENU_ITEMS, MenuItem } from '../constants';
import { useAuth } from '../contexts/AuthContext';
import { useContracts, useInventory, useNotifications } from '../contexts/AppContext';
import { useSaas } from '../contexts/SaasContext';
import { saasUtils } from '../utils/saasUtils';
import NotificationCenter from './NotificationCenter';

interface SidebarProps {
    activePage: Page;
    setActivePage: (page: Page) => void;
    isOpen?: boolean;     // New Prop for Mobile
    onClose?: () => void; // New Prop for Mobile
    isCollapsed?: boolean;      // iPad: hide sidebar
    onToggleCollapse?: () => void; // iPad: toggle sidebar
}

// Permission Map: Define which roles/teams can see which root menu items
const MENU_PERMISSIONS: Record<string, { teams?: Team[], titles?: string[] }> = {
    'tong-quan': {}, // Everyone can see Overview (Dashboard content differs by role)
    'hop-dong': { teams: ['Sale', 'Lễ Tân', 'Photo', 'Makeup', 'Hậu kỳ'] },
    'khach-hang': { teams: ['Sale', 'Lễ Tân'] },
    'nhan-su': {}, // Everyone (Filtered inside)
    'tai-chinh-ke-toan': {}, // Everyone (Filtered inside for Expense Claim)
    'phong-trung-bay': {}, // Everyone
    'chup-concept-mau': { teams: ['Photo', 'Makeup'] },
    'bang-gia-dich-vu': { teams: ['Sale', 'Lễ Tân'] },
    'bao-cao-thong-ke': { titles: ['Giám Đốc', 'Phó giám đốc', 'Leader'] },
    'kho-trang-phuc': { teams: ['Lễ Tân', 'Sale'] },
    'lich-lam-viec': {}, // Everyone
    'phe-duyet': { titles: ['Giám Đốc', 'Phó giám đốc', 'Leader'] },
    'cai-dat': { titles: ['Giám Đốc'] },
    'cai-dat-api': { titles: ['Giám Đốc'] }, // Chỉ Giám Đốc (và ADM - được xử lý riêng nếu cần)
};

const ChevronDownIcon = (props: React.SVGProps<SVGSVGElement>) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
    </svg>
);

const LogoutIcon = (props: React.SVGProps<SVGSVGElement>) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0 0 13.5 3h-6a2.25 2.25 0 0 0-2.25 2.25v13.5A2.25 2.25 0 0 0 7.5 21h6a2.25 2.25 0 0 0 2.25-2.25V15M12 9l-3 3m0 0l3 3m-3-3h12.75" />
    </svg>
);

const BellIcon = (props: React.SVGProps<SVGSVGElement>) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75v-.7V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0" />
    </svg>
);

function findParentItems(items: readonly MenuItem[], activeId: string): string[] {
    for (const item of items) {
        if (item.id === activeId) {
            return [item.id];
        }
        if (item.children) {
            const path = findParentItems(item.children, activeId);
            if (path.length > 0) {
                return [item.id, ...path];
            }
        }
    }
    return [];
}

function findFirstLeaf(item: MenuItem): Page | undefined {
    if (!item.children || item.children.length === 0) {
        return item.id as Page;
    }
    let current = item.children[0];
    while (current.children && current.children.length > 0) {
        current = current.children[0];
    }
    return current.id as Page;
}

// New Icon for Mobile Close
const XMarkIcon = (props: React.SVGProps<SVGSVGElement>) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
    </svg>
);

const Sidebar: React.FC<SidebarProps> = ({ activePage, setActivePage, isOpen = true, onClose, isCollapsed = false, onToggleCollapse }) => {
    const [openMenus, setOpenMenus] = useState<Record<string, boolean>>({});
    const [isNotificationOpen, setIsNotificationOpen] = useState(false);

    const { user, logout, checkPermission } = useAuth();
    const { unreadCount } = useNotifications();

    // Get data for badges
    const { leaveRequests, lateEarlyRequests, otRequests, passwordRequests } = useContracts();
    const { purchaseOrders } = useInventory();

    // Calculate total pending approvals
    const pendingApprovalsCount = useMemo(() => {
        if (!checkPermission(undefined, ['Giám Đốc', 'Phó giám đốc', 'Leader'])) return 0;

        const leaves = leaveRequests.filter(r => r.status === 'Chờ duyệt').length;
        const lateEarly = lateEarlyRequests.filter(r => r.status === 'Chờ duyệt').length;
        const ots = otRequests ? otRequests.filter(r => r.status === 'Chờ duyệt').length : 0;
        const passwords = passwordRequests ? passwordRequests.filter(r => r.status === 'Chờ duyệt').length : 0;
        const orders = purchaseOrders.filter(o => o.status === 'Chờ phê duyệt').length;

        return leaves + lateEarly + ots + passwords + orders;
    }, [leaveRequests, lateEarlyRequests, otRequests, passwordRequests, purchaseOrders, checkPermission]);


    useEffect(() => {
        const activePath = findParentItems(MENU_ITEMS, activePage);
        const newOpenMenus: Record<string, boolean> = {};
        activePath.forEach(id => {
            newOpenMenus[id] = true;
        });
        setOpenMenus(newOpenMenus);
    }, [activePage]);

    const handleToggle = (item: MenuItem, siblings: MenuItem[]) => {
        setOpenMenus(prev => {
            const newOpenMenus = { ...prev };
            const isOpening = !prev[item.id];
            if (isOpening) {
                siblings.forEach(sibling => {
                    if (sibling.id !== item.id && sibling.children) {
                        newOpenMenus[sibling.id] = false;
                    }
                });
            }
            newOpenMenus[item.id] = isOpening;
            return newOpenMenus;
        });
    };

    // Filter menu items based on permissions
    const { tenants } = useSaas();
    const subdomain = saasUtils.getSubdomain();
    const currentTenant = tenants.find(t => t.subdomain === subdomain);
    const features = currentTenant?.features || []; // If no tenant (local dev?), assume empty or full? Ideally full for root, but this is sidebar.

    // Map Sidebar IDs to Feature Keys
    const FEATURE_MAP: Record<string, string> = {
        'kho-trang-phuc': 'inventory',
        'tai-chinh-ke-toan': 'financial',
        'nhan-su': 'personnel',
        'hop-dong': 'contracts',
        'phong-trung-bay': 'gallery',
        'chup-concept-mau': 'gallery', // Both share 'gallery' feature? Or maybe 'production'?
        'bao-cao-thong-ke': 'report',
        'cai-dat': 'settings',
        // 'phe-duyet': 'approval' // Not explicit in packages, maybe default?
    };

    const isManager = checkPermission(undefined, ['Giám Đốc', 'Phó giám đốc', 'Leader']);
    const isFreelancer = user?.title === 'Freelancer';

    const filteredMenuItems = MENU_ITEMS.filter(item => {
        // 0. SaaS Feature Check
        const featureKey = FEATURE_MAP[item.id];
        // If currentTenant exists (we are in a studio), and the item maps to a feature
        if (currentTenant && featureKey && !features.includes(featureKey)) {
            return false;
        }

        // 1. Explicitly hide sections for Freelancers
        if (isFreelancer) {
            if (['tai-chinh-ke-toan', 'chup-concept-mau', 'phe-duyet', 'phong-trung-bay'].includes(item.id)) {
                return false;
            }
        }

        const rule = MENU_PERMISSIONS[item.id];
        if (!rule) return true;
        return checkPermission(rule.teams, rule.titles);
    }).map(item => {
        if (item.id === 'nhan-su' && item.children && !isManager) {
            let allowedChildren = ['nhan-su-luong-ca-nhan', 'nhan-su-chinh-sach-quy-dinh'];
            if (isFreelancer) {
                allowedChildren = ['nhan-su-luong-ca-nhan', 'nhan-su-cau-truc-luong', 'nhan-su-chinh-sach-quy-dinh'];
            }
            return {
                ...item,
                children: item.children.filter(child => allowedChildren.includes(child.id))
            };
        }
        if (item.id === 'tai-chinh-ke-toan' && !isManager && item.children) {
            return {
                ...item,
                children: item.children.filter(child => child.id === 'tai-chinh-dong-tien')
            };
        }
        if (item.id === 'hop-dong' && item.children) {
            return {
                ...item,
                children: item.children.filter(child => {
                    if (child.id === 'hop-dong-tao-moi' && !isManager && user?.team !== 'Sale' && user?.team !== 'Lễ Tân') return false;
                    return true;
                })
            };
        }
        if (item.id === 'lich-lam-viec' && isFreelancer && item.children) {
            return {
                ...item,
                children: item.children.filter(child => child.id !== 'lich-lam-viec-xin-nghi-phep')
            };
        }
        if (item.id === 'cai-dat' && item.children) {
            const isAdminOrDirector = (user?.title === 'Giám Đốc') || (user?.account?.username === 'ADM');
            if (!isAdminOrDirector) {
                return {
                    ...item,
                    children: item.children.filter(child => child.id !== 'cai-dat-api')
                };
            }
        }
        return item;
    });

    const renderMenuItems = (items: MenuItem[], level = 0, siblings = items) => {
        return items.map(item => {
            const isMenuOpen = openMenus[item.id] || false;
            const isParentActive = findParentItems(MENU_ITEMS, activePage).includes(item.id);
            const hasChildren = item.children && item.children.length > 0;

            if (level === 0) {
                return (
                    <div key={item.id}>
                        <a href="#" onClick={(e) => {
                            e.preventDefault();
                            if (hasChildren) {
                                handleToggle(item, siblings);
                                const firstChildPage = findFirstLeaf(item);
                                if (firstChildPage) {
                                    setActivePage(firstChildPage);
                                }
                            } else {
                                setActivePage(item.id as Page);
                                onClose?.(); // Close on mobile when clicking leaf
                            }
                        }}
                            className={`flex items-center justify-between px-4 py-3 text-sm font-medium rounded-lg transition-colors duration-200 ${(isParentActive)
                                ? 'bg-[var(--color-accent-600)] text-white'
                                : 'text-app-secondary hover:bg-app-hover'
                                }`}
                        >
                            <div className="flex items-center w-full">
                                {item.icon}
                                <span className="ml-4 flex-grow">{item.label}</span>

                                {item.id === 'phe-duyet' && pendingApprovalsCount > 0 && (
                                    <span className="bg-red-50 text-white text-[10px] font-bold px-2 py-0.5 rounded-full shadow-sm ml-2">
                                        {pendingApprovalsCount}
                                    </span>
                                )}
                            </div>
                            {hasChildren && <ChevronDownIcon className={`h-4 w-4 transition-transform duration-200 flex-shrink-0 ${isMenuOpen ? 'rotate-180' : ''}`} />}
                        </a>
                        {hasChildren && isMenuOpen && (
                            <div className="mt-2 ml-4 pl-4 border-l border-app">
                                {renderMenuItems(item.children!, level + 1, item.children!)}
                            </div>
                        )}
                    </div>
                );
            }

            if (hasChildren) {
                return (
                    <div key={item.id} className="pt-2">
                        <a href="#" onClick={(e) => { e.preventDefault(); handleToggle(item, siblings); }}
                            className="flex items-center justify-between w-full py-2 pr-4 text-xs font-bold uppercase tracking-wider text-app-secondary hover:text-app-primary transition-colors duration-200"
                        >
                            <span>{item.label}</span>
                            <ChevronDownIcon className={`h-4 w-4 transition-transform duration-200 ${isMenuOpen ? 'rotate-180' : ''}`} />
                        </a>
                        {isMenuOpen && (
                            <div className="mt-1">
                                {renderMenuItems(item.children!, level + 1, item.children!)}
                            </div>
                        )}
                    </div>
                )
            }

            const childId = item.id as Page;
            const paddingLeft = level === 1 ? 2 : 3;
            return (
                <a
                    key={childId}
                    href="#"
                    onClick={(e) => {
                        e.preventDefault();
                        setActivePage(childId);
                        onClose?.(); // Close on mobile
                    }}
                    className={`block pr-4 py-3 text-sm border-b border-app last:border-b-0 transition-colors duration-150 ${activePage === childId
                        ? 'text-[var(--color-accent-600)] dark:text-[var(--color-accent-300)] font-semibold bg-[var(--color-accent-50)] dark:bg-black/20'
                        : 'text-app-secondary hover:bg-app-hover hover:text-app-primary'
                        }`}
                    style={{ paddingLeft: `${paddingLeft}rem` }}
                >
                    {item.label}
                </a>
            );
        });
    }

    return (
        <>
            {/* Mobile Overlay */}
            {isOpen && (
                <div
                    className="fixed inset-0 bg-black/50 z-40 md:hidden"
                    onClick={onClose}
                ></div>
            )}

            {/* Sidebar Container */}
            <aside
                className={`fixed inset-y-0 left-0 z-[50] w-64 bg-app-card shadow-2xl transform transition-transform duration-300 ease-in-out ${isOpen ? 'translate-x-0' : '-translate-x-full'} md:static md:shadow-md md:h-screen flex flex-col ${isCollapsed ? 'md:-translate-x-full md:hidden' : 'md:translate-x-0'}`}
            >
                <div className="h-20 flex items-center justify-between px-4 border-b border-app flex-shrink-0 relative">
                    <h1 className="text-2xl font-bold text-[var(--color-accent-600)] dark:text-[var(--color-accent-400)]">SS PRO</h1>

                    <div className="flex items-center gap-1">
                        {/* Collapse button - visible on md+ screens */}
                        {onToggleCollapse && (
                            <button
                                onClick={onToggleCollapse}
                                className="hidden md:flex p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
                                title="Thu gọn menu"
                            >
                                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M18.75 19.5l-7.5-7.5 7.5-7.5m-6 15L5.25 12l7.5-7.5" />
                                </svg>
                            </button>
                        )}

                        {/* Notification Bell */}
                        <div className="relative">
                            <button
                                onClick={() => setIsNotificationOpen(!isNotificationOpen)}
                                className="p-2 text-gray-500 hover:text-blue-600 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full transition-colors relative"
                            >
                                <BellIcon className="w-6 h-6" />
                                {unreadCount > 0 && (
                                    <span className="absolute top-1 right-1 h-3 w-3 bg-red-500 rounded-full border-2 border-white dark:border-gray-800"></span>
                                )}
                            </button>
                            <NotificationCenter
                                isOpen={isNotificationOpen}
                                onClose={() => setIsNotificationOpen(false)}
                                onNavigate={(page) => setActivePage(page)}
                            />
                        </div>

                        <button
                            onClick={onClose}
                            className="md:hidden p-1 rounded-full hover:bg-gray-100 text-gray-500"
                        >
                            <XMarkIcon className="w-6 h-6" />
                        </button>
                    </div>
                </div>

                {user && (
                    <div className="px-4 py-4 border-b border-app flex items-center space-x-3 flex-shrink-0">
                        <img src={user.avatarUrl} alt={user.name} className="w-10 h-10 rounded-full object-cover border border-app" />
                        <div className="flex-1 min-w-0">
                            <p className="text-sm font-bold text-app-primary truncate">{user.name}</p>
                            <p className="text-xs text-app-secondary truncate">{user.title} - {user.team}</p>
                        </div>
                    </div>
                )}

                <nav className="flex-1 px-4 py-4 space-y-2 overflow-y-auto custom-scrollbar">
                    {renderMenuItems(filteredMenuItems)}
                </nav>

                <div className="p-4 border-t border-app flex-shrink-0">
                    <button
                        onClick={logout}
                        className="flex items-center justify-center w-full gap-2 px-4 py-2 bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 text-app-primary rounded-lg transition-colors text-sm font-medium"
                    >
                        <LogoutIcon className="h-5 w-5" />
                        <span>Đăng xuất</span>
                    </button>
                    <p className="text-xs text-center text-app-secondary mt-2">© 2026 Studio Pro</p>
                </div>
            </aside>
        </>
    );
};

export default Sidebar;
