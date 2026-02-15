
import React, { useState, useEffect, useMemo } from 'react';
import { GoogleDriveInfo, ZaloApiInfo, GeminiApiInfo, GoogleMapsApiInfo, NASStorageInfo } from '../../../types';
import { EyeIcon, EyeSlashIcon } from '../../contracts/components/shared/Icons';
import { useAuth } from '../../../contexts/AuthContext';

interface ApiSettingsProps {
    googleDriveInfo: GoogleDriveInfo;
    setGoogleDriveInfo: React.Dispatch<React.SetStateAction<GoogleDriveInfo>>;
    zaloApiInfo: ZaloApiInfo;
    setZaloApiInfo: React.Dispatch<React.SetStateAction<ZaloApiInfo>>;
    geminiApiInfo?: GeminiApiInfo;
    setGeminiApiInfo?: React.Dispatch<React.SetStateAction<GeminiApiInfo>>;
    googleMapsApiInfo?: GoogleMapsApiInfo;
    setGoogleMapsApiInfo?: React.Dispatch<React.SetStateAction<GoogleMapsApiInfo>>;
    nasStorageInfo?: NASStorageInfo;
    setNasStorageInfo?: React.Dispatch<React.SetStateAction<NASStorageInfo>>;
}

const ExternalLinkIcon = (props: React.SVGProps<SVGSVGElement>) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 6H5.25A2.25 2.25 0 0 0 3 8.25v10.5A2.25 2.25 0 0 0 5.25 21h10.5A2.25 2.25 0 0 0 18 18.75V10.5m-10.5 6L21 3m0 0h-5.25M21 3v5.25" />
    </svg>
);

const MaskedInput: React.FC<{
    label: string;
    value: string;
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
    placeholder?: string;
    showToggle?: boolean;
}> = ({ label, value, onChange, placeholder, showToggle = true }) => {
    const [isVisible, setIsVisible] = useState(false);

    return (
        <div className="mb-4">
            <label className="block text-sm font-medium text-app-secondary mb-1">{label}</label>
            <div className="relative">
                <input
                    type={isVisible || !showToggle ? 'text' : 'password'}
                    value={value}
                    onChange={onChange}
                    placeholder={placeholder}
                    className="block w-full rounded-md border-app bg-app-card shadow-sm focus:border-[var(--color-accent-500)] focus:ring-[var(--color-accent-500)] sm:text-sm p-2 text-app-primary pr-10"
                    autoComplete="off"
                />
                {showToggle && (
                    <button
                        type="button"
                        onClick={() => setIsVisible(!isVisible)}
                        className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600"
                    >
                        {isVisible ? <EyeSlashIcon className="h-5 w-5" /> : <EyeIcon className="h-5 w-5" />}
                    </button>
                )}
            </div>
        </div>
    );
};

const QuickSetupButton: React.FC<{ url: string; label: string }> = ({ url, label }) => (
    <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center gap-1 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 px-3 py-1.5 rounded-full shadow-sm transition-colors ml-auto"
        title="Mở trang quản lý để lấy mã"
    >
        <span>{label}</span>
        <ExternalLinkIcon className="h-3 w-3" />
    </a>
);

