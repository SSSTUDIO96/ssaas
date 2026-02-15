
import React, { createContext, useContext, useState, useEffect, useRef, ReactNode } from 'react';
import { StudioInfo, AccountInfo, GoogleDriveInfo, ZaloApiInfo, GeminiApiInfo, GoogleMapsApiInfo, NASStorageInfo, SurchargeRates, CustomerViewConfig, ThemeColors, AutomationRule, ContractConfig } from '../types';
import { initialStudioInfo, initialAccountInfo, initialGoogleDriveInfo, initialZaloApiInfo, initialGeminiApiInfo, initialGoogleMapsApiInfo, initialNASStorageInfo, initialSurchargeRates, initialCustomerViewConfig, initialAutomationRules, initialContractConfig } from '../data/settingsData';
import { initialSalaryRules } from '../data/salaryRules';
import { SalaryRules, SingleService, ComboPackage, TeamConfig } from '../types';
import { initialSingleServices } from '../data/pricing/singleServices';
import { sortPackages, initialComboPackages } from '../data/pricing/comboPackages';
import { initialPrintProducts } from '../data/pricing/printProducts';
import { PrintProduct } from '../types';
import { settingsApi, publicApi } from '../services/api';

interface SettingsContextType {
    studioInfo: StudioInfo;
    setStudioInfo: React.Dispatch<React.SetStateAction<StudioInfo>>;
    accountInfo: AccountInfo;
    setAccountInfo: React.Dispatch<React.SetStateAction<AccountInfo>>;
    googleDriveInfo: GoogleDriveInfo;
    setGoogleDriveInfo: React.Dispatch<React.SetStateAction<GoogleDriveInfo>>;
    zaloApiInfo: ZaloApiInfo;
    setZaloApiInfo: React.Dispatch<React.SetStateAction<ZaloApiInfo>>;
    geminiApiInfo: GeminiApiInfo;
    setGeminiApiInfo: React.Dispatch<React.SetStateAction<GeminiApiInfo>>;
    googleMapsApiInfo: GoogleMapsApiInfo;
    setGoogleMapsApiInfo: React.Dispatch<React.SetStateAction<GoogleMapsApiInfo>>;
    nasStorageInfo: NASStorageInfo;
    setNasStorageInfo: React.Dispatch<React.SetStateAction<NASStorageInfo>>;
    surchargeRates: SurchargeRates;
    setSurchargeRates: React.Dispatch<React.SetStateAction<SurchargeRates>>;
    theme: 'light' | 'dark' | 'system';
    setTheme: React.Dispatch<React.SetStateAction<'light' | 'dark' | 'system'>>;
    accentColor: string;
    setAccentColor: React.Dispatch<React.SetStateAction<string>>;
    themeColors: ThemeColors;
    setThemeColors: React.Dispatch<React.SetStateAction<ThemeColors>>;
    customerViewConfig: CustomerViewConfig;
    setCustomerViewConfig: React.Dispatch<React.SetStateAction<CustomerViewConfig>>;
    automationRules: AutomationRule[];
    setAutomationRules: React.Dispatch<React.SetStateAction<AutomationRule[]>>;
    contractConfig: ContractConfig;
    setContractConfig: React.Dispatch<React.SetStateAction<ContractConfig>>;
    salaryRules: SalaryRules;
    setSalaryRules: React.Dispatch<React.SetStateAction<SalaryRules>>;
    serviceCategories: string[];
    setServiceCategories: React.Dispatch<React.SetStateAction<string[]>>;
    hiddenServiceCategories: string[];
    setHiddenServiceCategories: React.Dispatch<React.SetStateAction<string[]>>;
    singleServices: SingleService[];
    setSingleServices: React.Dispatch<React.SetStateAction<SingleService[]>>;
    comboPackages: ComboPackage[];
    setComboPackages: React.Dispatch<React.SetStateAction<ComboPackage[]>>;
    printProducts: PrintProduct[];
    setPrintProducts: React.Dispatch<React.SetStateAction<PrintProduct[]>>;
    teams: TeamConfig[];
    setTeams: React.Dispatch<React.SetStateAction<TeamConfig[]>>;
    renameTeam: (oldName: string, newName: string) => void;
    deleteTeam: (teamName: string, reassignTo?: string) => void;
    reorderTeams: (newOrder: TeamConfig[]) => void;
    payrollSettings: { paymentDay: number; closingDay: number };
    setPayrollSettings: React.Dispatch<React.SetStateAction<{ paymentDay: number; closingDay: number }>>;
    isLoading: boolean;
}

