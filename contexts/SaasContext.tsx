
import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

// --- TYPES for SaaS Management ---
export interface Tenant {
    id: string;              // Unique ID (e.g., 'tenant-123')
    subdomain: string;       // The subdomain (e.g., 'studio1')
    name: string;            // Display Name (e.g., 'Ảnh Viện Áo Cưới Studio 1')
    buyerName: string;       // Contact Person
    phone: string;

    // License Info
    packageTier: 'Basic' | 'Pro' | 'VIP'; // Service Package
    features: string[];      // List of enabled feature keys (e.g., 'inventory', 'financial', 'zalo')

    // Status & Dates
    createdAt: string;       // Transaction Date
    expiryDate: string;      // License Expiry
    status: 'Active' | 'Locked' | 'Expired';
    paymentStatus: 'Paid' | 'Unpaid' | 'Debt';

    // Security
    adminUsername: string;
    adminPassword: string;   // In a real app, this would be hashed! Stored plain here for "Reset/View" feature demo.

    // NEW FIELDS for Registration
    email: string;           // Required Gmail
    address?: string;
    services: string[];      // e.g. ['Wedding', 'Baby', 'Family']

    customDomain?: string;   // NEW: Custom domain

    // REVENUE & WAITLIST
    isWaiting?: boolean;     // If true, tenant is in waiting list
    queuePosition?: number;  // 1, 2, 3...
    revenueData?: {
        initialFee: number;
        monthlyFee: number;
        paidHistory: { date: string, amount: number, note: string }[];
    };
}

export interface SaaSPackage {
    id: string; // 'basic', 'full', 'ai'
    name: string; // 'Cơ bản', 'Đầy đủ', 'Tích hợp AI'
    initialPrice: number; // Price for first purchase
    monthlyPrice: number; // Monthly subscription
    description: string;
    features: string[];
}

export interface PasswordRequest {
    id: string;
    tenantId: string;
    studioName: string;
    email: string; // NEW: Required for recovery
    phone: string;
    subdomain: string;
    requestDate: string;
    status: 'Pending' | 'Resolved';
}

interface SaasContextType {
    tenants: Tenant[];
    addTenant: (tenant: Omit<Tenant, 'id' | 'createdAt'>) => void;
    updateTenant: (tenant: Tenant) => void;
    deleteTenant: (id: string) => void;
    getTenantBySubdomain: (subdomain: string) => Tenant | undefined;

    // Auth for Super Admin (Root Domain)
    isAuthenticated: boolean;
    login: (password: string) => boolean;
    logout: () => void;
    changeSuperAdminPassword: (newPass: string) => void;
    resetSuperAdminPassword: () => void;

    // NEW Configs
    // NEW Configs
    packages: SaaSPackage[];
    updatePackages: (packages: SaaSPackage[]) => void;
    maxSlots: number;
    updateMaxSlots: (slots: number) => void;

    // NEW Password Recovery
    passwordRequests: PasswordRequest[];
    addPasswordRequest: (req: Omit<PasswordRequest, 'id' | 'requestDate' | 'status'>) => void;
    resolvePasswordRequest: (id: string) => void;
}

const SaasContext = createContext<SaasContextType | undefined>(undefined);

const MASTER_DB_KEY = 'saas_master_db_tenants_v2'; // NEW version
const PACKAGES_KEY = 'saas_master_db_packages_v5'; // Bump to v5
const PASSWORD_REQ_KEY = 'saas_master_db_pass_requests_v1';
const ADMIN_SESSION_KEY = 'saas_admin_session';
const ADMIN_CONFIG_KEY = 'saas_admin_config_v1';

const INITIAL_PACKAGES: SaaSPackage[] = [
    {
        id: 'free',
        name: 'Gói Miễn phí (Dùng thử)',
        initialPrice: 0,
        monthlyPrice: 0,
        description: 'Full Tính năng - Dùng thử 3 tháng',
        features: ['contracts', 'personnel', 'inventory', 'financial', 'settings', 'gallery', 'ai-simulator', 'zalo', 'website', 'report', 'production', 'lookup', 'tax', 'invoice']
    },
    {
        id: 'basic',
        name: 'Gói Cơ bản',
        initialPrice: 3000000,
        monthlyPrice: 199000,
        description: 'Đóng: Kho, Web, Zalo, Chụp mẫu...',
        features: ['contracts', 'personnel', 'financial', 'settings', 'report', 'tax']
    },
    {
        id: 'pro',
        name: 'Gói Nâng cao',
        initialPrice: 5000000,
        monthlyPrice: 299000,
        description: 'Có Kho & Tiến trình. Đóng: Zalo, Web, Chụp mẫu...',
        features: ['contracts', 'personnel', 'financial', 'settings', 'report', 'inventory', 'production', 'tax', 'invoice']
    },
    {
        id: 'vip',
        name: 'Gói VIP (AI)',
        initialPrice: 9000000,
        monthlyPrice: 499000,
        description: 'Full Tính năng',
        features: ['contracts', 'personnel', 'inventory', 'financial', 'settings', 'gallery', 'ai-simulator', 'zalo', 'website', 'report', 'production', 'lookup', 'tax', 'invoice', 'driver_sync', 'client_select', 'support_chat']
    }
];

