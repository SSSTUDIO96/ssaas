
import React, { useState, useMemo, useEffect } from 'react';
import { ContractServiceItemType, ComboPackage, SingleService, PrintProduct, ComboCategory, ServiceCategory, PrintProductGroup } from '../../../../types';
import { COMBO_CATEGORIES } from '../../../../constants';
import { loadPackages } from '../../../../data/pricing/comboPackages';
import { initialSingleServices } from '../../../../data/pricing/singleServices';
import { initialPrintProducts } from '../../../../data/pricing/printProducts';
import { getItemName, sortPrintProductsBySize } from '../utils';
import SmartSearchSelect from '../../../../components/SmartSearchSelect';
import { TshirtIcon } from '../shared/Icons';

import { useSettings } from '../../../../contexts/AppContext';

interface ServiceSelectionSectionProps {
    onAddService: (item: ComboPackage | SingleService | PrintProduct, type: ContractServiceItemType) => void;
    onOpenCostumeModal: () => void; // New prop to trigger costume selection
    fieldsetClassName: string;
    legendClassName: string;
    initialCategory?: string; // New prop
}

// Add 'Thuê đồ' to standard Single Service options
const SERVICE_CATEGORIES: ServiceCategory[] = ['Makeup', 'Chụp ảnh', 'Thuê đồ'];
const PRINT_PRODUCT_GROUPS: PrintProductGroup[] = ['Ảnh Phóng', 'Ảnh để bàn', 'Ảnh treo tường', 'Ảnh in thường'];

