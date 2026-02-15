
import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

// --- Tenant Context for Multi-tenant Data Isolation ---

interface TenantContextType {
    currentSubdomain: string;
    getTenantKey: (baseKey: string) => string;
    setTenant: (subdomain: string) => void;
    clearTenant: () => void;
}

const TenantContext = createContext<TenantContextType | undefined>(undefined);

const TENANT_KEY = 'current_tenant_subdomain';
const DEFAULT_TENANT = 'demo';

export const TenantProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
    const [currentSubdomain, setCurrentSubdomain] = useState<string>(() => {
        if (typeof window !== 'undefined') {
            return localStorage.getItem(TENANT_KEY) || DEFAULT_TENANT;
        }
        return DEFAULT_TENANT;
    });

    // Helper to generate tenant-specific localStorage keys
    const getTenantKey = (baseKey: string): string => {
        return currentSubdomain ? `${currentSubdomain}_${baseKey}` : baseKey;
    };

    // Set current tenant (called on login)
    const setTenant = (subdomain: string) => {
        setCurrentSubdomain(subdomain);
        if (typeof window !== 'undefined') {
            localStorage.setItem(TENANT_KEY, subdomain);
        }
    };

    // Clear tenant (called on logout)
    const clearTenant = () => {
        setCurrentSubdomain(DEFAULT_TENANT);
        if (typeof window !== 'undefined') {
            localStorage.removeItem(TENANT_KEY);
        }
    };

    return (
        <TenantContext.Provider value={{ currentSubdomain, getTenantKey, setTenant, clearTenant }}>
            {children}
        </TenantContext.Provider>
    );
};

export const useTenant = () => {
    const context = useContext(TenantContext);
    if (!context) {
        // Fallback for components not wrapped in TenantProvider
        return {
            currentSubdomain: 'demo',
            getTenantKey: (baseKey: string) => `demo_${baseKey}`,
            setTenant: () => { },
            clearTenant: () => { }
        };
    }
    return context;
};
