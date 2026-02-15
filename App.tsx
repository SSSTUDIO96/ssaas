
import React, { useState, useEffect } from 'react';
import { Page } from './types';

import { AppProvider, useInventory, useContracts, useSettings } from './contexts/AppContext';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { SaasProvider, useSaas } from './contexts/SaasContext'; // SaaS Context
import { saasUtils } from './utils/saasUtils'; // SaaS Utils
import SaasLogin from './pages/saas/SaasLogin'; // Dispatcher/Login
import SaasDashboard from './pages/saas/SaasDashboard'; // Super Admin
import SaasRegister from './pages/saas/SaasRegister'; // Registration Page

import Sidebar from './components/Sidebar';
import Overview from './pages/overview/Overview';
import Contracts from './pages/contracts/Contracts';
import Personnel from './pages/personnel/Personnel';
import Gallery from './pages/gallery/Gallery';
import Pricing from './pages/pricing/Pricing';
import Reports from './pages/reports/Reports';
import Inventory from './pages/inventory/Inventory';
import Schedule from './pages/schedule/Schedule';
import Approval from './pages/approval/Approval';
import Settings from './pages/settings/Settings';
import Financials from './pages/financials/Financials';
import ConceptShoots from './pages/concept-shoots/ConceptShoots';
import Customers from './pages/customers/Customers';
import Login from './pages/auth/Login';
import CustomerOverview from './pages/overview/CustomerOverview';
import StaffDashboard from './pages/overview/StaffDashboard';
import InventoryItemPublicView from './pages/inventory/components/InventoryItemPublicView';
import ServiceLandingPage from './pages/overview/ServiceLandingPage'; // Import New Component
import AiSimulatorPage from './pages/ai-simulator'; // Import AI Simulator
import ErrorBoundary from './components/ErrorBoundary'; // Import improved ErrorBoundary
import { googleDriveService } from './services/googleDriveService'; // Drive cleanup


