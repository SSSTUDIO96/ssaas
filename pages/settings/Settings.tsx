import React, { useEffect, useState } from 'react';
import { Page } from '../../types';
import { useSettings, useContracts, useInventory, usePersonnel } from '../../contexts/AppContext';
import { useFinancialContext } from '../../contexts/FinancialContext';
import { MENU_ITEMS } from '../../constants';
import { initialComboPackages } from '../../data/pricing/comboPackages';
import { initialSingleServices } from '../../data/pricing/singleServices';
import { initialPrintProducts } from '../../data/pricing/printProducts';
import { performAutoBackup, generateBackupZip } from '../../utils/backupUtils';

import StudioInfoSettings from './components/StudioInfoSettings';
import AccountSettings from './components/AccountSettings';
import UserRoleSettings from './components/UserRoleSettings';
import ThemeSettings from './components/ThemeSettings';
import ApiSettings from './components/ApiSettings';
import CustomerInterfaceSettings from './components/CustomerInterfaceSettings';
import ZaloAutomationSettings from './components/ZaloAutomationSettings';
import ContractSettings from './components/ContractSettings';
import DataManagement from './components/DataManagement';
// PolicyEditor removed — editing is now inline in Policies.tsx
import { useAuth } from '../../contexts/AuthContext'; // Import useAuth
// REMOVED SalarySettings import

interface SettingsProps {
    activePage: Page;
    setActivePage: (page: Page) => void;
}

