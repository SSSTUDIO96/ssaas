import React, { useState, useEffect } from 'react';
import InputField from './InputField';

interface ZaloApiInfo {
    appId: string;
    secretKey: string;
    oaId: string;
}

interface ZaloApiSettingsProps {
    info: ZaloApiInfo;
    setInfo: React.Dispatch<React.SetStateAction<ZaloApiInfo>>;
}

const ZaloApiSettings: React.FC<ZaloApiSettingsProps> = ({ info, setInfo }) => {
    const [localInfo, setLocalInfo] = useState<ZaloApiInfo>(info);
    const [originalInfo, setOriginalInfo] = useState<ZaloApiInfo>(info);
    const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved'>('idle');

    useEffect(() => {
        setLocalInfo(info);
        setOriginalInfo(info);
    }, [info]);

    const handleFieldChange = (e: React.ChangeEvent<HTMLInputElement>, field: keyof ZaloApiInfo) => {
        setLocalInfo(prev => ({ ...prev, [field]: e.target.value }));
        if (saveState === 'saved') {
            setSaveState('idle');
        }
    };
    
    const handleSave = () => {
        setSaveState('saving');
        setTimeout(() => { // Simulate API call
            setInfo(localInfo);
            setOriginalInfo(localInfo); // Update the baseline for future comparisons
            setSaveState('saved');
        }, 500);
    };

    const hasChanges = JSON.stringify(localInfo) !== JSON.stringify(originalInfo);

    const getButtonContent = () => {
        switch (saveState) {
            case 'saving': return 'Đang lưu...';
            case 'saved': return (
                <>
                    <svg className="w-5 h-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" /></svg>
                    Đã lưu!
                </>
            );
            default: return 'Lưu thay đổi';
        }
    };

    return (
        <div className="bg-app-card shadow-md rounded-lg p-8">
            <div className="space-y-6">
                <h3 className="text-xl font-semibold text-app-primary">Cài đặt Zalo API</h3>
                <p className="text-sm text-app-secondary">
                    Tích hợp Zalo API để gửi thông báo, chăm sóc khách hàng và các tính năng tự động khác.
                </p>
                <InputField label="App ID" value={localInfo.appId} onChange={(e) => handleFieldChange(e, 'appId')} placeholder="Nhập App ID của ứng dụng Zalo" />
                <InputField label="Secret Key" type="password" value={localInfo.secretKey} onChange={(e) => handleFieldChange(e, 'secretKey')} placeholder="Nhập Secret Key" />
                <InputField label="Official Account ID" value={localInfo.oaId} onChange={(e) => handleFieldChange(e, 'oaId')} placeholder="Nhập ID của Official Account" />
                
                <div className="flex justify-end pt-4">
                     <button
                        type="button"
                        onClick={handleSave}
                        disabled={!hasChanges || saveState === 'saving'}
                        className={`flex items-center justify-center font-bold py-2 px-4 rounded-lg shadow-md transition-all duration-300 w-36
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
        </div>
    );
};

export default ZaloApiSettings;