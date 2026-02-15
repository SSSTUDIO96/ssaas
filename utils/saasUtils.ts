
/**
 * Utility functions for SaaS Domain Management
 */

// Define the root domain. In development, it's usually 'localhost'.
// In production, this would be 'sspro.vn' or similar.
const ROOT_DOMAINS = ['localhost', 'sspro.vn', '127.0.0.1'];

export const saasUtils = {
    /**
     * Checks if the current location is the Root Domain (Landing/Admin Panel).
     * Returns true if no subdomain is present (or is 'www').
     */
    isRootDomain: (): boolean => {
        if (typeof window === 'undefined') return true;

        const hostname = window.location.hostname;

        // Check if exact match with root domains
        if (ROOT_DOMAINS.includes(hostname)) return true;

        // Check 'www' case
        if (hostname.startsWith('www.') && ROOT_DOMAINS.includes(hostname.substring(4))) return true;

        return false;
    },

    /**
     * Gets the current subdomain.
     * Returns null if it's the root domain.
     */
    getSubdomain: (): string | null => {
        if (typeof window === 'undefined') return null;

        const hostname = window.location.hostname;

        if (saasUtils.isRootDomain()) return null;

        // Split by dot. 
        // localhost -> ['localhost'] (Handled by isRootDomain)
        // studio1.localhost -> ['studio1', 'localhost']
        // studio1.sspro.vn -> ['studio1', 'sspro', 'vn']

        const parts = hostname.split('.');

        // Simple logic: The first part is the subdomain
        return parts[0];
    },

    /**
     * Constructs the full URL for a tenant's dashboard.
     */
    getTenantUrl: (subdomain: string): string => {
        const protocol = window.location.protocol; // http: or https:
        const host = window.location.host; // localhost:3000 or sspro.vn

        // If we are on localhost, we append the subdomain
        // Note: This assumes port is included in `host` if present
        const rootDomain = ROOT_DOMAINS.find(d => host.includes(d)) || 'localhost:3000';

        // Clean root domain if it was currently on a subdomain
        const cleanRoot = host.split('.').slice(- (host.split('.').length === 2 ? 2 : 1)).join('.') || rootDomain; // Very hacking for localhost

        // Robust way for localhost vs prod
        if (host.includes('localhost')) {
            return `${protocol}//${subdomain}.localhost:${window.location.port}`;
        }

        return `${protocol}//${subdomain}.sspro.vn`;
    }
};
