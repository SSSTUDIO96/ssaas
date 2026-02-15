
import React, { useState, useEffect } from 'react';
import { SurchargeRates } from '../../../types';
import CurrencyInput from '../../../components/CurrencyInput';

interface SurchargeSettingsProps {
    rates: SurchargeRates;
    setRates: React.Dispatch<React.SetStateAction<SurchargeRates>>;
}

const SurchargeSettings: React.FC<SurchargeSettingsProps> = ({ rates, setRates }) => {
    const [localRates, setLocalRates] = useState<SurchargeRates>(rates);
    const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved'>('idle');

    useEffect(() => {
        setLocalRates(rates);
    }, [rates]);

    const handleChange = (path: string, value: number) => {
        setLocalRates(prev => {
            const newRates = JSON.parse(JSON.stringify(prev));
            const keys = path.split('.');
            let current = newRates;
            for (let i = 0; i < keys.length - 1; i++) {
                current = current[keys[i]];
            }
            current[keys[keys.length - 1]] = value;
            return newRates;
        });
        if (saveState === 'saved') setSaveState('idle');
    };

    const handleSave = () => {
        setSaveState('saving');
        setTimeout(() => {
            setRates(localRates);
            setSaveState('saved');
        }, 500);
    };

    const hasChanges = JSON.stringify(localRates) !== JSON.stringify(rates);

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

    const inputClass = "block w-full rounded-md border-app bg-app-card shadow-sm focus:border-[var(--color-accent-500)] focus:ring-[var(--color-accent-500)] sm:text-sm p-2 text-app-primary";
    const labelClass = "block text-sm font-medium text-app-secondary mb-1";
    const sectionClass = "bg-gray-50 dark:bg-gray-900/30 p-4 rounded-lg border border-gray-200 dark:border-gray-700";

    return (
        <div className="bg-app-card shadow-md rounded-lg p-8 space-y-8">
            <div>
                <h3 className="text-xl font-bold text-app-primary border-b border-app pb-2 mb-4">Cấu hình Phụ phí Phát sinh</h3>
                <p className="text-sm text-app-secondary bg-blue-50 dark:bg-blue-900/20 p-3 rounded border border-blue-200 dark:border-blue-800">
                    ℹ️ <strong>Lưu ý quan trọng:</strong> Các thay đổi tại đây sẽ áp dụng cho các hợp đồng <strong>MỚI</strong> được tạo sau thời điểm lưu. Các hợp đồng cũ đã tạo sẽ giữ nguyên mức giá cũ để đảm bảo tính lịch sử.
                </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {/* Makeup Section */}
                <div className={sectionClass}>
                    <h4 className="font-semibold text-rose-600 dark:text-rose-400 mb-4 flex items-center gap-2">
                        <span className="p-1 bg-rose-100 rounded">💄</span> Makeup & Di chuyển
                    </h4>
                    <div className="space-y-4">
                        <div>
                            <label className={labelClass}>Phí di chuyển Makeup (VND/km)</label>
                            <CurrencyInput 
                                value={String(localRates.makeup.travelFeePerKm)} 
                                onChange={(val) => handleChange('makeup.travelFeePerKm', Number(val))} 
                                className={inputClass}
                            />
                            <p className="text-xs text-gray-500 mt-1">Áp dụng khi vượt quá khoảng cách hỗ trợ tối đa.</p>
                        </div>
                    </div>
                </div>

                {/* Photo Section */}
                <div className={sectionClass}>
                    <h4 className="font-semibold text-blue-600 dark:text-blue-400 mb-4 flex items-center gap-2">
                        <span className="p-1 bg-blue-100 rounded">📸</span> Chụp ảnh & Sự kiện
                    </h4>
                    <div className="space-y-4">
                        <div>
                            <label className={labelClass}>Chụp thêm ngày Ăn hỏi (VND)</label>
                            <CurrencyInput 
                                value={String(localRates.photo.engagementExtra)} 
                                onChange={(val) => handleChange('photo.engagementExtra', Number(val))} 
                                className={inputClass}
                            />
                        </div>
                         <div>
                            <label className={labelClass}>Chụp thêm ngày Cưới (VND)</label>
                            <CurrencyInput 
                                value={String(localRates.photo.weddingExtra)} 
                                onChange={(val) => handleChange('photo.weddingExtra', Number(val))} 
                                className={inputClass}
                            />
                        </div>
                        <div>
                            <label className={labelClass}>Chụp Cưới & Ăn hỏi cùng ngày (VND)</label>
                            <CurrencyInput 
                                value={String(localRates.photo.combinedExtra)} 
                                onChange={(val) => handleChange('photo.combinedExtra', Number(val))} 
                                className={inputClass}
                            />
                        </div>
                         <div>
                            <label className={labelClass}>Phụ phí di chuyển Chụp ảnh (VND)</label>
                            <CurrencyInput 
                                value={String(localRates.photo.travelSurcharge)} 
                                onChange={(val) => handleChange('photo.travelSurcharge', Number(val))} 
                                className={inputClass}
                            />
                            <p className="text-xs text-gray-500 mt-1">Áp dụng cho quãng đường {'>'} 40km.</p>
                        </div>
                    </div>
                </div>
                
                 {/* Editing Section */}
                 <div className={sectionClass}>
                    <h4 className="font-semibold text-purple-600 dark:text-purple-400 mb-4 flex items-center gap-2">
                        <span className="p-1 bg-purple-100 rounded">✨</span> Hậu kỳ & Chỉnh sửa
                    </h4>
                    <div className="space-y-4">
                        <div>
                            <label className={labelClass}>Phí sửa ảnh thêm (VND/ảnh)</label>
                            <CurrencyInput 
                                value={String(localRates.edit.extraPerPhoto)} 
                                onChange={(val) => handleChange('edit.extraPerPhoto', Number(val))} 
                                className={inputClass}
                            />
                             <p className="text-xs text-gray-500 mt-1">Giá mặc định cho hầu hết các gói.</p>
                        </div>
                    </div>
                </div>
            </div>

            <div className="flex justify-end pt-4 border-t border-app">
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

export default SurchargeSettings;