const Settings: React.FC<SettingsProps> = ({ activePage, setActivePage }) => {
    const {
        theme, setTheme, accentColor, setAccentColor, themeColors, setThemeColors,
        studioInfo, setStudioInfo, accountInfo, setAccountInfo, googleDriveInfo, setGoogleDriveInfo, zaloApiInfo, setZaloApiInfo,
        geminiApiInfo, setGeminiApiInfo, googleMapsApiInfo, setGoogleMapsApiInfo,
        nasStorageInfo, setNasStorageInfo,
        customerViewConfig, setCustomerViewConfig,
        automationRules, setAutomationRules,
        contractConfig, setContractConfig,
        galleryAlbums,
        // salaryRules, setSalaryRules // REMOVED
    } = useSettings();
    const { contracts, customers } = useContracts();
    const { staffList } = usePersonnel();
    const { inventoryItems, purchaseOrders } = useInventory();
    const { expenses, fixedPayments, printPayments, withdrawals, monthlyAdjustments, balanceAdjustments } = useFinancialContext();
    const { staff } = usePersonnel();
    const { checkPermission } = useAuth(); // Get permission checker

    const [isBackingUp, setIsBackingUp] = useState(false);

    // AUTO BACKUP CHECKER
    useEffect(() => {
        const checkAutoBackup = async () => {
            if (!googleDriveInfo.backupConfig?.enabled) return;
            const config = googleDriveInfo.backupConfig;

            const lastBackup = config.lastBackup ? new Date(config.lastBackup) : null;
            const now = new Date();
            let shouldBackup = false;

            if (!lastBackup) {
                shouldBackup = true;
            } else {
                const diffTime = Math.abs(now.getTime() - lastBackup.getTime());
                const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24)); // Use floor for full days

                if (config.frequency === 'daily') {
                    // Check if it's a different calendar day
                    const isSameDay = lastBackup.getDate() === now.getDate() &&
                        lastBackup.getMonth() === now.getMonth() &&
                        lastBackup.getFullYear() === now.getFullYear();
                    if (!isSameDay) shouldBackup = true;
                }
                else if (config.frequency === 'weekly' && diffDays >= 7) shouldBackup = true;
                else if (config.frequency === 'monthly' && diffDays >= 30) shouldBackup = true;
            }

            if (shouldBackup) {
                console.log("Triggering Auto-Backup...");
                const backupData = {
                    contracts, customers,
                    inventory: inventoryItems, purchaseOrders,
                    expenses, fixedPayments, printPayments, withdrawals, monthlyAdjustments, balanceAdjustments,
                    staff: staff || staffList,
                    packages: initialComboPackages,
                    singleServices: initialSingleServices,
                    printProducts: initialPrintProducts,
                    galleryAlbums: galleryAlbums,
                    settings: { theme, themeColors, accentColor, studioInfo, accountInfo, googleDriveInfo, zaloApiInfo, geminiApiInfo, googleMapsApiInfo }
                };

                const success = await performAutoBackup(backupData, config);
                if (success) {
                    setGoogleDriveInfo(prev => ({
                        ...prev,
                        backupConfig: { ...prev.backupConfig!, lastBackup: now.toISOString() }
                    }));
                }
            }
        };

        // Run check after 5 seconds to let data load
        const timer = setTimeout(checkAutoBackup, 5000);
        return () => clearTimeout(timer);
    }, [googleDriveInfo.backupConfig]); // Dep: config

    const handleBackup = async () => {
        if (!confirm('Bạn có muốn tải xuống bản sao lưu toàn bộ hệ thống không?')) return;

        setIsBackingUp(true);
        try {
            await generateBackupZip({
                contracts,
                customers,
                inventory: inventoryItems,
                purchaseOrders,
                expenses,
                fixedPayments,
                printPayments,
                withdrawals,
                monthlyAdjustments,
                balanceAdjustments,
                staff: staff || staffList,
                packages: initialComboPackages,
                singleServices: initialSingleServices,
                printProducts: initialPrintProducts,
                galleryAlbums: galleryAlbums,
                settings: {
                    theme, themeColors, accentColor, studioInfo, accountInfo,
                    googleDriveInfo, zaloApiInfo, geminiApiInfo, googleMapsApiInfo,
                    customerViewConfig, automationRules, contractConfig
                }
            });
            alert('Sao lưu thành công! File đang được tải xuống.');
        } catch (error) {
            console.error(error);
            alert('Có lỗi khi tạo bản sao lưu.');
        } finally {
            setIsBackingUp(false);
        }
    };

    // Get setting tabs from constants
    const settingsMenu = MENU_ITEMS.find(item => item.id === 'cai-dat');
    let allTabs = settingsMenu?.children ? [...settingsMenu.children] : [];

    // Fallback if not updated in constants yet
    if (!allTabs.find(t => t.id === 'cai-dat-giao-dien-khach')) {
        allTabs.push({ id: 'cai-dat-giao-dien-khach', label: 'Giao diện Khách hàng' });
    }
    if (!allTabs.find(t => t.id === 'cai-dat-zalo-automation')) {
        allTabs.splice(4, 0, { id: 'cai-dat-zalo-automation', label: 'Cấu hình Tự động Zalo' });
    }
    // ADD NEW TAB
    if (!allTabs.find(t => t.id === 'cai-dat-hop-dong')) {
        allTabs.splice(1, 0, { id: 'cai-dat-hop-dong', label: 'Cấu hình Hợp đồng' });
    }
    // ADD BACKUP TAB
    if (!allTabs.find(t => t.id === 'cai-dat-sao-luu')) {
        allTabs.push({ id: 'cai-dat-sao-luu', label: 'Sao lưu & Khôi phục' });
    }

    // POLICY TAB removed — editing is now inline in Policies.tsx
    const isDirector = checkPermission(undefined, ['Giám Đốc', 'Phó giám đốc', 'Leader']);

    // REMOVED cai-dat-luong tab

    useEffect(() => {
        // Basic redirection if invalid tab
        const isValidTab = allTabs.some(tab => tab.id === activePage);
        if (!isValidTab) {
            const defaultTabId = allTabs[0]?.id || 'cai-dat-thong-tin-studio';
            setActivePage(defaultTabId as Page);
        }
    }, [activePage, setActivePage, allTabs]);

    const renderTabContent = () => {
        switch (activePage) {
            case 'cai-dat-thong-tin-studio':
                return <StudioInfoSettings info={studioInfo} setInfo={setStudioInfo} />;
            // cai-dat-chinh-sach removed — editing is now inline in Policies.tsx
            case 'cai-dat-hop-dong': // NEW CASE
                return <ContractSettings config={contractConfig} setConfig={setContractConfig} />;
            case 'cai-dat-tai-khoan':
                return <AccountSettings info={accountInfo} setInfo={setAccountInfo} />;
            case 'cai-dat-api':
                return <ApiSettings
                    googleDriveInfo={googleDriveInfo} setGoogleDriveInfo={setGoogleDriveInfo}
                    zaloApiInfo={zaloApiInfo} setZaloApiInfo={setZaloApiInfo}
                    geminiApiInfo={geminiApiInfo} setGeminiApiInfo={setGeminiApiInfo}
                    googleMapsApiInfo={googleMapsApiInfo} setGoogleMapsApiInfo={setGoogleMapsApiInfo}
                    nasStorageInfo={nasStorageInfo} setNasStorageInfo={setNasStorageInfo}
                />;
            case 'cai-dat-vai-tro-nguoi-dung':
                return <UserRoleSettings />;
            case 'cai-dat-giao-dien':
                return <ThemeSettings
                    theme={theme}
                    setTheme={setTheme}
                    accentColor={accentColor}
                    setAccentColor={setAccentColor}
                    themeColors={themeColors}
                    setThemeColors={setThemeColors}
                />;
            case 'cai-dat-giao-dien-khach':
                return <CustomerInterfaceSettings config={customerViewConfig} setConfig={setCustomerViewConfig} />;
            case 'cai-dat-zalo-automation':
                return <ZaloAutomationSettings rules={automationRules} setRules={setAutomationRules} zaloApiInfo={zaloApiInfo} />;
            case 'cai-dat-sao-luu':
                return (
                    <div className="space-y-6">
                        <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg border border-blue-200 dark:border-blue-800">
                            <h3 className="text-lg font-semibold text-blue-800 dark:text-blue-300 mb-2">Sao lưu Dữ liệu Hệ thống</h3>
                            <div className="text-sm text-blue-700 dark:text-blue-400 mb-4">
                                <p className="mb-2">
                                    Tính năng này cho phép bạn tải xuống toàn bộ dữ liệu của hệ thống (Hợp đồng, Khách hàng, Kho, Thu chi...) dưới dạng file nén (.zip).
                                </p>
                                <p>Bên trong file nén sẽ bao gồm:</p>
                                <ul className="list-disc ml-5 mt-1">
                                    <li><b>File JSON:</b> Dữ liệu thô dùng để khôi phục hệ thống khi cần thiết.</li>
                                    <li><b>Excel Reports:</b> Các file Excel chuyên nghiệp để bạn dễ dàng xem và quản lý trên máy tính.</li>
                                </ul>
                            </div>
                            <button
                                onClick={handleBackup}
                                disabled={isBackingUp}
                                className={`px-6 py-3 rounded-lg font-medium text-white shadow-sm flex items-center space-x-2 
                                    ${isBackingUp ? 'bg-gray-400 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-700 shadow-md focus:ring-blue-500'}`}
                            >
                                {isBackingUp ? (
                                    <>
                                        <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                        </svg>
                                        Đang tạo bản sao lưu...
                                    </>
                                ) : (
                                    <>
                                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                                            <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" />
                                        </svg>
                                        Tải xuống Bản Sao Lưu
                                    </>
                                )}
                            </button>
                        </div>

                        <DataManagement />

                        {/* AUTO BACKUP CONFIG */}
                        <div className="bg-white dark:bg-app-card p-6 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm">
                            <h3 className="text-lg font-semibold text-app-primary mb-4 flex items-center">
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-green-600 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                                </svg>
                                Cấu hình Tự động Sao lưu lên Google Drive
                            </h3>

                            <div className="space-y-4 max-w-2xl">
                                <div className="flex items-center justify-between">
                                    <span className="font-medium text-app-secondary">Bật tự động sao lưu</span>
                                    <label className="relative inline-flex items-center cursor-pointer">
                                        <input
                                            type="checkbox"
                                            checked={googleDriveInfo.backupConfig?.enabled || false}
                                            onChange={(e) => setGoogleDriveInfo(prev => ({
                                                ...prev,
                                                backupConfig: {
                                                    ...(prev.backupConfig || { frequency: 'daily', destinationFolderId: '', lastBackup: null }),
                                                    enabled: e.target.checked
                                                }
                                            }))}
                                            className="sr-only peer"
                                        />
                                        <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 dark:peer-focus:ring-blue-800 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-[var(--color-accent-600)]"></div>
                                    </label>
                                </div>

                                {googleDriveInfo.backupConfig?.enabled && (
                                    <>
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            <div>
                                                <label className="block text-sm font-medium text-app-secondary mb-1">Tần suất</label>
                                                <select
                                                    value={googleDriveInfo.backupConfig.frequency}
                                                    onChange={(e) => setGoogleDriveInfo(prev => ({
                                                        ...prev,
                                                        backupConfig: { ...prev.backupConfig!, frequency: e.target.value as any }
                                                    }))}
                                                    className="w-full p-2 border rounded-md bg-app-card border-app"
                                                >
                                                    <option value="daily">Hàng Ngày</option>
                                                    <option value="weekly">Hàng Tuần</option>
                                                    <option value="monthly">Hàng Tháng</option>
                                                </select>
                                            </div>
                                            <div>
                                                <label className="block text-sm font-medium text-app-secondary mb-1">ID Thư mục Sao lưu (Drive)</label>
                                                <input
                                                    type="text"
                                                    value={googleDriveInfo.backupConfig.destinationFolderId}
                                                    onChange={(e) => setGoogleDriveInfo(prev => ({
                                                        ...prev,
                                                        backupConfig: { ...prev.backupConfig!, destinationFolderId: e.target.value }
                                                    }))}
                                                    placeholder="Ví dụ: 1ABC...XYZ"
                                                    className="w-full p-2 border rounded-md bg-app-card border-app"
                                                />
                                            </div>
                                        </div>

                                        <div className="text-sm text-gray-500 italic mt-2 space-y-1">
                                            <p>* Hệ thống sẽ tự động tạo thư mục theo Năm/Tháng (Ví dụ: 2026/01) trong thư mục gốc bạn chỉ định và lưu file backup vào đó.</p>
                                            <p>* Sao lưu <b>Hàng Ngày</b> sẽ chạy vào lần đầu tiên bạn truy cập hệ thống trong ngày mới.</p>
                                        </div>

                                        {googleDriveInfo.backupConfig.lastBackup && (
                                            <div className="text-sm text-green-600 font-medium">
                                                Lần sao lưu gần nhất: {new Date(googleDriveInfo.backupConfig.lastBackup).toLocaleString('vi-VN')}
                                            </div>
                                        )}
                                    </>
                                )}
                            </div>
                        </div>
                    </div>
                );
            // REMOVED case cai-dat-luong
            default:
                return null;
        }
    };

    return (
        <div className="space-y-8">
            <h2 className="text-3xl font-bold text-app-primary">Cài Đặt</h2>

            <div className="bg-app-card rounded-lg shadow-md">
                {/* Tabs Navigation */}
                <div className="border-b border-app">
                    <nav className="-mb-px flex space-x-6 px-6 overflow-x-auto" aria-label="Tabs">
                        {allTabs.map((tab) => {
                            return (
                                <button
                                    key={tab.id}
                                    onClick={() => setActivePage(tab.id as Page)}
                                    className={`whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm transition-colors
                                    ${activePage === tab.id
                                            ? 'border-[var(--color-accent-500)] text-[var(--color-accent-600)] dark:text-[var(--color-accent-400)]'
                                            : 'border-transparent text-app-secondary hover:text-app-primary hover:border-gray-300 dark:hover:border-gray-500'
                                        }
                                `}
                                >
                                    {tab.label}
                                </button>
                            )
                        })}
                    </nav>
                </div>

                {/* Tab Content */}
                <div className="p-6 md:p-8">
                    {renderTabContent()}
                </div>
            </div>
        </div>
    );
};

export default Settings;