const SettingsContext = createContext<SettingsContextType | undefined>(undefined);

const SALARY_TITLES = ['Nhân viên', 'Freelancer', 'Học viên', 'Giám Đốc'] as const;

const DEFAULT_TEAMS: TeamConfig[] = [
    {
        id: 'sale', name: 'Sale', salaryModes: ['fixed', 'commission'], isSystem: true, hasBaseSalary: true,
        titleConfigs: {
            'Nhân viên': { salaryModes: ['fixed', 'commission'], hasBaseSalary: true },
            'Freelancer': { salaryModes: ['commission'], hasBaseSalary: false },
            'Học viên': { salaryModes: ['allowance'], hasAllowance: true },
            'Giám Đốc': { salaryModes: ['fixed'], hasBaseSalary: true },
        }
    },
    {
        id: 'reception', name: 'Lễ Tân', salaryModes: ['fixed', 'commission'], isSystem: true, hasBaseSalary: true,
        titleConfigs: {
            'Nhân viên': { salaryModes: ['fixed', 'commission'], hasBaseSalary: true },
            'Freelancer': { salaryModes: ['commission'], hasBaseSalary: false },
            'Học viên': { salaryModes: ['allowance'], hasAllowance: true },
            'Giám Đốc': { salaryModes: ['fixed'], hasBaseSalary: true },
        }
    },
    {
        id: 'photo', name: 'Photo', salaryModes: ['product_ranked'], isSystem: true, hasBaseSalary: false, hasRankedProduct: true,
        titleConfigs: {
            'Nhân viên': { salaryModes: ['product_ranked', 'allowance'], hasRankedProduct: true, hasAllowance: true },
            'Freelancer': { salaryModes: ['product_flat'], hasBaseSalary: false },
            'Học viên': { salaryModes: ['allowance'], hasAllowance: true },
            'Giám Đốc': { salaryModes: ['fixed'], hasBaseSalary: true },
        }
    },
    {
        id: 'makeup', name: 'Makeup', salaryModes: ['product_flat'], isSystem: true, hasBaseSalary: false,
        titleConfigs: {
            'Nhân viên': { salaryModes: ['product_flat', 'allowance'], hasAllowance: true },
            'Freelancer': { salaryModes: ['product_flat'], hasBaseSalary: false },
            'Học viên': { salaryModes: ['allowance'], hasAllowance: true },
            'Giám Đốc': { salaryModes: ['fixed'], hasBaseSalary: true },
        }
    },
    {
        id: 'editor', name: 'Hậu kỳ', salaryModes: ['product_flat'], isSystem: true, hasBaseSalary: false,
        titleConfigs: {
            'Nhân viên': { salaryModes: ['product_flat', 'allowance'], hasAllowance: true },
            'Freelancer': { salaryModes: ['product_flat'], hasBaseSalary: false },
            'Học viên': { salaryModes: ['allowance'], hasAllowance: true },
            'Giám Đốc': { salaryModes: ['fixed'], hasBaseSalary: true },
        }
    },
    {
        id: 'admin', name: 'Administrator', salaryModes: ['fixed'], isSystem: true, hasBaseSalary: true,
        titleConfigs: {
            'Nhân viên': { salaryModes: ['fixed'], hasBaseSalary: true },
            'Freelancer': { salaryModes: ['fixed'], hasBaseSalary: true },
            'Học viên': { salaryModes: ['allowance'], hasAllowance: true },
            'Giám Đốc': { salaryModes: ['fixed'], hasBaseSalary: true },
        }
    },
];