// Add ssstudio tenant for cross-domain compatibility
export const INITIAL_TENANTS: Tenant[] = [
    {
        id: 't-000',
        subdomain: 'ssstudio',
        name: 'SS Studio',
        buyerName: 'SS Studio Admin',
        phone: '0912345678',
        email: 'ssstudio@gmail.com',
        services: ['Wedding', 'Baby', 'Family'],
        packageTier: 'VIP',
        features: ['inventory', 'financial', 'personnel', 'contracts', 'zalo', 'settings', 'gallery', 'ai-simulator', 'website', 'report', 'production', 'lookup', 'tax', 'invoice'],
        createdAt: '2025-01-01T00:00:00.000Z',
        expiryDate: '2030-12-31T23:59:59.000Z',
        status: 'Active',
        paymentStatus: 'Paid',
        adminUsername: 'ssstudio',
        adminPassword: '123',
        revenueData: { initialFee: 9000000, monthlyFee: 499000, paidHistory: [] }
    },
    {
        id: 't-001',
        subdomain: 'demo',
        name: 'Demo Studio Premium',
        buyerName: 'Nguyễn Văn A',
        phone: '0912345678',
        email: 'demo@gmail.com',
        services: ['Wedding', 'Baby'],
        packageTier: 'VIP',
        features: ['inventory', 'financial', 'personnel', 'contracts', 'zalo', 'settings'],
        createdAt: '2025-01-01T00:00:00.000Z',
        expiryDate: '2030-12-31T23:59:59.000Z',
        status: 'Active',
        paymentStatus: 'Paid',
        adminUsername: 'admin',
        adminPassword: '123',
        revenueData: { initialFee: 9000000, monthlyFee: 499000, paidHistory: [] }
    },
    {
        id: 't-002',
        subdomain: 'studio1',
        name: 'Studio Mới Khởi Nghiệp',
        buyerName: 'Trần Thị B',
        phone: '0987654321',
        email: 'studio1@gmail.com',
        services: ['Family'],
        packageTier: 'Basic',
        features: ['contracts', 'personnel'],
        createdAt: '2026-01-15T00:00:00.000Z',
        expiryDate: '2026-02-15T23:59:59.000Z',
        status: 'Active',
        paymentStatus: 'Debt',
        adminUsername: 'admin',
        adminPassword: '123',
        revenueData: { initialFee: 3000000, monthlyFee: 199000, paidHistory: [] }
    }
];

