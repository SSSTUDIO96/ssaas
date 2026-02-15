import React, { useState, useMemo, useEffect } from 'react';
import { IncludedPrintProduct, PrintProduct, PrintProductGroup, AddedPrintProduct } from '../../../../types';
// import { initialPrintProducts } from '../../../../data/pricing/printProducts'; // REMOVED
import { useSettings } from '../../../../contexts/AppContext'; // Added import
import SmartSearchSelect from '../../../../components/SmartSearchSelect';
import CurrencyInput from '../../../../components/CurrencyInput';
import { sortPrintProductsBySize } from '../utils';
import { normalizeGroupName } from '../../../../utils/textUtils';

interface AddPrintModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: (product: AddedPrintProduct) => void;
    initialMode: 'new' | 'upgrade';
    initialGroup: PrintProductGroup | '';
    upgradeFromProduct: IncludedPrintProduct | null;
    availableQuantity?: number;
}

// const PRINT_PRODUCT_GROUPS: PrintProductGroup[] = ['Ảnh phóng', 'Ảnh để bàn', 'Ảnh treo tường', 'Ảnh in thường']; // REMOVED STATIC CONST

const getPrintProductFullName = (p: PrintProduct) => p.name;

const parseFrameOptions = (name: string): string[] | null => {
    if (!name) return null;
    const match = name.match(/\(([^)]+)\)/);
    if (match && match[1]) {
        return match[1].split(',').map(s => s.trim());
    }
    return null;
};


