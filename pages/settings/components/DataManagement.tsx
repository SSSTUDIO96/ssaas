
import React, { useState, useRef } from 'react';
import { useSettings, useContracts, useInventory, usePersonnel, useFinancial } from '../../../contexts/AppContext';

/**
 * Data Management Component
 * Allows exporting and importing application data as JSON.
 * This acts as a backup/restore utility and a migration tool.
 */
const DataManagement: React.FC = () => {
    // We don't necessarily need to consume all contexts if we just read localStorage directly for export
    // However, reading from Context ensures we get the latest in-memory state which might be fresher than localStorage if not yet flushed.
    // BUT, for simplicity and completeness (including keys not in context), accessing localStorage directly for EXPORT is often safer for a "Full Dump".
    // AND importing needs to write to localStorage.

    // Key List to Backup
    const STORAGE_KEYS = [
        // Settings
        'studioInfo',
        'accountInfo',
        'theme',
        'themeColors',
        'accentColor',
        'googleDriveInfo',
        'zaloApiInfo',
        'geminiApiInfo',
        'googleMapsApiInfo',
        'settings_customer_view_config',
        'settings_automation_rules',
        'settings_contract_config',
        'settings_service_categories',
        'settings_surcharge_rates',

        // Pricing / Config
        'salaryRules',
        'ss-pro-app-singleServices',
        'ss-pro-app-comboPackages',
        'groupImages',
        'printProducts',

        // Personnel
        'personnel_staff_list',

        // Contracts
        'contracts',
        'customers',
        'leads',
        'galleryAlbums',

        // Inventory
        'inventory_items',
        'suppliers',
        'purchase_orders',
        'processing_items',

        // Financial
        'expenses',
        'fixed_payments',
        'print_payments',
        'withdrawals',
        'monthly_adjustments',
        'balance_adjustments',

        // System
        'migrated_handover_dates_v3',
        'migrated_payment_schedules_v5'
    ];

    const [importStatus, setImportStatus] = useState<string>('');
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleExport = () => {
        const backupData: Record<string, any> = {};

        STORAGE_KEYS.forEach(key => {
            const raw = localStorage.getItem(key);
            if (raw) {
                try {
                    backupData[key] = JSON.parse(raw);
                } catch (e) {
                    backupData[key] = raw; // Save as string if not JSON
                }
            }
        });

        const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(backupData, null, 2));
        const downloadAnchorNode = document.createElement('a');
        downloadAnchorNode.setAttribute("href", dataStr);
        downloadAnchorNode.setAttribute("download", `SS_Pro_Backup_${new Date().toISOString().split('T')[0]}.json`);
        document.body.appendChild(downloadAnchorNode); // required for firefox
        downloadAnchorNode.click();
        downloadAnchorNode.remove();
    };

    const handleImportClick = () => {
        fileInputRef.current?.click();
    };

    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const fileReader = new FileReader();
        if (event.target.files && event.target.files.length > 0) {
            const file = event.target.files[0];
            fileReader.readAsText(file, "UTF-8");
            fileReader.onload = (e) => {
                if (e.target?.result) {
                    try {
                        const parsedData = JSON.parse(e.target.result as string);
                        restoreData(parsedData);
                    } catch (error) {
                        setImportStatus('Lỗi: File không đúng định dạng JSON.');
                        alert('File không đúng định dạng JSON.');
                    }
                }
            };
        }
    };

    const restoreData = (data: Record<string, any>) => {
        if (!confirm('CẢNH BÁO: Hành động này sẽ ghi đè toàn bộ dữ liệu hiện tại bằng dữ liệu trong file backup. Bạn có chắc chắn muốn tiếp tục?')) {
            if (fileInputRef.current) fileInputRef.current.value = '';
            return;
        }

        let count = 0;
        Object.keys(data).forEach(key => {
            // Only restore known keys or force all? Let's restore all found keys to be safe equivalent to export.
            const content = typeof data[key] === 'string' ? data[key] : JSON.stringify(data[key]);
            localStorage.setItem(key, content);
            count++;
        });

        alert(`Đã khôi phục thành công ${count} mục dữ liệu. Trang sẽ tải lại để áp dụng thay đổi.`);
        window.location.reload();
    };

    return (
        <div className="space-y-6">
            <div className="bg-white dark:bg-app-card p-6 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm">
                <h3 className="text-lg font-semibold text-app-primary mb-4 flex items-center">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-indigo-600 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4" />
                    </svg>
                    Xuất Khẩu Dữ Liệu (Backup JSON)
                </h3>
                <p className="text-sm text-app-secondary mb-4">
                    Tải xuống toàn bộ dữ liệu hệ thống dưới dạng file JSON. File này có thể dùng để khôi phục dữ liệu hoặc chuyển sang máy khác.
                </p>
                <button
                    onClick={handleExport}
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-md shadow-sm transition-colors"
                >
                    Tải xuống JSON Backup
                </button>
            </div>

            <div className="bg-white dark:bg-app-card p-6 rounded-lg border border-red-200 dark:border-red-900/50 shadow-sm">
                <h3 className="text-lg font-semibold text-red-700 dark:text-red-400 mb-4 flex items-center">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-red-600 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                    </svg>
                    Nhập Dữ Liệu (Restore from JSON)
                </h3>
                <p className="text-sm text-app-secondary mb-4">
                    Khôi phục dữ liệu từ file JSON. <span className="font-bold text-red-600">LƯU Ý: Dữ liệu hiện tại sẽ bị xóa và thay thế hoàn toàn.</span>
                </p>
                <input
                    type="file"
                    accept=".json"
                    ref={fileInputRef}
                    onChange={handleFileChange}
                    className="hidden"
                />
                <button
                    onClick={handleImportClick}
                    className="px-4 py-2 bg-white border border-red-300 text-red-700 hover:bg-red-50 font-medium rounded-md shadow-sm transition-colors"
                >
                    Chọn file Backup để Khôi phục
                </button>
                {importStatus && <p className="mt-2 text-sm text-red-600">{importStatus}</p>}
            </div>
        </div>
    );
};

export default DataManagement;