const ServiceSelectionSection: React.FC<ServiceSelectionSectionProps> = ({ onAddService, onOpenCostumeModal, fieldsetClassName, legendClassName, initialCategory }) => {
    const { serviceCategories, hiddenServiceCategories, comboPackages } = useSettings();
    const [selectedServiceType, setSelectedServiceType] = useState<ContractServiceItemType | ''>('');
    const [selectedCategory, setSelectedCategory] = useState<string>('');
    const [selectedItemId, setSelectedItemId] = useState<string>('');

    // --- Data Loading ---
    const singleServices = useMemo(() => initialSingleServices, []);
    const printProducts = useMemo(() => initialPrintProducts, []);

    // --- Pre-select logic ---
    useEffect(() => {
        if (initialCategory) {
            // Assume it's a Combo Package if it matches a combo category
            // Use serviceCategories for check instead of fixed constant
            if (serviceCategories.includes(initialCategory)) {
                setSelectedServiceType('Gói Combo');
                setSelectedCategory(initialCategory);
            }
        }
    }, [initialCategory, serviceCategories]);


    const categoryOptions = useMemo(() => {
        switch (selectedServiceType) {
            case 'Gói Combo':
                return serviceCategories.filter(c => !hiddenServiceCategories.includes(c));
            case 'Dịch vụ lẻ': return SERVICE_CATEGORIES;
            case 'Sản phẩm ảnh': return PRINT_PRODUCT_GROUPS;
            default: return [];
        }
    }, [selectedServiceType, serviceCategories, hiddenServiceCategories]);

    const itemOptions = useMemo(() => {
        if (!selectedServiceType || !selectedCategory) return [];
        if (selectedCategory === 'Thuê đồ') return []; // Rental items are selected via modal, not dropdown

        switch (selectedServiceType) {
            case 'Gói Combo': return comboPackages.filter(p => p.category === selectedCategory);
            case 'Dịch vụ lẻ': return singleServices.filter(s => s.category === selectedCategory);
            case 'Sản phẩm ảnh':
                const products = printProducts.filter(p => p.group === selectedCategory);
                return sortPrintProductsBySize(products);
            default: return [];
        }
    }, [selectedServiceType, selectedCategory, comboPackages, singleServices, printProducts]);

    const selectedItemDetails = useMemo(() => {
        if (!selectedItemId) return null;
        return [...comboPackages, ...singleServices, ...printProducts].find(item => item.id === selectedItemId);
    }, [selectedItemId, comboPackages, singleServices, printProducts]);

    const handleAddClick = () => {
        if (!selectedServiceType || !selectedItemDetails) {
            alert("Vui lòng chọn đầy đủ thông tin dịch vụ.");
            return;
        }
        onAddService(selectedItemDetails, selectedServiceType);

        // Reset selection (Optional: keep category if adding multiple same type?)
        // Let's reset ID but keep category context for convenience
        setSelectedItemId('');
    };

    const inputClass = "block w-full rounded-md border-app bg-app-bg shadow-sm focus:border-[var(--color-accent-500)] focus:ring-[var(--color-accent-500)] sm:text-sm p-2 text-app-primary";
    const labelClass = "block text-sm font-medium text-app-secondary mb-1";
    const isRentalSelected = selectedServiceType === 'Dịch vụ lẻ' && selectedCategory === 'Thuê đồ';

    return (
        <fieldset className={fieldsetClassName}>
            <legend className={legendClassName}>Thông tin dịch vụ</legend>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
                <div className="md:col-span-1">
                    <label className={labelClass}>Nhóm dịch vụ</label>
                    <select value={selectedServiceType} onChange={e => { setSelectedServiceType(e.target.value as ContractServiceItemType); setSelectedCategory(''); setSelectedItemId(''); }} className={inputClass}>
                        <option value="">-- Chọn nhóm --</option>
                        <option value="Gói Combo">Gói Combo</option>
                        <option value="Dịch vụ lẻ">Dịch vụ lẻ</option>
                        <option value="Sản phẩm ảnh">Sản phẩm ảnh</option>
                    </select>
                </div>
                <div className="md:col-span-1">
                    <label className={labelClass}>Thể loại</label>
                    <select value={selectedCategory} onChange={e => { setSelectedCategory(e.target.value); setSelectedItemId(''); }} className={inputClass} disabled={!selectedServiceType}>
                        <option value="">-- Chọn thể loại --</option>
                        {categoryOptions.map(cat => <option key={cat} value={cat}>{cat}</option>)}
                    </select>
                </div>
                <div className="md:col-span-2">
                    {isRentalSelected ? (
                        <div className="p-2 bg-violet-50 dark:bg-violet-900/20 border border-violet-200 dark:border-violet-800 rounded-md text-sm text-violet-700 dark:text-violet-300 flex items-center gap-2 h-[38px]">
                            <TshirtIcon className="h-5 w-5" />
                            <span>Chuyển sang chế độ chọn đồ từ Kho</span>
                        </div>
                    ) : (
                        <>
                            <label className="text-sm font-medium text-app-secondary mb-1 flex justify-between">
                                Gói/Sản phẩm
                            </label>
                            <SmartSearchSelect
                                value={selectedItemId}
                                onChange={setSelectedItemId}
                                options={itemOptions.map(item => ({
                                    value: item.id,
                                    label: `${getItemName(item)} (${('salePrice' in item ? item.salePrice : item.price).toLocaleString('vi-VN')} đ)`
                                }))}
                                placeholder="-- Chọn Gói/Sản phẩm --"
                                disabled={!selectedCategory}
                            />
                        </>
                    )}
                </div>
            </div>

            {selectedItemDetails && !isRentalSelected && (
                <div className="mt-4 p-3 bg-app-bg rounded-md border border-app text-sm text-app-secondary">
                    <p><strong>Tên:</strong> {getItemName(selectedItemDetails)} ({selectedItemDetails.id})</p>
                    <p><strong>Giá:</strong> <span className="font-semibold text-green-600">{('salePrice' in selectedItemDetails ? selectedItemDetails.salePrice : selectedItemDetails.price).toLocaleString('vi-VN')} đ</span></p>
                </div>
            )}

            <div className="text-right mt-4">
                {isRentalSelected ? (
                    <button
                        type="button"
                        onClick={onOpenCostumeModal}
                        className="bg-violet-600 hover:bg-violet-700 text-white font-bold py-2 px-4 rounded-lg shadow-md transition-colors flex items-center gap-2 ml-auto"
                    >
                        <TshirtIcon className="h-5 w-5" />
                        + Chọn đồ từ Kho
                    </button>
                ) : (
                    <button
                        type="button"
                        onClick={handleAddClick}
                        disabled={!selectedItemId}
                        className="bg-[var(--color-accent-600)] hover:bg-[var(--color-accent-700)] text-white font-bold py-2 px-4 rounded-lg shadow-md transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed"
                    >
                        + Thêm dịch vụ
                    </button>
                )}
            </div>
        </fieldset>
    );
};

export default ServiceSelectionSection;
