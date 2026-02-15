
import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { Staff } from '../types';
import { authApi } from '../services/api';

interface AuthContextType {
    user: Staff | null;
    login: (username: string, password: string) => Promise<boolean>;
    logout: () => void;
    refreshUser: (updatedData: Partial<Staff>) => void;
    isAuthenticated: boolean;
    isLoading: boolean;
    checkPermission: (allowedTeams?: string[], allowedTitles?: string[]) => boolean;
    loginAsSuperAdmin: () => Promise<boolean>;
    authVersion: number;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
    const [user, setUser] = useState<Staff | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [authVersion, setAuthVersion] = useState(0);

    // Auto-login from stored JWT token on mount
    useEffect(() => {
        const token = localStorage.getItem('auth_token');
        if (token) {
            authApi.getProfile()
                .then((profile: any) => {
                    setUser(profile);
                })
                .catch(() => {
                    // Token expired or invalid — clear it
                    localStorage.removeItem('auth_token');
                })
                .finally(() => setIsLoading(false));
        } else {
            setIsLoading(false);
        }
    }, []);

    const login = async (username: string, password: string): Promise<boolean> => {
        if (!username || !password) return false;

        try {
            const result = await authApi.login(username, password);

            if (result.token && result.user) {
                // Save JWT token (the ONLY thing stored in localStorage)
                localStorage.setItem('auth_token', result.token);

                // Save tenant info for API headers
                if (result.tenant) {
                    localStorage.setItem('current_tenant', result.tenant.subdomain);
                    localStorage.setItem('tenant_id', result.tenant.id);
                }

                setUser(result.user);
                setAuthVersion(v => v + 1);
                return true;
            }
            return false;
        } catch (error) {
            console.error('[AuthContext] Login failed:', error);
            return false;
        }
    };

    const logout = () => {
        setUser(null);
        localStorage.removeItem('auth_token');
        localStorage.removeItem('current_tenant');
        localStorage.removeItem('tenant_id');
    };

    const refreshUser = (updatedData: Partial<Staff>) => {
        if (user) {
            const newUser = { ...user, ...updatedData };
            setUser(newUser);
        }
    };

    const loginAsSuperAdmin = async (): Promise<boolean> => {
        // Use the master key login via API
        return login('ADM', 'abc13579');
    };

    const checkPermission = (allowedTeams?: string[], allowedTitles?: string[]) => {
        if (!user) return false;

        // Director or Administrator always has access
        if (user.title === 'Giám Đốc' || user.title === 'Phó giám đốc' || user.title === 'Administrator') return true;

        // Check Team
        if (allowedTeams && allowedTeams.length > 0) {
            if (!allowedTeams.includes(user.team)) return false;
        }

        // Check Title
        if (allowedTitles && allowedTitles.length > 0) {
            if (!allowedTitles.includes(user.title)) return false;
        }

        return true;
    };

    return (
        <AuthContext.Provider value={{ user, login, logout, refreshUser, isAuthenticated: !!user, isLoading, checkPermission, loginAsSuperAdmin, authVersion }}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
};