const MainContent: React.FC = () => {
    const { isAuthenticated, user, loginAsSuperAdmin, isLoading } = useAuth();
    const { inventoryRedirect } = useInventory();
    const { tenants } = useSaas();
    const { contracts, setContracts } = useContracts();
    const { googleDriveInfo } = useSettings();

    // SUPER ADMIN BYPASS LOGIC
    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        if (params.get('accessToken') === 'SUPER_ADMIN_BYPASS' && !isAuthenticated) {
            loginAsSuperAdmin().then(success => {
                if (success) {
                    // Remove the bypass token from URL to prevent loop
                    const newUrl = window.location.protocol + "//" + window.location.host + window.location.pathname;
                    window.history.replaceState({ path: newUrl }, '', newUrl);
                    // authVersion increment in AuthContext will force AppProvider re-mount
                }
            });
        }
    }, [isAuthenticated, loginAsSuperAdmin]);

    // Hooks must be at the top level
    const [activePage, setActivePage] = useState<Page>('tong-quan');
    const [publicItemCode, setPublicItemCode] = useState<string | null>(null);
    const [serviceLandingSlug, setServiceLandingSlug] = useState<string | null>(null);
    const [showLoginPage, setShowLoginPage] = useState(false);
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false); // Moved here
    const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false); // iPad sidebar toggle

    // Bars3 Icon for Mobile Header (Moved here)
    const Bars3Icon = (props: React.SVGProps<SVGSVGElement>) => (
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" />
        </svg>
    );

    // Effect to check for Query Params
    useEffect(() => {
        const params = new URLSearchParams(window.location.search);

        // 1. QR Code Scan
        const code = params.get('item_code');
        if (code) {
            setPublicItemCode(code);
            return;
        }

        // 2. Service Landing Page (?dich-vu=...)
        const serviceSlug = params.get('dich-vu');
        if (serviceSlug) {
            setServiceLandingSlug(serviceSlug);
            return;
        }

    }, []);

    // --- AI SIMULATOR ROUTE ---
    const [isSimulatorMode, setIsSimulatorMode] = useState(false);
    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        if (window.location.pathname === '/ai-simulator' ||
            window.location.pathname === '/admin/ai-simulator' ||
            params.get('page') === 'ai-simulator') {
            setIsSimulatorMode(true);
        }
    }, []);





    useEffect(() => {
        if (isAuthenticated) {
            setActivePage('tong-quan');
            setShowLoginPage(false);
            // If logged in, we might still want to see the landing page if explicitly requested?
            // For now, let's assume login redirects to dashboard, but public links stay public.
            // Actually, if authenticated, usually we want dashboard.
        }
    }, [isAuthenticated]);

    useEffect(() => {
        if (inventoryRedirect) {
            setActivePage('kho-trang-phuc');
        }
    }, [inventoryRedirect]);

    // ★ DRIVE PRE-AUTH: Authenticate with Drive silently on app load
    // Skip when Service Account is configured (backend handles auth)
    useEffect(() => {
        if (!isAuthenticated || !googleDriveInfo.integration?.enabled) return;
        // Service Account mode: backend handles auth, no pre-auth needed
        if (googleDriveInfo.serviceAccountKey) return;

        const apiKey = googleDriveInfo.integration.apiKey;
        const clientId = googleDriveInfo.integration.clientId;
        const hintEmail = googleDriveInfo.accountEmail;
        if (!apiKey || !clientId) return;

        // Pre-authenticate in background
        (async () => {
            try {
                await googleDriveService.loadGapi(apiKey);
                await googleDriveService.ensureAuth(clientId, hintEmail);
                console.log('[Drive] Pre-authenticated successfully');
            } catch (err) {
                console.warn('[Drive] Pre-auth failed (will retry on next Drive operation):', err);
            }
        })();
    }, [isAuthenticated, googleDriveInfo.integration?.enabled]);

    // ★ DRIVE CLEANUP: Check for expired Raw folders on app load
    useEffect(() => {
        if (!isAuthenticated || !googleDriveInfo.integration?.enabled) return;
        const cleanupDays = googleDriveInfo.integration.rawCleanupDays;
        if (!cleanupDays || cleanupDays <= 0) return;

        const apiKey = googleDriveInfo.integration.apiKey;
        const clientId = googleDriveInfo.integration.clientId;
        if (!apiKey || !clientId) return;

        // Run cleanup check in background (fire-and-forget)
        googleDriveService.cleanupExpiredRawFolders(
            contracts.map(c => ({
                id: c.id,
                status: c.status,
                completedAt: c.completedAt,
                driveFolderId: c.driveFolderId,
                rawCleaned: c.rawCleaned
            })),
            cleanupDays,
            apiKey,
            clientId,
            (contractId, updates) => {
                setContracts(prev => prev.map(c =>
                    c.id === contractId ? { ...c, ...updates } : c
                ));
            }
        ).then(result => {
            if (result.cleaned > 0) {
                console.log(`[Drive Cleanup] Cleaned ${result.cleaned} Raw folder(s), ${result.errors} error(s).`);
            }
        }).catch(err => {
            console.error('[Drive Cleanup] Unexpected error:', err);
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isAuthenticated]); // Run once on auth

    if (isSimulatorMode) {
        return (
            <ErrorBoundary>
                <AiSimulatorPage />
            </ErrorBoundary>
        );
    }

    // --- PUBLIC VIEWS: Render BEFORE auth loading to avoid delay ---

    // QR Code / Costume page — instant render, no auth needed
    if (publicItemCode) {
        return (
            <div className="bg-gray-100 min-h-screen">
                <InventoryItemPublicView
                    itemCode={publicItemCode}
                    onBack={() => {
                        // Go back to previous page (service landing, gallery, etc.)
                        if (window.history.length > 1) {
                            window.history.back();
                        } else {
                            setPublicItemCode(null);
                            window.history.pushState({}, document.title, window.location.pathname);
                        }
                    }}
                />
            </div>
        );
    }

    // Show loading splash while auth token is being verified (only for dashboard/admin pages)
    if (isLoading) {
        return (
            <div className="min-h-screen bg-white dark:bg-gray-900 flex items-center justify-center">
                <div className="text-center">
                    <div className="w-16 h-16 bg-[var(--color-accent-50)] rounded-full flex items-center justify-center mx-auto mb-4 animate-pulse">
                        <img src="https://ui-avatars.com/api/?name=SS+Pro&background=random" alt="Logo" className="w-10 h-10 rounded-full" />
                    </div>
                    <p className="text-sm text-gray-400 font-medium">Đang tải...</p>
                </div>
            </div>
        );
    }

    // --- PUBLIC VIEW: SERVICE LANDING PAGE ---
    if (serviceLandingSlug) {
        return (
            <div className="min-h-screen bg-white font-sans text-app-primary animate-fade-in">
                <ServiceLandingPage serviceSlug={serviceLandingSlug} />
                {/* Optional: Add a floating button to go to main home or login if needed */}
                <div className="fixed bottom-4 right-4 z-50 flex gap-2">
                    <button
                        onClick={() => {
                            setServiceLandingSlug(null);
                            window.history.pushState({}, document.title, window.location.pathname);
                        }}
                        className="bg-white/80 backdrop-blur text-xs font-bold px-3 py-1 rounded-full shadow-sm hover:bg-white transition-colors"
                    >
                        Trang chủ
                    </button>
                    {!isAuthenticated && (
                        <button
                            onClick={() => {
                                setServiceLandingSlug(null);
                                window.history.pushState({}, document.title, window.location.pathname);
                                setShowLoginPage(true);
                            }}
                            className="bg-gray-900 text-white text-xs font-bold px-3 py-1 rounded-full shadow-sm hover:bg-black transition-colors"
                        >
                            Đăng nhập NV
                        </button>
                    )}
                </div>
            </div>
        );
    }

    // --- LOGIC GUEST / PUBLIC VISITOR ---
    if (!isAuthenticated) {
        if (showLoginPage) {
            return (
                <Login
                    onBack={() => setShowLoginPage(false)}
                    onNavigateToLanding={(slug) => setServiceLandingSlug(slug)}
                    onSimulateScan={(code) => setPublicItemCode(code)} // Added prop
                />
            );
        }
        return (
            <div className="min-h-screen bg-white dark:bg-gray-900 font-sans text-app-primary animate-fade-in">
                <CustomerOverview onLoginClick={() => setShowLoginPage(true)} />
            </div>
        );
    }

    // --- LOGIC AUTHENTICATED USER ---
    if (user?.team === 'Khách hàng') {
        return (
            <div className="min-h-screen bg-white dark:bg-gray-900 font-sans text-app-primary animate-fade-in">
                <CustomerOverview />
            </div>
        );
    }

    // Feature Guard Map
    const FEATURE_MAP: Record<string, string> = {
        'kho-trang-phuc': 'inventory',
        'tai-chinh-ke-toan': 'financial',
        'nhan-su': 'personnel',
        'hop-dong': 'contracts',
        'phong-trung-bay': 'gallery',
        'chup-concept-mau': 'gallery',
        'bao-cao-thong-ke': 'report',
        'cai-dat': 'settings',
        // Zalo OA and Website are special cases managed inside components or settings, 
        // but if they have dedicated pages, add here.
    };



    const isFeatureBlocked = () => {
        if (saasUtils.isRootDomain()) return false;

        const sub = saasUtils.getSubdomain();
        // Actually MainContent uses useAuth. SaasContext is higher. 
        // We can access tenants via useSaas() here since App wraps MainContent in SaasProvider.
        const tenant = tenants.find(t => t.subdomain === sub);
        if (!tenant) return false;

        const featureKey = FEATURE_MAP[activePage];
        if (featureKey && !tenant.features.includes(featureKey)) {
            return true;
        }
        return false;
    };

    // 2. Logged in as Staff/Admin (Internal App)
    const renderContent = () => {
        if (isFeatureBlocked()) {
            return (
                <div className="flex flex-col items-center justify-center h-full text-center p-8 bg-gray-50 rounded-xl border border-gray-200">
                    <div className="w-16 h-16 bg-gray-200 rounded-full flex items-center justify-center mb-4 text-gray-400">
                        <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                        </svg>
                    </div>
                    <h2 className="text-xl font-bold text-gray-800 mb-2">Tính năng bị giới hạn</h2>
                    <p className="text-gray-600 max-w-md mx-auto mb-6">
                        Gói dịch vụ hiện tại của Studio không bao gồm tính năng này.
                        <br />Vui lòng nâng cấp gói để sử dụng.
                    </p>
                    <button className="px-4 py-2 bg-indigo-600 text-white rounded hover:bg-indigo-700 transition-colors">
                        Liên hệ nâng cấp
                    </button>
                </div>
            );
        }

        if (activePage.startsWith('cai-dat')) return <Settings activePage={activePage} setActivePage={setActivePage} />;
        if (activePage.startsWith('nhan-su')) return <Personnel activePage={activePage} setActivePage={setActivePage} />;
        if (activePage.startsWith('bang-gia')) return <Pricing activePage={activePage} setActivePage={setActivePage} />;
        if (activePage.startsWith('kho-trang-phuc')) return <Inventory activePage={activePage} setActivePage={setActivePage} />;
        if (activePage.startsWith('hop-dong')) return <Contracts activePage={activePage} setActivePage={setActivePage} />;
        if (activePage.startsWith('lich-lam-viec')) return <Schedule activePage={activePage} setActivePage={setActivePage} />;
        if (activePage.startsWith('phe-duyet')) return <Approval activePage={activePage} setActivePage={setActivePage} />;
        if (activePage.startsWith('tai-chinh')) return <Financials activePage={activePage} setActivePage={setActivePage} />;
        if (activePage.startsWith('phong-trung-bay')) return <Gallery activePage={activePage} setActivePage={setActivePage} />;

        switch (activePage) {
            case 'tong-quan': return <StaffDashboard />;
            case 'chup-concept-mau': return <ConceptShoots />;
            case 'khach-hang': return <Customers />;
            case 'bao-cao-thong-ke': return <Reports />;
            default: return <StaffDashboard />;
        }
    };

    return (
        <>
            <div className="flex flex-col md:flex-row h-screen text-app-primary bg-app-bg">
                {/* Mobile Header */}
                <div className="md:hidden bg-app-card border-b border-app p-4 flex justify-between items-center sticky top-0 z-40 shadow-sm flex-shrink-0">
                    <div className="flex items-center gap-3">
                        <button onClick={() => setIsMobileMenuOpen(true)} className="p-2 -ml-2 rounded-lg hover:bg-app-hover">
                            <Bars3Icon className="w-6 h-6" />
                        </button>
                        <span className="font-bold text-lg text-[var(--color-accent-600)] dark:text-[var(--color-accent-400)]">SS STUDIO</span>
                    </div>
                    {user && <img src={user.avatarUrl} className="w-8 h-8 rounded-full border border-app" />}
                </div>

                <Sidebar
                    activePage={activePage}
                    setActivePage={setActivePage}
                    isOpen={isMobileMenuOpen}
                    onClose={() => setIsMobileMenuOpen(false)}
                    isCollapsed={isSidebarCollapsed}
                    onToggleCollapse={() => setIsSidebarCollapsed(prev => !prev)}
                />

                <main key={activePage} className="flex-1 p-4 md:p-6 overflow-y-auto w-full custom-scrollbar animate-flash">
                    {/* Floating sidebar toggle button when collapsed */}
                    {isSidebarCollapsed && (
                        <button
                            onClick={() => setIsSidebarCollapsed(false)}
                            className="hidden md:flex fixed top-4 left-4 z-30 items-center justify-center w-10 h-10 rounded-full bg-[var(--color-accent-500)] text-white shadow-lg hover:bg-[var(--color-accent-600)] transition-all duration-200 hover:scale-110"
                            title="Mở menu"
                        >
                            <Bars3Icon className="w-5 h-5" />
                        </button>
                    )}
                    {renderContent()}
                </main>
            </div>
            <div id="__MODAL_ROOT__"></div>
        </>
    );
};

import AuthChecker from './pages/saas/AuthChecker';

const AppContent: React.FC = () => {
    const { isAuthenticated, tenants, updateTenant } = useSaas();
    const isRoot = saasUtils.isRootDomain();

    // 1. Root Domain Logic (Admin & Dispatcher)
    if (isRoot) {
        // Auth Checker Route
        if (window.location.pathname === '/auth-check') {
            return <AuthChecker />;
        }

        // Check for Registration Route
        const isRegister = window.location.pathname === '/register';

        if (isRegister) {
            return <SaasRegister />;
        }

        if (isAuthenticated) {
            return <SaasDashboard />;
        }
        return <SaasLogin />;
    }

    // 2. Subdomain Logic (The Studio App)
    // Check Tenant Status & Sync
    const sub = saasUtils.getSubdomain();
    const currentTenant = tenants.find(t => t.subdomain === sub);
    const [remoteLocked, setRemoteLocked] = useState(false);

    // Cross-Domain Check
    useEffect(() => {
        const handleAuthResponse = (event: MessageEvent) => {
            if (event.data && event.data.type === 'STATUS_RESPONSE') {
                if (event.data.status === 'Locked') {
                    setRemoteLocked(true);
                    // Also update local if needed, but the visual lock is priority
                    if (currentTenant && currentTenant.status !== 'Locked') {
                        updateTenant({ ...currentTenant, status: 'Locked' });
                    }
                } else if (event.data.status === 'Active' && currentTenant?.status === 'Locked') {
                    setRemoteLocked(false);
                    updateTenant({ ...currentTenant, status: 'Active' });
                }
            }
        };

        window.addEventListener('message', handleAuthResponse);

        // Poll every 5 seconds or just once on load
        const checker = document.getElementById('auth-frame') as HTMLIFrameElement;
        const checkAuth = () => {
            if (checker && checker.contentWindow) {
                checker.contentWindow.postMessage({ type: 'CHECK_STATUS', subdomain: sub }, '*');
            }
        };

        // Initial check after load
        setTimeout(checkAuth, 1000);
        // Periodic check
        const interval = setInterval(checkAuth, 10000);

        return () => {
            window.removeEventListener('message', handleAuthResponse);
            clearInterval(interval);
        };
    }, [sub, currentTenant, updateTenant]); // Dependencies

    // URL Sync Logic (Keep as backup)
    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        const syncStatus = params.get('syncStatus');

        if (syncStatus && currentTenant && currentTenant.status !== syncStatus) {
            updateTenant({ ...currentTenant, status: syncStatus as any });
            const newUrl = window.location.protocol + "//" + window.location.host + window.location.pathname + "?accessToken=SUPER_ADMIN_BYPASS";
            window.history.replaceState({ path: newUrl }, '', newUrl);
        }
    }, [currentTenant, updateTenant]);

    const isExpired = currentTenant ? new Date(currentTenant.expiryDate) < new Date() : false;

    if ((currentTenant && (currentTenant.status === 'Locked' || isExpired)) || remoteLocked) {
        return (
            <div className="min-h-screen bg-gray-100 flex flex-col items-center justify-center p-4">
                <iframe
                    id="auth-frame"
                    src={`${window.location.protocol}//${window.location.host.split(':')[0]}:3000/auth-check`}
                    style={{ display: 'none' }}
                />
                <div className="bg-white p-8 rounded-lg shadow-xl max-w-md w-full text-center">
                    <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                        <svg className="w-8 h-8 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"></path>
                        </svg>
                    </div>
                    <h1 className="text-2xl font-bold text-gray-900 mb-2">
                        {isExpired ? 'Gói dịch vụ đã hết hạn' : 'Tạm khóa truy cập'}
                    </h1>
                    <p className="text-gray-600 mb-6">
                        {isExpired
                            ? <span>Thời hạn sử dụng gói miễn phí/dịch vụ của <strong>{currentTenant?.name}</strong> đã kết thúc. Vui lòng gia hạn để tiếp tục sử dụng.</span>
                            : <span>Tài khoản Studio <strong>{currentTenant?.name || sub}</strong> hiện đang bị khóa quyền truy cập. Vui lòng liên hệ quản trị viên.</span>
                        }
                    </p>
                    <div className="text-sm text-gray-400">
                        {sub}.sspro.vn
                    </div>
                </div>
            </div>
        );
    }

    return (
        <AuthProvider>
            <AppProviderWithKey />
        </AuthProvider>
    );
};

// Separate component to use authVersion from AuthContext as key on AppProvider
const AppProviderWithKey: React.FC = () => {
    const { authVersion } = useAuth();
    return (
        <AppProvider key={authVersion}>
            <ErrorBoundary>
                <MainContent />
            </ErrorBoundary>
            {/* Hidden Auth Checker Iframe */}
            <iframe
                id="auth-frame"
                src={`${window.location.protocol}//${window.location.host.split(':')[0]}:3000/auth-check`}
                style={{ display: 'none' }}
            />
        </AppProvider>
    );
};

export const App: React.FC = () => {
    return (
        <SaasProvider>
            <AppContent />
        </SaasProvider>
    );
}
