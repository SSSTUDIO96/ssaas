
import React, { useState, useEffect } from 'react';
import InputField from './InputField';
import { EyeIcon, EyeSlashIcon } from '../../contracts/components/shared/Icons';

interface AccountInfo {
    username: string;
    password?: string;
}

interface AccountSettingsProps {
    info: AccountInfo;
    setInfo: React.Dispatch<React.SetStateAction<AccountInfo>>;
}

const AccountSettings: React.FC<AccountSettingsProps> = ({ info, setInfo }) => {
    const [localInfo, setLocalInfo] = useState<AccountInfo>({ username: info.username, password: '' });
    const [originalInfo, setOriginalInfo] = useState<AccountInfo>(info);
    const [showPassword, setShowPassword] = useState(false);
    const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved'>('idle');

    useEffect(() => {
        setOriginalInfo(info);
        setLocalInfo({ username: info.username, password: '' });
    }, [info]);

    const handleFieldChange = (e: React.ChangeEvent<HTMLInputElement>, field: keyof AccountInfo) => {
        setLocalInfo(prev => ({ ...prev, [field]: e.target.value }));
        if (saveState === 'saved') {
            setSaveState('idle');
        }
    };

    const handleSave = () => {
        setSaveState('saving');
        setTimeout(() => {
            const newPersistedInfo = { ...info, username: localInfo.username };
            setInfo(newPersistedInfo);
            setOriginalInfo(newPersistedInfo);
            setLocalInfo(prev => ({...prev, password: ''}));
            setSaveState('saved');
        }, 500);
    };

    const hasChanges = localInfo.username !== originalInfo.username || !!(localInfo.password && localInfo.password.length > 0);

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
                <h3 className="text-xl font-semibold text-app-primary">Cài đặt tài khoản</h3>
                <InputField label="Tên người dùng" value={localInfo.username} onChange={(e) => handleFieldChange(e, 'username')} />
                
                <div>
                    <label className="block text-sm font-medium text-app-secondary mb-1">Đổi mật khẩu</label>
                    <div className="relative">
                        <input 
                            type={showPassword ? "text" : "password"}
                            value={localInfo.password || ''} 
                            onChange={(e) => handleFieldChange(e, 'password')}
                            className="block w-full rounded-md border-app bg-app-card shadow-sm focus:border-[var(--color-accent-500)] focus:ring-[var(--color-accent-500)] sm:text-sm p-2 text-app-primary pr-12"
                            placeholder="Nhập mật khẩu mới để thay đổi" 
                            autoComplete="new-password"
                        />
                         <button 
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600 transition-colors"
                        >
                            {showPassword ? <EyeSlashIcon className="h-6 w-6" /> : <EyeIcon className="h-6 w-6" />}
                        </button>
                    </div>
                </div>
                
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

export default AccountSettings;
