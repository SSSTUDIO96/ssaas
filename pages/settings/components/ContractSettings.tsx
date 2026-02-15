
import React, { useState, useEffect } from 'react';
import { ContractConfig } from '../../../types';
import { PencilIcon, ExclamationTriangleIcon } from '../../contracts/components/shared/Icons';

interface ContractSettingsProps {
    config: ContractConfig;
    setConfig: React.Dispatch<React.SetStateAction<ContractConfig>>;
}

const ContractSettings: React.FC<ContractSettingsProps> = ({ config, setConfig }) => {
    const [localConfig, setLocalConfig] = useState<ContractConfig>(config);
    const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved'>('idle');

    useEffect(() => {
        setLocalConfig(config);
    }, [config]);

    const handleChange = (field: keyof ContractConfig, value: string) => {
        setLocalConfig(prev => ({ ...prev, [field]: value }));
        if (saveState === 'saved') setSaveState('idle');
    };

    const handleSave = () => {
        setSaveState('saving');
        setTimeout(() => {
            setConfig(localConfig);
            setSaveState('saved');
        }, 500);
    };

    const inputClass = "block w-full rounded-md border-app bg-app-card shadow-sm focus:border-[var(--color-accent-500)] focus:ring-[var(--color-accent-500)] sm:text-sm p-2 text-app-primary";
    const labelClass = "block text-sm font-medium text-app-secondary mb-1";

    return (
        <div className="bg-app-card shadow-md rounded-lg p-8">
            <h3 className="text-xl font-bold text-app-primary border-b border-app pb-2 mb-6">Cấu hình Nội dung Hợp đồng</h3>
            
            {/* Info Alert */}
            <div className="mb-6 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800 flex items-start gap-3">
                <ExclamationTriangleIcon className="h-5 w-5 text-blue-600 shrink-0 mt-0.5" />
                <div className="text-sm text-blue-800 dark:text-blue-200">
                    <strong>Lưu ý:</strong> Các thông tin chung của Bên A (Tên Studio, Địa chỉ, Số điện thoại, Email) sẽ được lấy tự động từ mục <strong>"Thông tin Studio"</strong>. <br/>
                    Tại đây bạn chỉ cần cấu hình các thông tin bổ sung bên dưới.
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                <div className="md:col-span-2">
                    <label className={labelClass}>Slogan (Hiển thị dưới tên Studio trên HĐ)</label>
                    <input type="text" value={localConfig.slogan} onChange={e => handleChange('slogan', e.target.value)} className={inputClass} placeholder="Sự lựa chọn hàng đầu..." />
                </div>
                <div>
                    <label className={labelClass}>Họ tên Người đại diện (Bên A)</label>
                    <input type="text" value={localConfig.representative} onChange={e => handleChange('representative', e.target.value)} className={inputClass} placeholder="VD: Nguyễn Văn A" />
                </div>
                 <div>
                    <label className={labelClass}>Chức vụ</label>
                    <input type="text" value={localConfig.representativeRole} onChange={e => handleChange('representativeRole', e.target.value)} className={inputClass} placeholder="VD: Quản lý" />
                </div>
            </div>

            <div className="border-t border-app pt-4">
                <label className={labelClass}>IV. ĐIỀU KHOẢN CHUNG (Hiển thị cuối HĐ)</label>
                <textarea 
                    rows={12} 
                    value={localConfig.terms} 
                    onChange={e => handleChange('terms', e.target.value)} 
                    className={inputClass} 
                    placeholder="Nhập các điều khoản..." 
                />
            </div>

            <div className="flex justify-end pt-6 border-t border-app mt-6">
                 <button
                    type="button"
                    onClick={handleSave}
                    disabled={saveState === 'saving'}
                    className={`flex items-center justify-center font-bold py-2 px-6 rounded-lg shadow-md transition-all duration-300 w-40
                        ${saveState === 'saving'
                            ? 'bg-gray-400 dark:bg-gray-600 text-white cursor-not-allowed'
                            : saveState === 'saved'
                            ? 'bg-green-600 text-white'
                            : 'bg-[var(--color-accent-600)] hover:bg-[var(--color-accent-700)] text-white'
                        }`}
                >
                    {saveState === 'saving' ? 'Đang lưu...' : saveState === 'saved' ? 'Đã lưu!' : 'Lưu Cấu hình'}
                </button>
            </div>
        </div>
    );
};

export default ContractSettings;