const ApiSettings: React.FC<ApiSettingsProps> = ({
    googleDriveInfo, setGoogleDriveInfo,
    zaloApiInfo, setZaloApiInfo,
    geminiApiInfo, setGeminiApiInfo,
    googleMapsApiInfo, setGoogleMapsApiInfo,
    nasStorageInfo, setNasStorageInfo
}) => {
    const { user } = useAuth();
    const [localDrive, setLocalDrive] = useState<GoogleDriveInfo>(googleDriveInfo);
    const [localZalo, setLocalZalo] = useState<ZaloApiInfo>(zaloApiInfo);
    const [localGemini, setLocalGemini] = useState<GeminiApiInfo>(geminiApiInfo || { apiKey: '' });
    const [localMaps, setLocalMaps] = useState<GoogleMapsApiInfo>(googleMapsApiInfo || { apiKey: '' });
    const [localNAS, setLocalNAS] = useState<NASStorageInfo>(nasStorageInfo || { enabled: false, serverAddress: '', sharedFolder: '', port: 445, protocol: 'SMB', username: '', password: '', autoSync: false, syncFolder: '' });

    const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved'>('idle');

    // Service Account key validation
    const saKeyValid = useMemo(() => {
        if (!localDrive.serviceAccountKey) return false;
        try {
            const k = JSON.parse(localDrive.serviceAccountKey);
            return !!(k && k.client_email && k.private_key);
        } catch (e) { return false; }
    }, [localDrive.serviceAccountKey]);

    const saKeyEmail = useMemo(() => {
        if (!localDrive.serviceAccountKey) return '';
        try { return JSON.parse(localDrive.serviceAccountKey).client_email || ''; }
        catch (e) { return ''; }
    }, [localDrive.serviceAccountKey]);

    const isAllowed = user?.title === 'Giám Đốc' || user?.account?.username === 'ADM';

    useEffect(() => {
        setLocalDrive(googleDriveInfo);
        setLocalZalo(zaloApiInfo);
        if (geminiApiInfo) setLocalGemini(geminiApiInfo);
        if (googleMapsApiInfo) setLocalMaps(googleMapsApiInfo);
        if (nasStorageInfo) setLocalNAS(nasStorageInfo);
    }, [googleDriveInfo, zaloApiInfo, geminiApiInfo, googleMapsApiInfo, nasStorageInfo]);

    if (!isAllowed) {
        return (
            <div className="bg-app-card shadow-md rounded-lg p-8 text-center">
                <h3 className="text-xl font-bold text-red-600 mb-2">Truy cập bị từ chối</h3>
                <p className="text-app-secondary">Bạn không có quyền truy cập vào cài đặt API.</p>
            </div>
        );
    }

    const handleDriveChange = (field: keyof GoogleDriveInfo, value: string) => {
        setLocalDrive(prev => ({ ...prev, [field]: value }));
        if (saveState === 'saved') setSaveState('idle');
    };

    const handleZaloChange = (field: keyof ZaloApiInfo, value: string) => {
        setLocalZalo(prev => ({ ...prev, [field]: value }));
        if (saveState === 'saved') setSaveState('idle');
    };

    const handleGeminiChange = (field: keyof GeminiApiInfo, value: string) => {
        setLocalGemini(prev => ({ ...prev, [field]: value }));
        if (saveState === 'saved') setSaveState('idle');
    };

    const handleMapsChange = (field: keyof GoogleMapsApiInfo, value: string) => {
        setLocalMaps(prev => ({ ...prev, [field]: value }));
        if (saveState === 'saved') setSaveState('idle');
    };

    const handleSave = () => {
        setSaveState('saving');
        setTimeout(() => {
            setGoogleDriveInfo(localDrive);
            setZaloApiInfo(localZalo);
            if (setGeminiApiInfo) setGeminiApiInfo(localGemini);
            if (setGoogleMapsApiInfo) setGoogleMapsApiInfo(localMaps);
            if (setNasStorageInfo) setNasStorageInfo(localNAS);
            setSaveState('saved');
        }, 600);
    };

    const hasChanges = JSON.stringify(localDrive) !== JSON.stringify(googleDriveInfo) ||
        JSON.stringify(localZalo) !== JSON.stringify(zaloApiInfo) ||
        (geminiApiInfo && JSON.stringify(localGemini) !== JSON.stringify(geminiApiInfo)) ||
        (googleMapsApiInfo && JSON.stringify(localMaps) !== JSON.stringify(googleMapsApiInfo)) ||
        (nasStorageInfo && JSON.stringify(localNAS) !== JSON.stringify(nasStorageInfo));

    const getButtonContent = () => {
        switch (saveState) {
            case 'saving': return 'Đang lưu...';
            case 'saved': return (
                <>
                    <svg className="w-5 h-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" /></svg>
                    Đã lưu!
                </>
            );
            default: return 'Lưu Cấu hình';
        }
    };

    return (
        <div className="bg-app-card shadow-md rounded-lg p-8">
            <h3 className="text-2xl font-bold text-app-primary mb-6 border-b border-app pb-4">Cấu hình API & Key</h3>
            <p className="text-sm text-app-secondary mb-8 italic bg-yellow-50 dark:bg-yellow-900/20 p-3 rounded-md border border-yellow-200 dark:border-yellow-800">
                ⚠️ Các thông tin dưới đây là dữ liệu nhạy cảm. Vui lòng bảo mật và không chia sẻ cho người không có thẩm quyền.
                <br />
                Bấm nút <strong>"Lấy mã ngay"</strong> để chuyển đến trang quản lý của nhà cung cấp.
            </p>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
                {/* Google Drive Section */}
                <div>
                    <div className="flex items-center gap-2 mb-4">
                        <svg className="w-6 h-6 text-green-600" viewBox="0 0 24 24" fill="currentColor"><path d="M19.33 8.12 16.2 2.44 7.6 2.5 10.73 8.1 12 8.11l8.33.01zM7.52 14.88 4.39 20.56 12.98 20.5 16.11 14.9zM11.95 9.47 8.78 3.84 5.6 9.49l3.15 5.43 3.2-5.45zM20.65 10.31h-8.28l-3.18 5.45h8.24l3.22-5.45z" /></svg>
                        <h4 className="text-lg font-semibold text-app-primary">Google Drive API</h4>
                        <QuickSetupButton url="https://console.cloud.google.com/apis/credentials" label="Lấy mã ngay" />
                    </div>
                    <div className="space-y-4">
                        <div>
                            <MaskedInput
                                label="Tài khoản Email (Service Account)"
                                value={localDrive.accountEmail}
                                onChange={e => handleDriveChange('accountEmail', e.target.value)}
                                placeholder="example@...gserviceaccount.com"
                                showToggle={false}
                            />
                            <MaskedInput
                                label="ID Thư mục gốc (Root Folder ID)"
                                value={localDrive.rootFolderId}
                                onChange={e => handleDriveChange('rootFolderId', e.target.value)}
                                placeholder="1aBcDeFg..."
                            />
                        </div>

                        {/* Integration Config */}
                        <div className="bg-gray-50 dark:bg-gray-800 p-4 rounded-md border border-gray-200 dark:border-gray-700">
                            <div className="flex items-center justify-between mb-4">
                                <div>
                                    <span className="font-medium text-app-primary block">Tích hợp Google Drive</span>
                                    <span className="text-xs text-gray-500">Cho phép: Tự động gán link ảnh & Xem ảnh trực tiếp</span>
                                </div>
                                <label className="relative inline-flex items-center cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={localDrive.integration?.enabled || false}
                                        onChange={(e) => setLocalDrive(prev => ({
                                            ...prev,
                                            integration: {
                                                ...(prev.integration || { apiKey: '', clientId: '' }),
                                                enabled: e.target.checked
                                            }
                                        }))}
                                        className="sr-only peer"
                                    />
                                    <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 dark:peer-focus:ring-blue-800 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-[var(--color-accent-600)]"></div>
                                </label>
                            </div>

                            {localDrive.integration?.enabled && (
                                <div className="space-y-4 animate-fade-in pt-2">
                                    <div className="flex items-center justify-between border-b pb-2 dark:border-gray-700">
                                        <div className="flex-1">
                                            <span className="text-sm font-medium text-app-primary block">Tự động tạo thư mục khi tạo HĐ</span>
                                            <span className="text-xs text-gray-500 block mt-0.5">Tạo cấu trúc Năm/Tháng/Ngày/[Tên HĐ] kèm thư mục con (Anh Goc, In,...)</span>
                                        </div>
                                        <label className="relative inline-flex items-center cursor-pointer">
                                            <input
                                                type="checkbox"
                                                checked={localDrive.integration?.autoCreateFolders || false}
                                                onChange={(e) => setLocalDrive(prev => ({
                                                    ...prev,
                                                    integration: {
                                                        ...prev.integration!,
                                                        autoCreateFolders: e.target.checked
                                                    }
                                                }))}
                                                className="sr-only peer"
                                            />
                                            <div className="w-9 h-5 bg-gray-200 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-blue-300 dark:peer-focus:ring-blue-800 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all dark:border-gray-600 peer-checked:bg-[var(--color-accent-600)]"></div>
                                        </label>
                                    </div>

                                    <MaskedInput
                                        label="API Key (Drive Read/Write)"
                                        value={localDrive.integration.apiKey}
                                        onChange={e => setLocalDrive(prev => ({ ...prev, integration: { ...prev.integration!, apiKey: e.target.value } }))}
                                        placeholder="AIzaSy..."
                                    />
                                    <MaskedInput
                                        label="Client ID (Web Application)"
                                        value={localDrive.integration.clientId}
                                        onChange={e => setLocalDrive(prev => ({ ...prev, integration: { ...prev.integration!, clientId: e.target.value } }))}
                                        placeholder="...apps.googleusercontent.com"
                                        showToggle={false}
                                    />

                                    {/* Service Account Key — Zero-popup auth */}
                                    <div className="border-t pt-3 mt-2 dark:border-gray-700">
                                        <div className="flex items-center gap-2 mb-2">
                                            <span className="text-sm font-medium text-app-primary">🔑 Service Account Key (JSON)</span>
                                            <span className="text-xs px-2 py-0.5 rounded-full bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400">
                                                Không popup
                                            </span>
                                            <QuickSetupButton url="https://console.cloud.google.com/iam-admin/serviceaccounts" label="Tạo mã" />
                                        </div>
                                        <p className="text-xs text-gray-500 mb-2">
                                            Paste nội dung file JSON key tại đây. Khi có Service Account, hệ thống tự tạo folder Drive mà không cần đăng nhập Gmail.
                                        </p>
                                        <textarea
                                            value={localDrive.serviceAccountKey || ''}
                                            onChange={e => setLocalDrive(prev => ({ ...prev, serviceAccountKey: e.target.value }))}
                                            placeholder='{"type": "service_account", "project_id": "...", "private_key_id": "...", ...}'
                                            rows={4}
                                            className={`w-full px-3 py-2 text-xs font-mono border rounded-md dark:bg-gray-700 dark:text-white resize-y ${localDrive.serviceAccountKey
                                                ? (saKeyValid ? 'border-green-400 dark:border-green-600' : 'border-red-400')
                                                : 'border-gray-300 dark:border-gray-600'
                                                }`}
                                        />
                                        {localDrive.serviceAccountKey && saKeyValid && (
                                            <p className="text-xs text-green-600 dark:text-green-400 mt-1">✅ Service Account: {saKeyEmail}</p>
                                        )}
                                        {localDrive.serviceAccountKey && !saKeyValid && (
                                            <p className="text-xs text-red-500 mt-1">❌ JSON không hợp lệ hoặc thiếu client_email</p>
                                        )}
                                    </div>

                                    {/* Raw Cleanup Days */}
                                    <div className="flex items-center justify-between border-t pt-3 mt-2 dark:border-gray-700">
                                        <div className="flex-1">
                                            <span className="text-sm font-medium text-app-primary block">Tự động xóa folder Raw</span>
                                            <span className="text-xs text-gray-500 block mt-0.5">Xóa Raw sau N ngày kể từ khi HĐ hoàn tất (0 = tắt)</span>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <input
                                                type="number"
                                                min={0}
                                                max={365}
                                                value={localDrive.integration?.rawCleanupDays ?? 60}
                                                onChange={(e) => setLocalDrive(prev => ({
                                                    ...prev,
                                                    integration: {
                                                        ...prev.integration!,
                                                        rawCleanupDays: parseInt(e.target.value) || 0
                                                    }
                                                }))}
                                                className="w-20 px-2 py-1.5 text-sm text-center border rounded-md dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                                            />
                                            <span className="text-sm text-gray-500">ngày</span>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Zalo API Section */}
                <div>
                    <div className="flex items-center gap-2 mb-4">
                        <svg className="w-6 h-6 text-blue-600" viewBox="0 0 448 512" fill="currentColor"><path d="M274.8 212.1a47.8 47.8 0 10-48.4-48.4 47.8 47.8 0 0048.4 48.4zm-48.4-64.4a16.6 16.6 0 11-16.6 16.6 16.6 16.6 0 0116.6-16.6zM448 248.2c0 137.4-111.8 248.2-249.2 248.2S0 385.6 0 248.2 100.8 0 238.2 0 448 110.8 448 248.2zM321.6 322.3v-49.5c0-10.8-8.7-19.5-19.5-19.5s-19.5 8.7-19.5 19.5v49.5c0 10.8 8.7 19.5 19.5 19.5s19.5-8.7 19.5-19.5zm-65-27.5h-52c-10.8 0-19.5 8.7-19.5 19.5s8.7 19.5 19.5 19.5h52c10.8 0 19.5-8.7 19.5-19.5s-8.7-19.5-19.5-19.5zm-119.2 0H85.3c-10.8 0-19.5 8.7-19.5 19.5s8.7 19.5 19.5 19.5h52c10.8 0 19.5-8.7 19.5-19.5s-8.7-19.5-19.5-19.5zM321.6 220.3c0-10.8-8.7-19.5-19.5-19.5s-19.5 8.7-19.5 19.5v22c0 10.8 8.7 19.5 19.5 19.5s19.5-8.7 19.5-19.5v-22z" /></svg>
                        <h4 className="text-lg font-semibold text-app-primary">Zalo OA API</h4>
                        <QuickSetupButton url="https://developers.zalo.me/" label="Lấy mã ngay" />
                    </div>
                    <div className="space-y-2">
                        <MaskedInput
                            label="App ID"
                            value={localZalo.appId}
                            onChange={e => handleZaloChange('appId', e.target.value)}
                        />
                        <MaskedInput
                            label="Secret Key"
                            value={localZalo.secretKey}
                            onChange={e => handleZaloChange('secretKey', e.target.value)}
                        />
                        <MaskedInput
                            label="Official Account ID"
                            value={localZalo.oaId}
                            onChange={e => handleZaloChange('oaId', e.target.value)}
                        />
                    </div>
                </div>

                {/* Gemini API Section */}
                <div>
                    <div className="flex items-center gap-2 mb-4">
                        <svg className="w-6 h-6 text-purple-600" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm-1-13h2v6h-2zm0 8h2v2h-2z" /></svg>
                        <h4 className="text-lg font-semibold text-app-primary">Google Gemini AI</h4>
                        <QuickSetupButton url="https://aistudio.google.com/app/apikey" label="Lấy mã ngay" />
                        <button
                            onClick={() => window.open('/?page=ai-simulator', '_blank')}
                            className="bg-purple-100 text-purple-700 hover:bg-purple-200 px-3 py-1 rounded-full text-xs font-bold transition-colors border border-purple-200 ml-auto"
                        >
                            🤖 Test AI Chat
                        </button>
                    </div>
                    <div className="space-y-2">
                        <MaskedInput
                            label="API Key"
                            value={localGemini.apiKey}
                            onChange={e => handleGeminiChange('apiKey', e.target.value)}
                            placeholder="AIzaSy..."
                        />
                    </div>
                </div>

                {/* Google Maps API Section */}
                <div>
                    <div className="flex items-center gap-2 mb-4">
                        <svg className="w-6 h-6 text-red-500" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z" /></svg>
                        <h4 className="text-lg font-semibold text-app-primary">Google Maps API</h4>
                        <QuickSetupButton url="https://console.cloud.google.com/google/maps-apis/credentials" label="Lấy mã ngay" />
                    </div>
                    <div className="space-y-2">
                        <MaskedInput
                            label="API Key (Places & Maps JS)"
                            value={localMaps.apiKey}
                            onChange={e => handleMapsChange('apiKey', e.target.value)}
                            placeholder="AIzaSy..."
                        />
                    </div>
                </div>

                {/* NAS Storage Section */}
                <div>
                    <div className="flex items-center gap-2 mb-4">
                        <svg className="w-6 h-6 text-orange-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M5.25 14.25h13.5m-13.5 0a3 3 0 01-3-3m3 3a3 3 0 100 6h13.5a3 3 0 100-6m-16.5-3a3 3 0 013-3h13.5a3 3 0 013 3m-19.5 0a4.5 4.5 0 01.9-2.7L5.737 5.1a3.375 3.375 0 012.7-1.35h7.126c1.062 0 2.062.5 2.7 1.35l2.587 3.45a4.5 4.5 0 01.9 2.7m0 0a3 3 0 01-3 3m0 3h.008v.008h-.008v-.008zm0-6h.008v.008h-.008v-.008z" />
                        </svg>
                        <h4 className="text-lg font-semibold text-app-primary">NAS / Lưu trữ Nội bộ</h4>
                    </div>
                    <div className="space-y-4">
                        {/* NAS Enable Toggle */}
                        <div className="bg-gray-50 dark:bg-gray-800 p-4 rounded-md border border-gray-200 dark:border-gray-700">
                            <div className="flex items-center justify-between mb-4">
                                <div>
                                    <span className="font-medium text-app-primary block">Tích hợp NAS Storage</span>
                                    <span className="text-xs text-gray-500">Cho phép lưu trữ và đồng bộ ảnh qua hệ thống NAS nội bộ</span>
                                </div>
                                <label className="relative inline-flex items-center cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={localNAS.enabled}
                                        onChange={(e) => setLocalNAS(prev => ({ ...prev, enabled: e.target.checked }))}
                                        className="sr-only peer"
                                    />
                                    <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-orange-300 dark:peer-focus:ring-orange-800 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-orange-500"></div>
                                </label>
                            </div>

                            {localNAS.enabled && (
                                <div className="space-y-4 animate-fade-in pt-2">
                                    {/* Auto Sync toggle */}
                                    <div className="flex items-center justify-between border-b pb-2 dark:border-gray-700">
                                        <div className="flex-1">
                                            <span className="text-sm font-medium text-app-primary block">Tự động đồng bộ ảnh</span>
                                            <span className="text-xs text-gray-500 block mt-0.5">Tự động upload/download ảnh giữa hệ thống và NAS</span>
                                        </div>
                                        <label className="relative inline-flex items-center cursor-pointer">
                                            <input
                                                type="checkbox"
                                                checked={localNAS.autoSync || false}
                                                onChange={(e) => setLocalNAS(prev => ({ ...prev, autoSync: e.target.checked }))}
                                                className="sr-only peer"
                                            />
                                            <div className="w-9 h-5 bg-gray-200 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-orange-300 dark:peer-focus:ring-orange-800 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all dark:border-gray-600 peer-checked:bg-orange-500"></div>
                                        </label>
                                    </div>

                                    <div className="grid grid-cols-2 gap-3">
                                        <MaskedInput
                                            label="Địa chỉ Server (IP / Hostname)"
                                            value={localNAS.serverAddress}
                                            onChange={e => setLocalNAS(prev => ({ ...prev, serverAddress: e.target.value }))}
                                            placeholder="192.168.1.100"
                                            showToggle={false}
                                        />
                                        <div className="mb-4">
                                            <label className="block text-sm font-medium text-app-secondary mb-1">Giao thức</label>
                                            <select
                                                value={localNAS.protocol}
                                                onChange={e => setLocalNAS(prev => ({ ...prev, protocol: e.target.value as 'SMB' | 'NFS' | 'WebDAV' }))}
                                                className="block w-full rounded-md border-app bg-app-card shadow-sm focus:border-[var(--color-accent-500)] focus:ring-[var(--color-accent-500)] sm:text-sm p-2 text-app-primary"
                                            >
                                                <option value="SMB">SMB (Windows/Synology)</option>
                                                <option value="NFS">NFS (Linux/QNAP)</option>
                                                <option value="WebDAV">WebDAV (HTTP)</option>
                                            </select>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-2 gap-3">
                                        <MaskedInput
                                            label="Port"
                                            value={String(localNAS.port || 445)}
                                            onChange={e => setLocalNAS(prev => ({ ...prev, port: Number(e.target.value) || 445 }))}
                                            placeholder="445"
                                            showToggle={false}
                                        />
                                        <MaskedInput
                                            label="Thư mục chia sẻ (Shared Folder)"
                                            value={localNAS.sharedFolder}
                                            onChange={e => setLocalNAS(prev => ({ ...prev, sharedFolder: e.target.value }))}
                                            placeholder="/Studio/Photos"
                                            showToggle={false}
                                        />
                                    </div>

                                    <div className="grid grid-cols-2 gap-3">
                                        <MaskedInput
                                            label="Tên đăng nhập"
                                            value={localNAS.username}
                                            onChange={e => setLocalNAS(prev => ({ ...prev, username: e.target.value }))}
                                            placeholder="admin"
                                            showToggle={false}
                                        />
                                        <MaskedInput
                                            label="Mật khẩu"
                                            value={localNAS.password}
                                            onChange={e => setLocalNAS(prev => ({ ...prev, password: e.target.value }))}
                                            placeholder="••••••••"
                                        />
                                    </div>

                                    <MaskedInput
                                        label="Thư mục đồng bộ mặc định"
                                        value={localNAS.syncFolder || ''}
                                        onChange={e => setLocalNAS(prev => ({ ...prev, syncFolder: e.target.value }))}
                                        placeholder="/Anh_Khach_Hang"
                                        showToggle={false}
                                    />
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            <div className="flex justify-end pt-8 mt-8 border-t border-app">
                <button
                    type="button"
                    onClick={handleSave}
                    disabled={!hasChanges || saveState === 'saving'}
                    className={`flex items-center justify-center font-bold py-3 px-6 rounded-lg shadow-md transition-all duration-300 w-40
                        ${!hasChanges || saveState === 'saving'
                            ? 'bg-gray-400 dark:bg-gray-600 text-white cursor-not-allowed'
                            : saveState === 'saved'
                                ? 'bg-green-600 text-white'
                                : 'bg-[var(--color-accent-600)] hover:bg-[var(--color-accent-700)] text-white'
                        }`}
                >
                    {getButtonContent()}
                </button>
            </div>
        </div>
    );
};

export default ApiSettings;
