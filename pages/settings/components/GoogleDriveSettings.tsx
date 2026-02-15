import React, { useState, useEffect } from 'react';
import { GoogleDriveInfo } from '../../../types';
import InputField from './InputField';
import EditableField from '../../../components/EditableField';
import { GoogleDriveIcon, CheckCircleIcon, ExclamationTriangleIcon } from '../../../pages/contracts/components/shared/Icons';

interface GoogleDriveSettingsProps {
    info: GoogleDriveInfo;
    setInfo: React.Dispatch<React.SetStateAction<GoogleDriveInfo>>;
}

const GoogleDriveSettings: React.FC<GoogleDriveSettingsProps> = ({ info, setInfo }) => {
    const [isScanning, setIsScanning] = useState(false);
    const [scanError, setScanError] = useState('');
    const [manualRootId, setManualRootId] = useState('');
    const [isEnabled, setIsEnabled] = useState(info.enabled ?? false);

    const isConnected = !!info.accountEmail;
    
    // Update local state when prop changes
    useEffect(() => {
        setIsEnabled(info.enabled ?? false);
    }, [info.enabled]);

    const handleConnect = () => {
        setIsScanning(true);
        setScanError('');
        setTimeout(() => { // Simulate API call for OAuth and folder scanning
            setIsScanning(false);
            // Simulate a 20% chance of not finding the folder
            if (Math.random() < 0.8) {
                // Success
                setInfo({
                    accountEmail: 'studio-drive-example@gmail.com',
                    rootFolderId: '1aBcDeFgHiJkLmNoPqRsTuVwXyZ_12345', // Simulated "Anh khach hang" folder ID
                    enabled: isEnabled, // Preserve enabled state
                });
            } else {
                // Failure
                setScanError("Không tìm thấy thư mục gốc 'Anh khach hang'. Vui lòng tạo thư mục trên Google Drive hoặc nhập ID thủ công.");
            }
        }, 2000);
    };
    
    const handleDisconnect = () => {
        if (window.confirm('Bạn có chắc chắn muốn ngắt kết nối khỏi Google Drive?')) {
            setInfo({
                accountEmail: '',
                rootFolderId: '',
                enabled: isEnabled, // Preserve admin setting
            });
            setScanError('');
        }
    };

    // Remove handleToggleEnabled - no longer needed as it's admin-controlled

    const handleSaveManualId = () => {
        if (!manualRootId.trim()) {
            alert('Vui lòng nhập ID thư mục.');
            return;
        }
        setInfo({
            accountEmail: info.accountEmail || 'manual-config@studio.pro', // Mark as connected
            rootFolderId: manualRootId,
        });
        setScanError('');
        setManualRootId('');
    };

    const handleSaveEditableId = (newId: string) => {
        setInfo(prev => ({ ...prev, rootFolderId: newId }));
    };

    return (
        <div className="bg-app-card shadow-md rounded-lg p-8">
            <div className="space-y-6">
                <div className="flex justify-between items-start">
                    <div>
                        <h3 className="text-xl font-semibold text-app-primary">Cài đặt Google Drive</h3>
                        <p className="text-sm text-app-secondary mt-1">
                            Kết nối với Google Drive để tự động đồng bộ và tìm kiếm tệp tin, hình ảnh liên quan đến hợp đồng và khách hàng.
                        </p>
                    </div>
                    
                    {/* Status Display (Read-only - Controlled by Admin) */}
                    <div className="flex items-center gap-3 px-4 py-2 rounded-lg border-2" style={{
                        borderColor: isEnabled ? '#10b981' : '#6b7280',
                        backgroundColor: isEnabled ? '#d1fae5' : '#f3f4f6'
                    }}>
                        <span className={`text-sm font-bold ${isEnabled ? 'text-green-700' : 'text-gray-600'}`}>
                            {isEnabled ? '✓ Đã bật bởi Admin' : '✗ Đã tắt bởi Admin'}
                        </span>
                    </div>
                </div>

                {!isEnabled && (
                    <div className="p-4 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-700 rounded-lg">
                        <p className="text-sm text-yellow-800 dark:text-yellow-200 font-semibold mb-2">
                            ⚠️ Google Drive đã bị tắt bởi quản trị viên hệ thống
                        </p>
                        <p className="text-xs text-yellow-700 dark:text-yellow-300">
                            Các tính năng tự động đồng bộ và chọn thư mục sẽ không khả dụng. 
                            Bạn sẽ cần nhập link thủ công khi bàn giao sản phẩm.
                            Liên hệ admin tổng để được bật lại tính năng này.
                        </p>
                    </div>
                )}

                {isConnected ? (
                    <div className="space-y-6">
                        <div className="flex items-center p-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-700 rounded-lg">
                            <CheckCircleIcon className="h-8 w-8 text-green-500 mr-4" />
                            <div>
                                <p className="font-semibold text-green-800 dark:text-green-300">Đã kết nối</p>
                                <p className="text-sm text-app-secondary">Tài khoản: <span className="font-mono">{info.accountEmail}</span></p>
                            </div>
                        </div>
                        <EditableField
                            label="ID Thư mục gốc ('Anh khach hang')"
                            initialValue={info.rootFolderId}
                            onSave={handleSaveEditableId}
                            placeholder="Nhập ID thư mục"
                        />
                        <div className="flex justify-end pt-4">
                            <button
                                type="button"
                                onClick={handleDisconnect}
                                className="font-bold py-2 px-4 rounded-lg shadow-md transition-colors bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-300 hover:bg-red-200 dark:hover:bg-red-800/50"
                            >
                                Ngắt kết nối
                            </button>
                        </div>
                    </div>
                ) : (
                    <div className="text-center p-6 border-2 border-dashed border-app rounded-lg">
                         <GoogleDriveIcon className="h-16 w-16 text-gray-400 mx-auto" />
                         <p className="mt-4 text-app-primary font-semibold">Chưa kết nối với Google Drive</p>
                         <p className="mt-2 text-sm text-app-secondary">
                            Hãy kết nối để kích hoạt tính năng tự động tìm kiếm và gán link thư mục cho hợp đồng.
                         </p>
                         <button
                            type="button"
                            onClick={handleConnect}
                            disabled={isScanning}
                            className="mt-6 flex items-center justify-center w-full max-w-xs mx-auto font-bold py-2.5 px-4 rounded-lg shadow-md transition-colors bg-[var(--color-accent-600)] hover:bg-[var(--color-accent-700)] text-white disabled:bg-gray-400 disabled:cursor-wait"
                        >
                            {isScanning ? (
                                <>
                                    <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                    </svg>
                                    Đang tìm kiếm...
                                </>
                            ) : 'Kết nối và Quét tự động'}
                         </button>
                         {scanError && (
                            <div className="mt-6 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-700 rounded-lg text-left space-y-4">
                                <div className="flex items-start">
                                    <ExclamationTriangleIcon className="h-5 w-5 text-red-500 mr-3 mt-0.5" />
                                    <p className="text-sm text-red-700 dark:text-red-200">{scanError}</p>
                                </div>
                                 <div className="flex items-end gap-2">
                                    <InputField 
                                        label="ID Thư mục gốc thủ công"
                                        value={manualRootId}
                                        onChange={e => setManualRootId(e.target.value)}
                                        placeholder="Dán ID thư mục vào đây"
                                    />
                                    <button
                                        type="button"
                                        onClick={handleSaveManualId}
                                        className="h-9 whitespace-nowrap font-bold py-2 px-4 rounded-lg shadow-sm transition-colors bg-app-card border border-app hover:bg-app-hover"
                                    >
                                        Lưu ID
                                    </button>
                                </div>
                            </div>
                         )}
                    </div>
                )}
            </div>
        </div>
    );
};

export default GoogleDriveSettings;