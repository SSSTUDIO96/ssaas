
import React, { useState, useEffect } from 'react';
import { StudioInfo } from '../../../types';
import InputField from './InputField';
import SmartSearchSelect from '../../../components/SmartSearchSelect';
import { VIETNAM_BANKS } from '../../../constants';
import { CurrencyDollarIcon } from '../../contracts/components/shared/Icons';

interface StudioInfoSettingsProps {
    info: StudioInfo;
    setInfo: React.Dispatch<React.SetStateAction<StudioInfo>>;
}

const StudioInfoSettings: React.FC<StudioInfoSettingsProps> = ({ info, setInfo }) => {
    const [localInfo, setLocalInfo] = useState<StudioInfo>(info);
    const [originalInfo, setOriginalInfo] = useState<StudioInfo>(info);
    const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved'>('idle');

    useEffect(() => {
        setLocalInfo(info);
        setOriginalInfo(info);
    }, [info]);

    const handleFieldChange = (e: React.ChangeEvent<HTMLInputElement>, field: keyof StudioInfo) => {
        setLocalInfo(prev => ({ ...prev, [field]: e.target.value }));
        if (saveState === 'saved') {
            setSaveState('idle');
        }
    };
    
    const handleBankInfoChange = (field: 'bankName' | 'accountNumber' | 'accountHolder', value: string) => {
        setLocalInfo(prev => ({
            ...prev,
            bankAccount: {
                ...(prev.bankAccount || { bankName: '', accountNumber: '', accountHolder: '' }),
                [field]: value
            }
        }));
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

    const smartSelectClass = "block w-full rounded-md border-app bg-app-card shadow-sm focus:border-[var(--color-accent-500)] focus:ring-[var(--color-accent-500)] sm:text-sm p-2 text-app-primary";

    return (
        <div className="bg-app-card shadow-md rounded-lg p-8">
            <div className="space-y-6">
                <h3 className="text-xl font-semibold text-app-primary">Thông tin Studio</h3>
                <InputField label="Tên Studio" value={localInfo.name} onChange={(e) => handleFieldChange(e, 'name')} />
                <InputField label="Mã Số Thuế" value={localInfo.taxCode || ''} onChange={(e) => handleFieldChange(e, 'taxCode')} placeholder="Nhập MST hộ kinh doanh/công ty..." />
                <InputField label="Địa chỉ" value={localInfo.address} onChange={(e) => handleFieldChange(e, 'address')} />
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <InputField label="Số điện thoại" type="tel" value={localInfo.phone} onChange={(e) => handleFieldChange(e, 'phone')} />
                    <InputField label="Email" type="email" value={localInfo.email} onChange={(e) => handleFieldChange(e, 'email')} />
                </div>
                <InputField label="Link Google Map" value={localInfo.googleMapLink || ''} onChange={(e) => handleFieldChange(e, 'googleMapLink')} placeholder="https://maps.app.goo.gl/..." />

                <div className="border-t border-app pt-4 mt-4">
                    <h4 className="text-lg font-semibold text-app-primary mb-4">Mạng xã hội</h4>
                    <div className="space-y-4">
                        <InputField label="Link Facebook" value={localInfo.facebookLink || ''} onChange={(e) => handleFieldChange(e, 'facebookLink')} placeholder="https://facebook.com/..." />
                        <InputField label="Link Instagram" value={localInfo.instagramLink || ''} onChange={(e) => handleFieldChange(e, 'instagramLink')} placeholder="https://instagram.com/..." />
                        <InputField label="Link Tiktok" value={localInfo.tiktokLink || ''} onChange={(e) => handleFieldChange(e, 'tiktokLink')} placeholder="https://tiktok.com/@..." />
                        <InputField label="Link Zalo" value={localInfo.zaloLink || ''} onChange={(e) => handleFieldChange(e, 'zaloLink')} placeholder="https://zalo.me/..." />
                    </div>
                </div>

                <div className="border-t border-app pt-4 mt-4">
                     <h4 className="text-lg font-semibold text-app-primary mb-4 flex items-center gap-2">
                        <CurrencyDollarIcon className="h-5 w-5 text-green-600"/>
                        Thông tin Tài khoản Ngân hàng (Nhận thanh toán từ khách)
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-gray-50 dark:bg-gray-900/50 p-4 rounded-lg border border-gray-200 dark:border-gray-700">
                        <div>
                            <label className="block text-sm font-medium text-app-secondary mb-1">Ngân hàng</label>
                            <SmartSearchSelect
                                value={localInfo.bankAccount?.bankName || ''}
                                onChange={(val) => handleBankInfoChange('bankName', val)}
                                options={[{ value: '', label: '-- Chọn ngân hàng --' }, ...VIETNAM_BANKS]}
                                placeholder="Chọn ngân hàng..."
                                className={smartSelectClass}
                            />
                        </div>
                         <div>
                             <InputField 
                                label="Số Tài khoản" 
                                value={localInfo.bankAccount?.accountNumber || ''} 
                                onChange={(e) => handleBankInfoChange('accountNumber', e.target.value)} 
                                placeholder="Số TK..."
                            />
                        </div>
                         <div className="md:col-span-2">
                             <InputField 
                                label="Chủ Tài khoản (Không dấu)" 
                                value={localInfo.bankAccount?.accountHolder || ''} 
                                onChange={(e) => handleBankInfoChange('accountHolder', e.target.value.toUpperCase())} 
                                placeholder="NGUYEN VAN A"
                            />
                        </div>
                    </div>
                     <p className="text-xs text-app-secondary mt-2 italic">* Thông tin này sẽ được dùng để tự động tạo mã QR khi khách thanh toán chuyển khoản.</p>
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

export default StudioInfoSettings;
