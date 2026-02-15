import React, { useState, useEffect } from 'react';
import { useAppContext } from '../../../contexts/AppContext';

const ScheduleDefaultsSettings: React.FC = () => {
    const { surchargeRates, updateSurchargeRates } = useAppContext();
    
    const [formData, setFormData] = useState({
        costumePickupDaysBefore: 2,
        costumeReturnDaysAfter: 2,
        editedPhotoReturnDaysAfter: 7,
        printedPhotoReturnDaysAfter: 7,
        minDaysBetweenEditedAndPrinted: 4,
        minDaysBeforeWeddingForPrinted: 2,
        shootToWeddingThreshold: 15,
        editedReturnDaysBeforeWedding: 5,
    });

    useEffect(() => {
        if (surchargeRates?.scheduleDefaults) {
            setFormData({
                costumePickupDaysBefore: surchargeRates.scheduleDefaults.costumePickupDaysBefore ?? 2,
                costumeReturnDaysAfter: surchargeRates.scheduleDefaults.costumeReturnDaysAfter ?? 2,
                editedPhotoReturnDaysAfter: surchargeRates.scheduleDefaults.editedPhotoReturnDaysAfter ?? 7,
                printedPhotoReturnDaysAfter: surchargeRates.scheduleDefaults.printedPhotoReturnDaysAfter ?? 7,
                minDaysBetweenEditedAndPrinted: surchargeRates.scheduleDefaults.minDaysBetweenEditedAndPrinted ?? 4,
                minDaysBeforeWeddingForPrinted: surchargeRates.scheduleDefaults.minDaysBeforeWeddingForPrinted ?? 2,
                shootToWeddingThreshold: surchargeRates.scheduleDefaults.shootToWeddingThreshold ?? 15,
                editedReturnDaysBeforeWedding: surchargeRates.scheduleDefaults.editedReturnDaysBeforeWedding ?? 5,
            });
        }
    }, [surchargeRates]);

    const handleChange = (field: string, value: number) => {
        setFormData(prev => ({ ...prev, [field]: value }));
    };

    const handleSave = () => {
        updateSurchargeRates({
            ...surchargeRates,
            scheduleDefaults: formData
        });
        alert('Đã lưu cài đặt ngày mặc định!');
    };

    const inputClass = "w-full px-3 py-2 border border-app rounded-lg bg-app-card text-app-primary focus:ring-2 focus:ring-[var(--color-accent-500)] focus:border-transparent";
    const labelClass = "block text-sm font-medium text-app-secondary mb-1";

    return (
        <div className="space-y-6">
            <div>
                <h3 className="text-lg font-semibold text-app-primary mb-2">
                    Cài đặt Ngày mặc định
                </h3>
                <p className="text-sm text-app-secondary mb-4">
                    Cấu hình số ngày mặc định cho lấy đồ, trả đồ và trả sản phẩm ảnh
                </p>
            </div>

            {/* Trang phục */}
            <div className="bg-app-card border border-app rounded-lg p-4">
                <h4 className="font-semibold text-app-primary mb-3 flex items-center">
                    <span className="mr-2">👗</span>
                    Trang phục Ăn hỏi/Cưới
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label className={labelClass}>
                            Ngày lấy đồ (trước sự kiện)
                        </label>
                        <div className="flex items-center gap-2">
                            <input
                                type="number"
                                min="0"
                                max="30"
                                value={formData.costumePickupDaysBefore}
                                onChange={(e) => handleChange('costumePickupDaysBefore', parseInt(e.target.value) || 0)}
                                className={inputClass}
                            />
                            <span className="text-sm text-app-secondary whitespace-nowrap">ngày</span>
                        </div>
                        <p className="text-xs text-app-secondary mt-1">
                            Ví dụ: Cưới 15/02 → Lấy đồ 13/02 (2 ngày trước)
                        </p>
                    </div>

                    <div>
                        <label className={labelClass}>
                            Ngày trả đồ (sau sự kiện)
                        </label>
                        <div className="flex items-center gap-2">
                            <input
                                type="number"
                                min="0"
                                max="30"
                                value={formData.costumeReturnDaysAfter}
                                onChange={(e) => handleChange('costumeReturnDaysAfter', parseInt(e.target.value) || 0)}
                                className={inputClass}
                            />
                            <span className="text-sm text-app-secondary whitespace-nowrap">ngày</span>
                        </div>
                        <p className="text-xs text-app-secondary mt-1">
                            Ví dụ: Cưới 15/02 → Trả đồ 17/02 (2 ngày sau)
                        </p>
                    </div>
                </div>
            </div>

            {/* Ảnh sửa và ảnh in */}
            <div className="bg-app-card border border-app rounded-lg p-4">
                <h4 className="font-semibold text-app-primary mb-3 flex items-center">
                    <span className="mr-2">📸</span>
                    Sản phẩm ảnh
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label className={labelClass}>
                            Trả ảnh sửa (sau ngày chụp)
                        </label>
                        <div className="flex items-center gap-2">
                            <input
                                type="number"
                                min="1"
                                max="60"
                                value={formData.editedPhotoReturnDaysAfter}
                                onChange={(e) => handleChange('editedPhotoReturnDaysAfter', parseInt(e.target.value) || 1)}
                                className={inputClass}
                            />
                            <span className="text-sm text-app-secondary whitespace-nowrap">ngày</span>
                        </div>
                        <p className="text-xs text-app-secondary mt-1">
                            Ví dụ: Chụp 01/02 → Trả ảnh sửa 08/02 (7 ngày sau)
                        </p>
                    </div>

                    <div>
                        <label className={labelClass}>
                            Trả ảnh in (sau ngày chụp)
                        </label>
                        <div className="flex items-center gap-2">
                            <input
                                type="number"
                                min="1"
                                max="60"
                                value={formData.printedPhotoReturnDaysAfter}
                                onChange={(e) => handleChange('printedPhotoReturnDaysAfter', parseInt(e.target.value) || 1)}
                                className={inputClass}
                            />
                            <span className="text-sm text-app-secondary whitespace-nowrap">ngày</span>
                        </div>
                        <p className="text-xs text-app-secondary mt-1">
                            Gói Cưới Studio: Cùng ngày lấy đồ cưới
                        </p>
                    </div>
                </div>
            </div>

            {/* Logic nâng cao */}
            <div className="bg-app-card border border-app rounded-lg p-4">
                <h4 className="font-semibold text-app-primary mb-3 flex items-center">
                    <span className="mr-2">⚙️</span>
                    Logic tự động nâng cao
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label className={labelClass}>
                            Khoảng cách tối thiểu: Ảnh sửa → Ảnh in
                        </label>
                        <div className="flex items-center gap-2">
                            <input
                                type="number"
                                min="1"
                                max="30"
                                value={formData.minDaysBetweenEditedAndPrinted}
                                onChange={(e) => handleChange('minDaysBetweenEditedAndPrinted', parseInt(e.target.value) || 1)}
                                className={inputClass}
                            />
                            <span className="text-sm text-app-secondary whitespace-nowrap">ngày</span>
                        </div>
                        <p className="text-xs text-app-secondary mt-1">
                            Đảm bảo có đủ thời gian in ấn
                        </p>
                    </div>

                    <div>
                        <label className={labelClass}>
                            Khoảng cách tối thiểu: Ảnh in → Ngày cưới
                        </label>
                        <div className="flex items-center gap-2">
                            <input
                                type="number"
                                min="1"
                                max="30"
                                value={formData.minDaysBeforeWeddingForPrinted}
                                onChange={(e) => handleChange('minDaysBeforeWeddingForPrinted', parseInt(e.target.value) || 1)}
                                className={inputClass}
                            />
                            <span className="text-sm text-app-secondary whitespace-nowrap">ngày</span>
                        </div>
                        <p className="text-xs text-app-secondary mt-1">
                            Đảm bảo khách nhận ảnh trước ngày cưới
                        </p>
                    </div>

                    <div>
                        <label className={labelClass}>
                            Ngưỡng chụp-cưới gần (áp dụng logic khác)
                        </label>
                        <div className="flex items-center gap-2">
                            <input
                                type="number"
                                min="1"
                                max="60"
                                value={formData.shootToWeddingThreshold}
                                onChange={(e) => handleChange('shootToWeddingThreshold', parseInt(e.target.value) || 1)}
                                className={inputClass}
                            />
                            <span className="text-sm text-app-secondary whitespace-nowrap">ngày</span>
                        </div>
                        <p className="text-xs text-app-secondary mt-1">
                            Nếu chụp-cưới {'<'} 15 ngày: Tính ngược từ ngày cưới
                        </p>
                    </div>

                    <div>
                        <label className={labelClass}>
                            Trả ảnh sửa (trước ngày cưới khi gần)
                        </label>
                        <div className="flex items-center gap-2">
                            <input
                                type="number"
                                min="1"
                                max="30"
                                value={formData.editedReturnDaysBeforeWedding}
                                onChange={(e) => handleChange('editedReturnDaysBeforeWedding', parseInt(e.target.value) || 1)}
                                className={inputClass}
                            />
                            <span className="text-sm text-app-secondary whitespace-nowrap">ngày</span>
                        </div>
                        <p className="text-xs text-app-secondary mt-1">
                            Khi chụp-cưới gần: Cưới 15/02 → Trả ảnh 10/02 (5 ngày trước)
                        </p>
                    </div>
                </div>
            </div>

            {/* Ví dụ minh họa */}
            <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
                <h4 className="font-semibold text-blue-900 dark:text-blue-100 mb-2 flex items-center">
                    <span className="mr-2">💡</span>
                    Ví dụ minh họa
                </h4>
                <div className="text-sm text-blue-800 dark:text-blue-200 space-y-2">
                    <p><strong>Trường hợp 1:</strong> Chụp 01/02, Cưới 20/02 (khoảng cách 19 ngày)</p>
                    <ul className="list-disc list-inside ml-4 space-y-1">
                        <li>Trả ảnh sửa: 08/02 (chụp + 7 ngày)</li>
                        <li>Trả ảnh in: 13/02 (cùng ngày lấy đồ cưới)</li>
                    </ul>
                    
                    <p className="mt-3"><strong>Trường hợp 2:</strong> Chụp 10/02, Cưới 20/02 (khoảng cách 10 ngày)</p>
                    <ul className="list-disc list-inside ml-4 space-y-1">
                        <li>Trả ảnh sửa: 15/02 (cưới - 5 ngày)</li>
                        <li>Trả ảnh in: 18/02 (cưới - 2 ngày)</li>
                    </ul>
                </div>
            </div>

            {/* Nút lưu */}
            <div className="flex justify-end">
                <button
                    onClick={handleSave}
                    className="px-6 py-2 bg-[var(--color-accent-600)] hover:bg-[var(--color-accent-700)] text-white rounded-lg font-medium transition-colors"
                >
                    Lưu cài đặt
                </button>
            </div>
        </div>
    );
};

export default ScheduleDefaultsSettings;
