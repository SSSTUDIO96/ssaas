




import React, { useState, useEffect } from 'react';
import { SurchargeRates, SingleService } from '../../../types';
import CurrencyInput from '../../../components/CurrencyInput';
import { initialSingleServices } from '../../../data/pricing/singleServices';
import { COMBO_CATEGORIES } from '../../../constants';

interface SurchargeSettingsProps {
    rates: SurchargeRates;
    setRates: React.Dispatch<React.SetStateAction<SurchargeRates>>;
}

const SurchargeSettings: React.FC<SurchargeSettingsProps> = ({ rates, setRates }) => {
    const [localRates, setLocalRates] = useState<SurchargeRates>(rates);
    const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved'>('idle');
    const [singleServices, setSingleServices] = useState<SingleService[]>([]);

    useEffect(() => {
        setLocalRates(rates);
    }, [rates]);

    useEffect(() => {
        try {
            const saved = localStorage.getItem('ss-pro-app-singleServices');
            if (saved) {
                setSingleServices(JSON.parse(saved));
            } else {
                setSingleServices(initialSingleServices);
            }
        } catch {
            setSingleServices(initialSingleServices);
        }
    }, []);

    const handleChange = (path: string, value: any) => {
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

    const handleSyncEditPrice = () => {
        // 1. Sync Default
        const editService = singleServices.find(s =>
            s.category === 'Sửa ảnh' && (
                s.name.toLowerCase().includes('sửa ảnh lẻ') ||
                s.name.toLowerCase().includes('chỉnh sửa')
            )
        );

        let updates = JSON.parse(JSON.stringify(localRates));
        let syncedCount = 0;

        if (editService) {
            updates.edit.extraPerPhoto = editService.price;
            updates.edit.extraPerPhotoSalary = editService.employeeSalary || 0;
            syncedCount++;
        }

        // 2. Sync Categories
        // Map ComboCategory to keyword in SingleService name
        const categoryKeywords: Record<string, string[]> = {
            'Baby': ['baby'],
            'Cưới Studio': ['cưới', 'couple', 'gia đình'],
            'Gia đình': ['cưới', 'couple', 'gia đình'],
            'Couple': ['cưới', 'couple', 'gia đình'],
            'Concept': ['concept', 'bầu', 'kỷ yếu', 'sn', 'sinh nhật'],
            'Bầu': ['concept', 'bầu', 'kỷ yếu', 'sn', 'sinh nhật'],
            'Sinh Nhật': ['concept', 'bầu', 'kỷ yếu', 'sn', 'sinh nhật'],
            'Kỷ yếu': ['concept', 'bầu', 'kỷ yếu', 'sn', 'sinh nhật'],
        };

        // Ensure byCategory exists
        if (!updates.edit.byCategory) updates.edit.byCategory = {};

        COMBO_CATEGORIES.forEach(cat => {
            const keywords = categoryKeywords[cat];
            if (keywords) {
                // Find a service that matches ANY of the keywords
                const matchService = singleServices.find(s =>
                    s.category === 'Sửa ảnh' &&
                    keywords.some(kw => s.name.toLowerCase().includes(kw))
                );

                if (matchService) {
                    updates.edit.byCategory[cat] = {
                        price: matchService.price,
                        salary: matchService.employeeSalary || 0
                    };
                    syncedCount++;
                }
            }
        });

        if (syncedCount > 0) {
            setLocalRates(updates);
            alert(`Đã đồng bộ thành công ${syncedCount} mục giá từ bảng Dịch vụ lẻ.`);
        } else {
            alert('Không tìm thấy dịch vụ phù hợp để đồng bộ.');
        }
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

            <div className="grid grid-cols-1 gap-8">
                {/* Makeup Section */}
                <div className={sectionClass}>
                    <h4 className="font-semibold text-rose-600 dark:text-rose-400 mb-4 flex items-center gap-2">
                        <span className="p-1 bg-rose-100 rounded">💄</span> Makeup & Di chuyển
                    </h4>

                    {/* Mode Selection */}
                    <div className="mb-6 p-4 bg-white dark:bg-gray-800 rounded-lg border border-rose-100 dark:border-rose-900/50">
                        <label className={labelClass}>Chế độ tính Phụ phí & Lương di chuyển</label>
                        <div className="flex gap-4 mt-2">
                            <label className={`flex items-center p-3 rounded-md border cursor-pointer transition-all ${localRates.makeup.calculationMode !== 'manual' ? 'bg-rose-50 border-rose-500 ring-1 ring-rose-500' : 'border-gray-200 hover:bg-gray-50'}`}>
                                <input
                                    type="radio"
                                    name="makeup_calc_mode"
                                    className="h-4 w-4 text-rose-600 focus:ring-rose-500"
                                    checked={localRates.makeup.calculationMode !== 'manual'}
                                    onChange={() => handleChange('makeup.calculationMode', 'km')}
                                />
                                <div className="ml-3">
                                    <span className="block text-sm font-medium text-gray-900 dark:text-gray-100">Tự động (Theo Km)</span>
                                    <span className="block text-xs text-gray-500">Nhập Km, tự tính tiền & lương</span>
                                </div>
                            </label>

                            <label className={`flex items-center p-3 rounded-md border cursor-pointer transition-all ${localRates.makeup.calculationMode === 'manual' ? 'bg-rose-50 border-rose-500 ring-1 ring-rose-500' : 'border-gray-200 hover:bg-gray-50'}`}>
                                <input
                                    type="radio"
                                    name="makeup_calc_mode"
                                    className="h-4 w-4 text-rose-600 focus:ring-rose-500"
                                    checked={localRates.makeup.calculationMode === 'manual'}
                                    onChange={() => handleChange('makeup.calculationMode', 'manual')}
                                />
                                <div className="ml-3">
                                    <span className="block text-sm font-medium text-gray-900 dark:text-gray-100">Thủ công</span>
                                    <span className="block text-xs text-gray-500">Nhập trực tiếp số tiền, không tính Km cho lương</span>
                                </div>
                            </label>
                        </div>
                    </div>

                    <div className={`grid grid-cols-1 md:grid-cols-2 gap-6 ${localRates.makeup.calculationMode === 'manual' ? 'opacity-50 grayscale pointer-events-none' : ''}`}>
                        <div>
                            <label className={labelClass}>Phí di chuyển Makeup (Thu Khách/km)</label>
                            <CurrencyInput
                                value={String(localRates.makeup.travelFeePerKm)}
                                onChange={(val) => handleChange('makeup.travelFeePerKm', Number(val))}
                                className={inputClass}
                            />
                            <p className="text-xs text-gray-500 mt-1">Áp dụng khi vượt quá khoảng cách hỗ trợ tối đa.</p>
                        </div>
                        <div>
                            <label className={labelClass}>Lương di chuyển (Trả NV/km)</label>
                            <CurrencyInput
                                value={String(localRates.makeup.travelFeeSalaryPerKm)}
                                onChange={(val) => handleChange('makeup.travelFeeSalaryPerKm', Number(val))}
                                className={inputClass}
                            />
                            <p className="text-xs text-gray-500 mt-1">Phần cộng vào lương cho nhân viên.</p>
                        </div>
                    </div>
                </div>

                {/* Photo Section */}
                <div className={sectionClass}>
                    <h4 className="font-semibold text-blue-600 dark:text-blue-400 mb-4 flex items-center gap-2">
                        <span className="p-1 bg-blue-100 rounded">📸</span> Chụp ảnh & Sự kiện
                    </h4>
                    <div className="space-y-6">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 border-b border-app pb-4">
                            <div>
                                <label className={labelClass}>Chụp thêm ngày Ăn hỏi (Thu Khách)</label>
                                <CurrencyInput
                                    value={String(localRates.photo.engagementExtra)}
                                    onChange={(val) => handleChange('photo.engagementExtra', Number(val))}
                                    className={inputClass}
                                />
                            </div>
                            <div>
                                <label className={labelClass}>Lương NV chụp Ăn hỏi</label>
                                <CurrencyInput
                                    value={String(localRates.photo.engagementExtraSalary)}
                                    onChange={(val) => handleChange('photo.engagementExtraSalary', Number(val))}
                                    className={inputClass}
                                />
                            </div>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 border-b border-app pb-4">
                            <div>
                                <label className={labelClass}>Chụp thêm ngày Cưới (Thu Khách)</label>
                                <CurrencyInput
                                    value={String(localRates.photo.weddingExtra)}
                                    onChange={(val) => handleChange('photo.weddingExtra', Number(val))}
                                    className={inputClass}
                                />
                            </div>
                            <div>
                                <label className={labelClass}>Lương NV chụp Cưới</label>
                                <CurrencyInput
                                    value={String(localRates.photo.weddingExtraSalary)}
                                    onChange={(val) => handleChange('photo.weddingExtraSalary', Number(val))}
                                    className={inputClass}
                                />
                            </div>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 border-b border-app pb-4">
                            <div>
                                <label className={labelClass}>Chụp Cưới & Ăn hỏi cùng ngày (Thu Khách)</label>
                                <CurrencyInput
                                    value={String(localRates.photo.combinedExtra)}
                                    onChange={(val) => handleChange('photo.combinedExtra', Number(val))}
                                    className={inputClass}
                                />
                            </div>
                            <div>
                                <label className={labelClass}>Lương NV chụp cùng ngày</label>
                                <CurrencyInput
                                    value={String(localRates.photo.combinedExtraSalary)}
                                    onChange={(val) => handleChange('photo.combinedExtraSalary', Number(val))}
                                    className={inputClass}
                                />
                            </div>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div>
                                <label className={labelClass}>Phụ phí di chuyển Chụp ảnh (Thu Khách)</label>
                                <CurrencyInput
                                    value={String(localRates.photo.travelSurcharge)}
                                    onChange={(val) => handleChange('photo.travelSurcharge', Number(val))}
                                    className={inputClass}
                                />
                                <p className="text-xs text-gray-500 mt-1">Áp dụng cho quãng đường {'>'} 40km.</p>
                            </div>
                            <div>
                                <label className={labelClass}>Lương di chuyển Photo (Trả NV)</label>
                                <CurrencyInput
                                    value={String(localRates.photo.travelSurchargeSalary)}
                                    onChange={(val) => handleChange('photo.travelSurchargeSalary', Number(val))}
                                    className={inputClass}
                                />
                            </div>
                        </div>
                    </div>
                </div>

                {/* Editing Section */}
                <div className={sectionClass}>
                    <div className="flex justify-between items-center mb-4">
                        <h4 className="font-semibold text-purple-600 dark:text-purple-400 flex items-center gap-2">
                            <span className="p-1 bg-purple-100 rounded">✨</span> Hậu kỳ & Chỉnh sửa
                        </h4>
                        <button
                            onClick={handleSyncEditPrice}
                            type="button"
                            className="px-3 py-1.5 bg-gray-200 hover:bg-gray-300 rounded text-xs font-semibold text-gray-700 whitespace-nowrap"
                            title="Lấy giá từ bảng Dịch vụ lẻ"
                        >
                            Đồng bộ từ Dịch vụ lẻ
                        </button>
                    </div>

                    <div className="space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-end p-3 bg-gray-100 dark:bg-gray-800 rounded-md">
                            <div>
                                <label className={labelClass}>Phí sửa ảnh thêm Mặc định (Thu Khách)</label>
                                <CurrencyInput
                                    value={String(localRates.edit.extraPerPhoto)}
                                    onChange={(val) => handleChange('edit.extraPerPhoto', Number(val))}
                                    className={inputClass}
                                />
                            </div>
                            <div>
                                <label className={labelClass}>Lương sửa ảnh Mặc định (Trả NV)</label>
                                <CurrencyInput
                                    value={String(localRates.edit.extraPerPhotoSalary)}
                                    onChange={(val) => handleChange('edit.extraPerPhotoSalary', Number(val))}
                                    className={inputClass}
                                />
                            </div>
                        </div>

                        <div className="space-y-2 mt-4">
                            <label className="block text-sm font-bold text-app-primary">Chi tiết theo Gói:</label>
                            {COMBO_CATEGORIES.map(cat => (
                                <div key={cat} className="grid grid-cols-12 gap-4 items-center border-b border-gray-200 dark:border-gray-700 py-2 last:border-0">
                                    <div className="col-span-4 text-sm font-medium text-app-secondary">{cat}</div>
                                    <div className="col-span-4">
                                        <CurrencyInput
                                            value={String(localRates.edit.byCategory?.[cat]?.price ?? localRates.edit.extraPerPhoto)}
                                            onChange={(val) => handleChange(`edit.byCategory.${cat}.price`, Number(val))}
                                            className={inputClass}
                                            placeholder="Thu khách"
                                        />
                                    </div>
                                    <div className="col-span-4">
                                        <CurrencyInput
                                            value={String(localRates.edit.byCategory?.[cat]?.salary ?? localRates.edit.extraPerPhotoSalary)}
                                            onChange={(val) => handleChange(`edit.byCategory.${cat}.salary`, Number(val))}
                                            className={inputClass}
                                            placeholder="Trả NV"
                                        />
                                    </div>
                                </div>
                            ))}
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