export const SaasProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
    // 1. Tenants State
    const [tenants, setTenants] = useState<Tenant[]>(() => {
        if (typeof window !== 'undefined') {
            const saved = localStorage.getItem(MASTER_DB_KEY);
            return saved ? JSON.parse(saved) : INITIAL_TENANTS;
        }
        return INITIAL_TENANTS;
    });

    // 2. Packages State
    const [packages, setPackages] = useState<SaaSPackage[]>(() => {
        if (typeof window !== 'undefined') {
            const saved = localStorage.getItem(PACKAGES_KEY);
            return saved ? JSON.parse(saved) : INITIAL_PACKAGES;
        }
        return INITIAL_PACKAGES;
    });

    // 3. Password Requests State
    const [passwordRequests, setPasswordRequests] = useState<PasswordRequest[]>(() => {
        if (typeof window !== 'undefined') {
            const saved = localStorage.getItem(PASSWORD_REQ_KEY);
            return saved ? JSON.parse(saved) : [];
        }
        return [];
    });

    // 4. Auth State
    const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
        if (typeof window !== 'undefined') {
            return localStorage.getItem(ADMIN_SESSION_KEY) === 'true';
        }
        return false;
    });

    // 5. Admin Config State
    const [adminConfig, setAdminConfig] = useState<{ password: string, email: string }>(() => {
        if (typeof window !== 'undefined') {
            const saved = localStorage.getItem(ADMIN_CONFIG_KEY);
            // Default to abc13579 if not saved, OR if saved but valid logic required? 
            // For now, let's respect saved, but if you want to hard overwrite for user demo:
            return { password: 'abc13579', email: 'admin@sspro.vn' };
        }
        return { password: 'abc13579', email: 'admin@sspro.vn' };
    });

    // 6. Max Slots Config
    const [maxSlots, setMaxSlots] = useState<number>(10);

    // --- EFFECTS: Persistence ---
    useEffect(() => { localStorage.setItem(MASTER_DB_KEY, JSON.stringify(tenants)); }, [tenants]);
    useEffect(() => { localStorage.setItem(PACKAGES_KEY, JSON.stringify(packages)); }, [packages]);
    useEffect(() => { localStorage.setItem(PASSWORD_REQ_KEY, JSON.stringify(passwordRequests)); }, [passwordRequests]);
    useEffect(() => { localStorage.setItem(ADMIN_CONFIG_KEY, JSON.stringify(adminConfig)); }, [adminConfig]);

    const addTenant = (data: Omit<Tenant, 'id' | 'createdAt'>) => {
        // Calculate status based on Slots
        const currentActive = tenants.filter(t => !t.isWaiting && t.status !== 'Expired');
        const isFull = currentActive.length >= maxSlots;

        let queuePos = undefined;
        let isWait = undefined;

        if (isFull) {
            isWait = true;
            const currentQueue = tenants.filter(t => t.isWaiting).length;
            queuePos = currentQueue + 1;
        }

        // Expiry Logic
        const now = new Date();
        const pkgId = data.packageTier.toLowerCase();
        let expiryDate = new Date(now);

        if (pkgId === 'free') {
            expiryDate.setMonth(now.getMonth() + 3); // 3 Months Trial
        } else {
            expiryDate.setFullYear(now.getFullYear() + 1); // 1 Year Default for Paid
        }

        const newTenant: Tenant = {
            ...data,
            id: `t-${Date.now()}`,
            createdAt: now.toISOString(),
            expiryDate: expiryDate.toISOString(),
            status: 'Active',
            paymentStatus: pkgId === 'free' ? 'Paid' : 'Unpaid', // Free is Paid by default
            isWaiting: isWait,
            queuePosition: queuePos,
            // Initialize Revenue Data
            revenueData: {
                initialFee: packages.find(p => p.id === pkgId)?.initialPrice || 0,
                monthlyFee: packages.find(p => p.id === pkgId)?.monthlyPrice || 0,
                paidHistory: []
            }
        };

        // Initialize tenant settings in localStorage with registration data
        const tenantSettingsKey = `${data.subdomain}_studioInfo`;
        const initialSettings = {
            name: data.name,
            phone: data.phone,
            email: data.email,
            address: data.address || '',
            taxCode: '',
            googleMapLink: '',
            facebookLink: '',
            tiktokLink: '',
            zaloLink: '',
            instagramLink: '',
            bankAccount: { bankName: '', accountNumber: '', accountHolder: '' }
        };
        localStorage.setItem(tenantSettingsKey, JSON.stringify(initialSettings));

        setTenants(prev => [...prev, newTenant]);
    };

    const updateTenant = (tenant: Tenant) => {
        setTenants(prev => prev.map(t => t.id === tenant.id ? tenant : t));
    };

    const deleteTenant = (id: string) => {
        setTenants(prev => prev.filter(t => t.id !== id));
    };

    const getTenantBySubdomain = (sub: string) => tenants.find(t => t.subdomain === sub);

    const login = (password: string) => {
        if (password === adminConfig.password) {
            setIsAuthenticated(true);
            localStorage.setItem(ADMIN_SESSION_KEY, 'true');
            return true;
        }
        return false;
    };

    const logout = () => {
        setIsAuthenticated(false);
        localStorage.removeItem(ADMIN_SESSION_KEY);
    };

    const changeSuperAdminPassword = (newPass: string) => {
        setAdminConfig(prev => ({ ...prev, password: newPass }));
    };

    const resetSuperAdminPassword = () => {
        const newPass = Math.random().toString(36).slice(-8);
        alert(`(Giả lập) Mật khẩu mới đã gửi về ${adminConfig.email}: ${newPass}`);
        setAdminConfig(prev => ({ ...prev, password: newPass }));
    };

    const updatePackages = (newPackages: SaaSPackage[]) => {
        setPackages(newPackages);
    };

    const addPasswordRequest = (req: Omit<PasswordRequest, 'id' | 'requestDate' | 'status'>) => {
        const newReq: PasswordRequest = {
            ...req,
            id: `req-${Date.now()}`,
            requestDate: new Date().toISOString(),
            status: 'Pending'
        };
        setPasswordRequests(prev => [newReq, ...prev]);
    };

    const resolvePasswordRequest = (id: string) => {
        setPasswordRequests(prev => prev.map(r => r.id === id ? { ...r, status: 'Resolved' } : r));
    };

    return (
        <SaasContext.Provider value={{
            tenants, addTenant, updateTenant, deleteTenant, getTenantBySubdomain,
            isAuthenticated, login, logout, changeSuperAdminPassword, resetSuperAdminPassword,
            packages, updatePackages, maxSlots, updateMaxSlots: setMaxSlots,
            passwordRequests, addPasswordRequest, resolvePasswordRequest
        }}>
            {children}
        </SaasContext.Provider>
    );
};

export const useSaas = () => {
    const context = useContext(SaasContext);
    if (!context) throw new Error("useSaas must be used within SaasProvider");
    return context;
};
