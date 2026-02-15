
// Tenant-aware localStorage wrapper
// This file provides helper functions to get/set localStorage with tenant-specific keys

const TENANT_KEY = 'current_tenant_subdomain';
const DEFAULT_TENANT = 'demo';

/**
 * Get current tenant subdomain
 */
export const getCurrentTenant = (): string => {
    if (typeof window === 'undefined') return DEFAULT_TENANT;
    return localStorage.getItem(TENANT_KEY) || DEFAULT_TENANT;
};

/**
 * Set current tenant subdomain (call on login)
 */
export const setCurrentTenant = (subdomain: string): void => {
    if (typeof window !== 'undefined') {
        localStorage.setItem(TENANT_KEY, subdomain);
    }
};

/**
 * Clear current tenant (call on logout)
 */
export const clearCurrentTenant = (): void => {
    if (typeof window !== 'undefined') {
        localStorage.removeItem(TENANT_KEY);
    }
};

/**
 * Generate tenant-specific localStorage key
 * @param baseKey - The original key name (e.g., 'inventory_items')
 * @returns Prefixed key (e.g., 'demo_inventory_items')
 */
export const getTenantKey = (baseKey: string): string => {
    const tenant = getCurrentTenant();
    return `${tenant}_${baseKey}`;
};

/**
 * Get item from tenant-specific localStorage
 */
export const getTenantItem = (baseKey: string): string | null => {
    if (typeof window === 'undefined') return null;
    return localStorage.getItem(getTenantKey(baseKey));
};

/**
 * Set item to tenant-specific localStorage
 */
export const setTenantItem = (baseKey: string, value: string): void => {
    if (typeof window !== 'undefined') {
        localStorage.setItem(getTenantKey(baseKey), value);
    }
};

/**
 * Remove item from tenant-specific localStorage
 */
export const removeTenantItem = (baseKey: string): void => {
    if (typeof window !== 'undefined') {
        localStorage.removeItem(getTenantKey(baseKey));
    }
};

// List of all tenant-specific storage keys (for reference/migration)
// Maps new base key to old key name (for migration)
export const OLD_KEY_MAPPINGS: Record<string, string> = {
    // Settings
    'studioInfo': 'studioInfo',
    'googleDriveInfo': 'googleDriveInfo',
    'surchargeRates': 'surchargeRates',
    'customerViewConfig': 'customerViewConfig',
    'automationRules': 'automationRules',
    'contractConfig': 'contractConfig',
    'salaryRules': 'salaryRules',
    'serviceCategories': 'serviceCategories',
    'singleServices': 'ss-pro-app-singleServices',
    'comboPackages': 'ss-pro-app-comboPackages',
    'printProducts': 'ss-pro-app-printProducts',
    // Personnel
    'personnel_staff_list': 'personnel_staff_list',
    // Inventory
    'inventory_items': 'inventory_items',
    'suppliers': 'suppliers',
    'purchase_orders': 'purchase_orders',
    'processing_items': 'processing_items',
    // Contracts
    'contracts': 'contracts_reset_v1',
    'customers': 'customers_reset_v1',
    'leads': 'leads_reset_v1',
    'galleryAlbums': 'galleryAlbums',
    // Financial
    'expenses': 'expenses',
    'fixedPayments': 'fixedPayments',
    'withdrawals': 'withdrawals',
    'printPayments': 'printPayments',
    'printShopBank': 'printShopBank',
    'monthlyAdjustments': 'monthlyAdjustments',
    'balanceAdjustments': 'balanceAdjustments',
    // Notifications
    'app_notifications': 'app_notifications',
    // Auth
    'auth_user': 'ss_user',
};

export const TENANT_STORAGE_KEYS = Object.keys(OLD_KEY_MAPPINGS);

/**
 * Migrate old localStorage data (non-prefixed) to tenant-prefixed keys.
 * This should be called once when a tenant logs in.
 * It copies old data to the new tenant-specific keys if the new keys don't exist.
 * @param subdomain - The tenant subdomain to migrate data to
 */
export const migrateOldDataToTenant = (subdomain: string): void => {
    if (typeof window === 'undefined') return;

    const migrationKey = `${subdomain}_data_migrated`;

    // Check if already migrated for this tenant
    if (localStorage.getItem(migrationKey)) {
        console.log(`[TenantStorage] Data already migrated for tenant: ${subdomain}`);
        return;
    }

    console.log(`[TenantStorage] Migrating old data to tenant: ${subdomain}`);
    let migratedCount = 0;

    for (const [newBaseKey, oldKey] of Object.entries(OLD_KEY_MAPPINGS)) {
        const newFullKey = `${subdomain}_${newBaseKey}`;

        // Only migrate if new key doesn't exist and old key has data
        if (!localStorage.getItem(newFullKey)) {
            const oldData = localStorage.getItem(oldKey);
            if (oldData) {
                localStorage.setItem(newFullKey, oldData);
                migratedCount++;
                console.log(`  [Migrated] ${oldKey} → ${newFullKey}`);
            }
        }
    }

    // Mark as migrated
    localStorage.setItem(migrationKey, new Date().toISOString());
    console.log(`[TenantStorage] Migration complete: ${migratedCount} keys migrated`);
};