const AddPrintModal: React.FC<AddPrintModalProps> = ({ isOpen, onClose, onSave, initialMode, initialGroup, upgradeFromProduct, availableQuantity }) => {
    const [mode, setMode] = useState(initialMode);
    const [upgradeFromId, setUpgradeFromId] = useState(upgradeFromProduct?.id || '');
    const [selectedGroup, setSelectedGroup] = useState<PrintProductGroup | ''>(initialGroup);
    const [selectedProductId, setSelectedProductId] = useState('');
    const [quantity, setQuantity] = useState(1);
    const [selectedFrameCode, setSelectedFrameCode] = useState('');
    const { printProducts } = useSettings(); // Hook to get dynamic products

    // Derived dynamic groups from actual products
    const dynamicGroups = useMemo(() => {
        const groups = new Set(printProducts.map(p => normalizeGroupName(p.group || '')).filter(Boolean));
        return Array.from(groups).sort(); // Sort alphabetically or use a custom sort if needed
    }, [printProducts]);

    useEffect(() => {
        if (isOpen) {
            setMode(initialMode);
            setSelectedGroup(initialGroup);
            setUpgradeFromId(upgradeFromProduct?.id || '');
            setSelectedProductId('');
            setQuantity(1); // Always start with quantity 1
            setSelectedFrameCode('');
        }
    }, [isOpen, initialMode, initialGroup, upgradeFromProduct]);

    useEffect(() => {
        setSelectedFrameCode('');
    }, [selectedProductId]);

    const upgradeFromProductDetails = useMemo(() => {
        if (mode !== 'upgrade' || !upgradeFromProduct) return null;
        // UPDATED: Use dynamic printProducts
        return printProducts.find(p => p.id === upgradeFromProduct.productId);
    }, [mode, upgradeFromProduct, printProducts]);

    const productOptions = useMemo(() => {
        if (!selectedGroup) return [];
        // UPDATED: Use dynamic printProducts
        let products = printProducts.filter(p => normalizeGroupName(p.group || '') === selectedGroup);

        if (mode === 'upgrade' && upgradeFromProductDetails) {
            products = products.filter(p => p.salePrice > upgradeFromProductDetails.salePrice);
        }

        return sortPrintProductsBySize(products);
    }, [selectedGroup, mode, upgradeFromProductDetails, printProducts]);

    const { selectedProductDetails, frameOptions } = useMemo(() => {
        if (!selectedProductId) return { selectedProductDetails: null, frameOptions: null };
        // UPDATED: Use dynamic printProducts
        const details = printProducts.find(p => p.id === selectedProductId);
        if (!details) return { selectedProductDetails: null, frameOptions: null };

        const options = parseFrameOptions(getPrintProductFullName(details));
        return { selectedProductDetails: details, frameOptions: options };
    }, [selectedProductId, printProducts]);

    const finalPrice = useMemo(() => {
        if (!selectedProductDetails) return 0;
        const newProductPrice = selectedProductDetails.salePrice;
        if (mode === 'upgrade' && upgradeFromProductDetails) {
            // Price difference per item
            return Math.max(0, newProductPrice - upgradeFromProductDetails.salePrice);
        }
        return newProductPrice;
    }, [selectedProductDetails, upgradeFromProductDetails, mode]);

    const handleSave = () => {
        if (!selectedProductDetails) {
            alert("Vui lòng chọn một sản phẩm.");
            return;
        }

        const originalFullName = getPrintProductFullName(selectedProductDetails);

        const finalName = selectedFrameCode
            ? originalFullName.replace(/\s*\([^)]+\)/, selectedFrameCode)
            : originalFullName;

        // Prepend group name to ensure consistent naming with included products
        const finalNameWithGroup = selectedGroup ? `${selectedGroup} ${finalName}` : finalName;

        const newProduct: AddedPrintProduct = {
            id: `addp-${Date.now()}`,
            productId: selectedProductDetails.id,
            name: finalNameWithGroup,
            originalName: originalFullName,
            selectedFrameCode: selectedFrameCode || undefined,
            quantity: quantity,
            price: finalPrice * quantity,
            upgradeFromId: mode === 'upgrade' ? upgradeFromId : undefined,
        };

        onSave(newProduct);
    };

    if (!isOpen) return null;

    const inputClass = "block w-full rounded-md border-app bg-app-card shadow-sm focus:border-[var(--color-accent-500)] focus:ring-[var(--color-accent-500)] sm:text-sm p-2 text-app-primary disabled:bg-gray-200 dark:disabled:bg-gray-700 disabled:cursor-not-allowed";
    const labelClass = "block text-sm font-medium text-app-secondary mb-1";
    const maxQuantity = mode === 'upgrade' ? availableQuantity : undefined;

    const handleGroupChange = (newGroup: PrintProductGroup | '') => {
        setSelectedGroup(newGroup);
        setSelectedProductId(''); // Reset product selection when group changes
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 z-[60] flex justify-center items-center p-4" onClick={onClose}>
            <div className="bg-app-card rounded-lg shadow-xl w-full max-w-2xl m-4 flex flex-col" onClick={e => e.stopPropagation()}>
                <div className="p-4 border-b border-app">
                    <h3 className="text-xl font-bold text-app-primary">
                        {mode === 'upgrade' ? 'Nâng cấp Sản phẩm in' : 'In thêm Sản phẩm'}
                    </h3>
                </div>
                <div className="p-6 space-y-4">
                    {/* Upgrade From Info */}
                    {mode === 'upgrade' && upgradeFromProduct && (
                        <div>
                            <label className={labelClass}>Nâng cấp từ sản phẩm:</label>
                            <p className={`${inputClass} !bg-gray-200 dark:!bg-gray-700`}>{availableQuantity} x {upgradeFromProduct.name}</p>
                        </div>
                    )}

                    {/* Product Selection */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className={labelClass}>Nhóm sản phẩm:</label>
                            <select value={selectedGroup} onChange={e => handleGroupChange(e.target.value as PrintProductGroup | '')} className={inputClass} disabled={mode === 'upgrade'}>
                                <option value="">-- Chọn nhóm --</option>
                                {/* UPDATED: Use dynamicGroups */}
                                {dynamicGroups.map(g => <option key={g} value={g}>{g}</option>)}
                            </select>
                        </div>
                        <div>
                            <label className={labelClass}>{mode === 'upgrade' ? 'Nâng cấp lên:' : 'Sản phẩm:'}</label>
                            <SmartSearchSelect
                                value={selectedProductId}
                                onChange={setSelectedProductId}
                                options={productOptions.map(p => ({ value: p.id, label: `${getPrintProductFullName(p)} (${p.salePrice.toLocaleString('vi-VN')} đ)` }))}
                                placeholder="-- Chọn sản phẩm --"
                                disabled={!selectedGroup}
                            />
                        </div>
                    </div>

                    {/* Frame Code Selection */}
                    {frameOptions && selectedProductDetails && (
                        <div>
                            <label className={labelClass}>Mã khung:</label>
                            <select
                                value={selectedFrameCode}
                                onChange={e => setSelectedFrameCode(e.target.value)}
                                className={inputClass}
                            >
                                <option value="">-- Chọn sau --</option>
                                {frameOptions.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                            </select>
                        </div>
                    )}

                    {/* Quantity */}
                    <div>
                        <label className={labelClass}>Số lượng:</label>
                        <input
                            type="number"
                            min="1"
                            max={maxQuantity}
                            value={quantity}
                            onChange={e => {
                                const maxQty = mode === 'upgrade' && availableQuantity ? availableQuantity : Infinity;
                                setQuantity(Math.min(maxQty, Math.max(1, Number(e.target.value))))
                            }}
                            className={`${inputClass} w-24`}
                        />
                        {mode === 'upgrade' && <p className="text-xs text-app-secondary mt-1">Số lượng tối đa có thể nâng cấp là {availableQuantity}.</p>}
                    </div>

                    {/* Price Summary */}
                    {selectedProductDetails && (
                        <div className="mt-4 pt-4 border-t border-app space-y-2 text-sm">
                            {mode === 'upgrade' && upgradeFromProductDetails && (
                                <div className="flex justify-between">
                                    <span>Giá sản phẩm mới:</span>
                                    <span className="font-mono">{selectedProductDetails.salePrice.toLocaleString('vi-VN')} đ</span>
                                </div>
                            )}
                            {mode === 'upgrade' && upgradeFromProductDetails && (
                                <div className="flex justify-between">
                                    <span>Giá sản phẩm gốc (trừ đi):</span>
                                    <span className="font-mono text-red-500">- {upgradeFromProductDetails.salePrice.toLocaleString('vi-VN')} đ</span>
                                </div>
                            )}
                            <div className="flex justify-between font-bold text-base">
                                <span>{mode === 'upgrade' ? 'Phí nâng cấp (1 SP):' : 'Giá (1 SP):'}</span>
                                <span className="font-mono text-green-600">{finalPrice.toLocaleString('vi-VN')} đ</span>
                            </div>
                            <div className="flex justify-between font-bold text-lg border-t border-dashed border-app mt-2 pt-2">
                                <span>TỔNG CỘNG ({quantity} SP):</span>
                                <span className="font-mono text-green-600">{(finalPrice * quantity).toLocaleString('vi-VN')} đ</span>
                            </div>
                        </div>
                    )}

                </div>
                <div className="flex justify-end items-center p-4 bg-app-bg/50 border-t border-app space-x-3">
                    <button type="button" onClick={onClose} className="px-6 py-2 rounded-lg text-sm font-medium bg-gray-200 hover:bg-gray-300 dark:bg-gray-600 dark:hover:bg-gray-500 text-gray-800 dark:text-gray-100 transition-colors">Hủy</button>
                    <button type="button" onClick={handleSave} disabled={!selectedProductId} className="px-6 py-2 rounded-lg text-sm font-medium text-white bg-[var(--color-accent-600)] hover:bg-[var(--color-accent-700)] transition-colors shadow-sm disabled:bg-gray-400">Lưu</button>
                </div>
            </div>
        </div>
    );
};

export default AddPrintModal;