const DEFAULT_SERVICE_CATEGORIES = ['Cưới Studio', 'Baby', 'Gia đình', 'Sinh Nhật', 'Bầu', 'Concept', 'Couple', 'Kỷ yếu', 'Khác'];

export const SettingsProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
    const [isLoading, setIsLoading] = useState(true);
    const isInitialLoad = useRef(true);
    const hasPendingChanges = useRef(false);
    const latestSettingsRef = useRef<any>(null);

    // All settings start with defaults — will be overwritten by API data
    const [studioInfo, setStudioInfo] = useState<StudioInfo>(initialStudioInfo);
    const [accountInfo, setAccountInfo] = useState<AccountInfo>(initialAccountInfo);
    const [googleDriveInfo, setGoogleDriveInfo] = useState<GoogleDriveInfo>(initialGoogleDriveInfo);
    const [zaloApiInfo, setZaloApiInfo] = useState<ZaloApiInfo>(initialZaloApiInfo);
    const [geminiApiInfo, setGeminiApiInfo] = useState<GeminiApiInfo>(initialGeminiApiInfo);
    const [googleMapsApiInfo, setGoogleMapsApiInfo] = useState<GoogleMapsApiInfo>(initialGoogleMapsApiInfo);
    const [nasStorageInfo, setNasStorageInfo] = useState<NASStorageInfo>(initialNASStorageInfo);
    const [surchargeRates, setSurchargeRates] = useState<SurchargeRates>(initialSurchargeRates);
    const [customerViewConfig, setCustomerViewConfig] = useState<CustomerViewConfig>(initialCustomerViewConfig);
    const [automationRules, setAutomationRules] = useState<AutomationRule[]>(initialAutomationRules);
    const [contractConfig, setContractConfig] = useState<ContractConfig>(initialContractConfig);
    const [salaryRules, setSalaryRules] = useState<SalaryRules>(initialSalaryRules);
    const [singleServices, setSingleServices] = useState<SingleService[]>(initialSingleServices);
    const [comboPackages, setComboPackages] = useState<ComboPackage[]>(sortPackages(initialComboPackages));
    const [printProducts, setPrintProducts] = useState<PrintProduct[]>(initialPrintProducts);
    const [teams, setTeams] = useState<TeamConfig[]>(DEFAULT_TEAMS);
    const [serviceCategories, setServiceCategories] = useState<string[]>(DEFAULT_SERVICE_CATEGORIES);
    const [hiddenServiceCategories, setHiddenServiceCategories] = useState<string[]>([]);
    const [payrollSettings, setPayrollSettings] = useState<{ paymentDay: number; closingDay: number }>({ paymentDay: 10, closingDay: 0 });

    // Theme stays in localStorage (per-device preference)
    const [theme, setTheme] = useState<'light' | 'dark' | 'system'>(() => {
        if (typeof window !== 'undefined') {
            return (localStorage.getItem('theme') as 'light' | 'dark' | 'system') || 'system';
        }
        return 'system';
    });
    const [accentColor, setAccentColor] = useState(() => {
        if (typeof window !== 'undefined') {
            return localStorage.getItem('accentColor') || '#2563eb';
        }
        return '#2563eb';
    });
    const [themeColors, setThemeColors] = useState<ThemeColors>(() => {
        if (typeof window !== 'undefined') {
            const saved = localStorage.getItem('themeColors');
            if (saved) {
                try { return JSON.parse(saved); } catch (e) { /* ignore */ }
            }
        }
        return {
            light: { bg: '#f3f4f6', card: '#ffffff' },
            dark: { bg: '#111827', card: '#1f2937' }
        };
    });

    // Load settings from API on mount (always — customer-facing pages need this data)
    useEffect(() => {
        loadSettingsFromAPI();
    }, []);

    const loadSettingsFromAPI = async () => {
        setIsLoading(true);
        try {
            const token = localStorage.getItem('auth_token');
            let apiSettings: any;
            if (token) {
                // Authenticated: load full settings
                apiSettings = await settingsApi.get();
            } else {
                // Guest: load public-safe subset
                apiSettings = await publicApi.getSettings().catch(() => ({}));
            }

            if (apiSettings.studioInfo) setStudioInfo(apiSettings.studioInfo);
            if (apiSettings.googleDriveInfo) setGoogleDriveInfo(apiSettings.googleDriveInfo);
            if (apiSettings.surchargeRates) setSurchargeRates({ ...initialSurchargeRates, ...apiSettings.surchargeRates });
            if (apiSettings.customerViewConfig) setCustomerViewConfig({ ...initialCustomerViewConfig, ...apiSettings.customerViewConfig });
            if (apiSettings.contractConfig) setContractConfig(apiSettings.contractConfig);
            if (apiSettings.automationRules) setAutomationRules(apiSettings.automationRules);
            if (apiSettings.salaryRules) setSalaryRules(apiSettings.salaryRules);
            if (apiSettings.comboPackages) setComboPackages(sortPackages(apiSettings.comboPackages));
            if (apiSettings.singleServices) setSingleServices(apiSettings.singleServices);
            if (apiSettings.printProducts) setPrintProducts(apiSettings.printProducts);
            if (apiSettings.teams) {
                // Migrate old teams: merge with defaults to fill missing fields
                const migratedTeams = apiSettings.teams.map((dbTeam: TeamConfig) => {
                    const defaultTeam = DEFAULT_TEAMS.find(d => d.id === dbTeam.id);
                    if (defaultTeam) {
                        return {
                            ...defaultTeam,
                            ...dbTeam,
                            // Use default salaryModes if DB team has old/empty modes
                            salaryModes: (dbTeam.salaryModes && dbTeam.salaryModes.length > 0 && !dbTeam.salaryModes.includes('product' as any) && !dbTeam.salaryModes.includes('percent' as any) && !dbTeam.salaryModes.includes('time' as any))
                                ? dbTeam.salaryModes
                                : defaultTeam.salaryModes,
                            hasBaseSalary: dbTeam.hasBaseSalary ?? defaultTeam.hasBaseSalary,
                            hasRankedProduct: dbTeam.hasRankedProduct ?? defaultTeam.hasRankedProduct,
                            // Use DB titleConfigs if present, otherwise default
                            titleConfigs: dbTeam.titleConfigs || defaultTeam.titleConfigs,
                        };
                    }
                    return {
                        ...dbTeam,
                        salaryModes: dbTeam.salaryModes || ['product_flat'],
                    };
                });
                setTeams(migratedTeams);
            }
            if (apiSettings.serviceCategories) setServiceCategories(apiSettings.serviceCategories);
            if (apiSettings.payrollSettings) setPayrollSettings(apiSettings.payrollSettings);
            if (apiSettings.personnelPolicy) {
                setSurchargeRates(prev => ({ ...prev, personnelPolicy: apiSettings.personnelPolicy }));
            }
        } catch (error) {
            console.error('[SettingsContext] Failed to load settings from API:', error);
        } finally {
            setIsLoading(false);
            isInitialLoad.current = false;
        }
    };

    // Debounced save to API when settings change
    useEffect(() => {
        // Skip the initial load — don't save defaults back to API
        if (isInitialLoad.current) return;
        const token = localStorage.getItem('auth_token');
        if (!token) return;

        const payload = {
            studioInfo,
            googleDriveInfo,
            surchargeRates,
            customerViewConfig,
            contractConfig,
            automationRules,
            salaryRules,
            comboPackages,
            singleServices,
            printProducts,
            teams,
            serviceCategories,
            payrollSettings,
            personnelPolicy: surchargeRates.personnelPolicy,
        };
        latestSettingsRef.current = payload;
        hasPendingChanges.current = true;

        const saveTimer = setTimeout(async () => {
            try {
                await settingsApi.update(payload);
                hasPendingChanges.current = false;
            } catch (error) {
                console.error('[SettingsContext] Failed to save settings to API:', error);
            }
        }, 2000);

        return () => clearTimeout(saveTimer);
    }, [studioInfo, googleDriveInfo, surchargeRates, customerViewConfig, contractConfig, automationRules, salaryRules, comboPackages, singleServices, printProducts, teams, serviceCategories, payrollSettings]);

    // Sync salaryRules from PersonnelContext when it saves staffRanks
    useEffect(() => {
        const handleSalaryRulesSync = (e: Event) => {
            const updatedRules = (e as CustomEvent).detail;
            if (updatedRules) {
                setSalaryRules(updatedRules);
            }
        };
        window.addEventListener('salary-rules-updated', handleSalaryRulesSync);
        return () => window.removeEventListener('salary-rules-updated', handleSalaryRulesSync);
    }, []);

    // Flush pending settings on page unload (F5, close tab, navigate away)
    useEffect(() => {
        const handleBeforeUnload = () => {
            if (!hasPendingChanges.current || !latestSettingsRef.current) return;
            const token = localStorage.getItem('auth_token');
            if (!token) return;

            // Use fetch with keepalive for reliable delivery during page unload
            const url = `${import.meta.env.VITE_API_URL || (typeof window !== 'undefined' && !window.location.hostname.includes('localhost') ? 'https://ssapp-production.up.railway.app/api' : 'http://localhost:3001/api')}/settings`;

            try {
                fetch(url, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                    body: JSON.stringify(latestSettingsRef.current),
                    keepalive: true,
                });
                hasPendingChanges.current = false;
            } catch (e) {
                console.warn('[SettingsContext] Failed to flush settings on unload:', e);
            }
        };

        window.addEventListener('beforeunload', handleBeforeUnload);
        return () => window.removeEventListener('beforeunload', handleBeforeUnload);
    }, []);

    // EFFECT: Apply Theme & Colors to DOM (theme stays in localStorage — per-device)
    useEffect(() => {
        if (typeof window === 'undefined') return;

        const root = document.documentElement;
        const applyDarkMode = (isDark: boolean) => {
            if (isDark) root.classList.add('dark');
            else root.classList.remove('dark');
        };

        let isDark = false;
        if (theme === 'system') {
            isDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
        } else {
            isDark = theme === 'dark';
        }
        applyDarkMode(isDark);

        const currentMode = isDark ? 'dark' : 'light';
        const colors = themeColors[currentMode];

        const hexToRgbString = (hex: string) => {
            const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
            return result ? `${parseInt(result[1], 16)} ${parseInt(result[2], 16)} ${parseInt(result[3], 16)}` : null;
        };

        if (colors.bg) {
            const rgb = hexToRgbString(colors.bg);
            if (rgb) root.style.setProperty('--color-bg', rgb);
        }
        if (colors.card) {
            const rgb = hexToRgbString(colors.card);
            if (rgb) root.style.setProperty('--color-card', rgb);
        }

        // Theme preference stays in localStorage (per-device)
        localStorage.setItem('theme', theme);
        localStorage.setItem('accentColor', accentColor);
        localStorage.setItem('themeColors', JSON.stringify(themeColors));
    }, [theme, accentColor, themeColors]);

    // --- TEAM MANAGEMENT: Cascade Helpers ---
    const renameTeam = (oldName: string, newName: string) => {
        if (!oldName || !newName || oldName === newName) return;

        setTeams(prev => prev.map(t => t.name === oldName ? { ...t, name: newName } : t));

        setSalaryRules((prev: any) => {
            const updated = { ...prev };
            if (updated.enabledSalaryTeams) {
                updated.enabledSalaryTeams = updated.enabledSalaryTeams.map((t: string) => t === oldName ? newName : t);
            }
            if (updated.customTeams?.[oldName]) {
                updated.customTeams = { ...updated.customTeams };
                updated.customTeams[newName] = updated.customTeams[oldName];
                delete updated.customTeams[oldName];
            }
            if (updated.freelancer?.customTeams?.[oldName]) {
                updated.freelancer = { ...updated.freelancer, customTeams: { ...updated.freelancer.customTeams } };
                updated.freelancer.customTeams[newName] = updated.freelancer.customTeams[oldName];
                delete updated.freelancer.customTeams[oldName];
            }
            if (updated.apprentice?.customTeams?.[oldName]) {
                updated.apprentice = { ...updated.apprentice, customTeams: { ...updated.apprentice.customTeams } };
                updated.apprentice.customTeams[newName] = updated.apprentice.customTeams[oldName];
                delete updated.apprentice.customTeams[oldName];
            }
            if (updated.rankSalaryOverrides) {
                updated.rankSalaryOverrides = { ...updated.rankSalaryOverrides };
                for (const rankId of Object.keys(updated.rankSalaryOverrides)) {
                    const rankData = updated.rankSalaryOverrides[rankId];
                    if (rankData?.customTeams?.[oldName]) {
                        updated.rankSalaryOverrides[rankId] = { ...rankData, customTeams: { ...rankData.customTeams } };
                        updated.rankSalaryOverrides[rankId].customTeams[newName] = updated.rankSalaryOverrides[rankId].customTeams[oldName];
                        delete updated.rankSalaryOverrides[rankId].customTeams[oldName];
                    }
                }
            }
            return updated;
        });

        window.dispatchEvent(new CustomEvent('team-rename', { detail: { oldName, newName } }));
    };

    const deleteTeam = (teamName: string, reassignTo?: string) => {
        if (!teamName) return;

        setTeams(prev => prev.filter(t => t.name !== teamName));

        setSalaryRules((prev: any) => {
            const updated = { ...prev };
            if (updated.enabledSalaryTeams) {
                updated.enabledSalaryTeams = updated.enabledSalaryTeams.filter((t: string) => t !== teamName);
            }
            if (updated.customTeams?.[teamName]) {
                updated.customTeams = { ...updated.customTeams };
                delete updated.customTeams[teamName];
            }
            if (updated.freelancer?.customTeams?.[teamName]) {
                updated.freelancer = { ...updated.freelancer, customTeams: { ...updated.freelancer.customTeams } };
                delete updated.freelancer.customTeams[teamName];
            }
            if (updated.apprentice?.customTeams?.[teamName]) {
                updated.apprentice = { ...updated.apprentice, customTeams: { ...updated.apprentice.customTeams } };
                delete updated.apprentice.customTeams[teamName];
            }
            if (updated.rankSalaryOverrides) {
                updated.rankSalaryOverrides = { ...updated.rankSalaryOverrides };
                for (const rankId of Object.keys(updated.rankSalaryOverrides)) {
                    const rankData = updated.rankSalaryOverrides[rankId];
                    if (rankData?.customTeams?.[teamName]) {
                        updated.rankSalaryOverrides[rankId] = { ...rankData, customTeams: { ...rankData.customTeams } };
                        delete updated.rankSalaryOverrides[rankId].customTeams[teamName];
                    }
                }
            }
            return updated;
        });

        window.dispatchEvent(new CustomEvent('team-delete', { detail: { teamName, reassignTo: reassignTo || '' } }));
    };

    const reorderTeams = (newOrder: TeamConfig[]) => {
        setTeams(newOrder);
    };

    return (
        <SettingsContext.Provider value={{
            studioInfo, setStudioInfo, accountInfo, setAccountInfo,
            googleDriveInfo, setGoogleDriveInfo, zaloApiInfo, setZaloApiInfo,
            geminiApiInfo, setGeminiApiInfo, googleMapsApiInfo, setGoogleMapsApiInfo,
            nasStorageInfo, setNasStorageInfo,
            surchargeRates, setSurchargeRates,
            theme, setTheme, accentColor, setAccentColor, themeColors, setThemeColors,
            customerViewConfig, setCustomerViewConfig,
            automationRules, setAutomationRules,
            contractConfig, setContractConfig,
            salaryRules, setSalaryRules,
            serviceCategories, setServiceCategories,
            hiddenServiceCategories, setHiddenServiceCategories,
            singleServices, setSingleServices,
            comboPackages, setComboPackages,
            printProducts, setPrintProducts,
            teams, setTeams,
            renameTeam, deleteTeam, reorderTeams,
            payrollSettings, setPayrollSettings,
            isLoading
        }}>
            {children}
        </SettingsContext.Provider>
    );
};

export const useSettingsContext = () => {
    const context = useContext(SettingsContext);
    if (!context) throw new Error("useSettingsContext must be used within SettingsProvider");
    return context;
};
