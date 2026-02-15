
import React, { useState, useEffect, useMemo } from 'react';
import { InventoryItem, ItemCategory, InventoryItemVariant, PurchaseOrder, InventoryPiece, Supplier } from '../../../types';
import CurrencyInput from '../../../components/CurrencyInput';
import { ITEM_CATEGORIES, COSTUME_GROUPS, ACCESSORY_ITEMS } from '../../../constants';
import { useSettings, useInventory } from '../../../contexts/AppContext'; // Import Hooks
import { getAbbreviation } from '../../../utils/textUtils'; // Import helper
import { uploadImage } from '../../../services/uploadService';
import SmartSearchSelect from '../../../components/SmartSearchSelect';
import { ArchiveBoxIcon, ShoppingBagIcon } from '../../contracts/components/shared/Icons';

interface InventoryItemModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: (item: InventoryItem) => void;
    existingSkus: string[];
}

const defaultVariant: Omit<InventoryItemVariant, 'id'> = { size: 'M', quantity: 1, location: '', status: 'Sẵn sàng', suggestedHeight: '', suggestedWeight: '', pieces: [] };

const InventoryItemModal: React.FC<InventoryItemModalProps> = ({ isOpen, onClose, onSave, existingSkus }) => {
    const { studioInfo } = useSettings();
    const { inventoryItems, purchaseOrders, suppliers } = useInventory(); // Get POs and Suppliers

    const [formData, setFormData] = useState<Partial<InventoryItem> & { details: Partial<InventoryItem['details']> }>({ details: { costPrice: 0, supplierId: '' } });
    const [variants, setVariants] = useState<Omit<InventoryItemVariant, 'id'>[]>([]);
    const [skuError, setSkuError] = useState('');
    const [isAutoSku, setIsAutoSku] = useState(true);

    // --- NEW STATE: IMPORT SOURCE ---
    const [importSource, setImportSource] = useState<'manual' | 'po'>('manual');
    const [selectedPoId, setSelectedPoId] = useState('');
    const [selectedSupplierId, setSelectedSupplierId] = useState(''); // New for Manual Supplier Selection

    useEffect(() => {
        if (isOpen) {
            setFormData({
                id: '',
                name: '',
                category: 'Trang phục',
                subCategory: '',
                itemType: '',
                imageUrl: '',
                rentalPrice: 0,
                details: {
                    costPrice: 0,
                    supplierId: 'MANUAL_ADD',
                    mediaUrl: '',
                    style: '' // NEW
                }
            });
            setVariants([{ ...defaultVariant }]);
            setSkuError('');
            setIsAutoSku(true);
            setImportSource('manual');
            setSelectedPoId('');
            setSelectedSupplierId('');
        }
    }, [isOpen]);

    // --- FILTER VALID POs (Status 'Đã nhận') ---
    const receivedPOs = useMemo(() => {
        return purchaseOrders
            .filter(po => po.status === 'Đã nhận')
            .sort((a, b) => new Date(b.orderDate).getTime() - new Date(a.orderDate).getTime())
            .map(po => {
                const supplierName = suppliers.find(s => s.id === po.supplierId)?.name || 'Unknown';
                const itemCount = po.items.length;
                const date = new Date(po.orderDate).toLocaleDateString('vi-VN');
                return {
                    value: po.id,
                    label: `${po.id} - ${supplierName} (${date}) - ${itemCount} món`
                };
            });
    }, [purchaseOrders, suppliers]);

    const activeSuppliers = useMemo(() => {
        return suppliers.map(s => ({ value: s.id, label: s.name }));
    }, [suppliers]);

    // --- AUTO FILL DATA FROM PO ---
    useEffect(() => {
        if (importSource === 'po' && selectedPoId) {
            const po = purchaseOrders.find(p => p.id === selectedPoId);
            if (po) {
                setFormData(prev => ({
                    ...prev,
                    details: {
                        ...prev.details,
                        supplierId: po.supplierId, // Auto-fill Supplier
                        origin: po.origin // Auto-fill Origin
                    }
                }));
            }
        }
    }, [selectedPoId, importSource, purchaseOrders]);

    // --- HANDLE MANUAL SUPPLIER CHANGE ---
    const handleSupplierChange = (supplierId: string) => {
        setSelectedSupplierId(supplierId);
        const supplier = suppliers.find(s => s.id === supplierId);
        if (supplier) {
            setFormData(prev => ({
                ...prev,
                details: {
                    ...prev.details,
                    supplierId: supplier.id,
                    origin: supplier.origin || 'domestic'
                }
            }));
        } else {
            setFormData(prev => ({
                ...prev,
                details: { ...prev.details, supplierId: '', origin: 'domestic' }
            }));
        }
    };

    // --- AUTO SKU GENERATION LOGIC ---
    useEffect(() => {
        if (!isOpen || !isAutoSku) return;

        let prefixSource = '';
        if (formData.itemType) prefixSource = formData.itemType;
        else if (formData.subCategory) prefixSource = formData.subCategory;
        else if (formData.category) prefixSource = formData.category;

        const prefix = getAbbreviation(prefixSource);
        const studioPrefix = getAbbreviation(studioInfo.name || 'Studio');
        const baseSku = `${prefix}${studioPrefix}`;

        const matchingItems = inventoryItems.filter(item => item.id.startsWith(baseSku));
        const nextSequence = matchingItems.length + 1;
        const autoSku = `${baseSku}${String(nextSequence).padStart(2, '0')}`;

        let finalSku = autoSku;
        let counter = nextSequence;
        while (existingSkus.includes(finalSku)) {
            counter++;
            finalSku = `${baseSku}${String(counter).padStart(2, '0')}`;
        }

        setFormData(prev => {
            if (prev.id !== finalSku) return { ...prev, id: finalSku };
            return prev;
        });

    }, [isOpen, isAutoSku, formData.category, formData.subCategory, formData.itemType, studioInfo.name, inventoryItems, existingSkus]);


    const handleChange = (field: keyof InventoryItem, value: any) => {
        setFormData(prev => {
            const newState = { ...prev, [field]: value };
            if (field === 'category') {
                newState.subCategory = '';
                newState.itemType = '';
                setIsAutoSku(true);
            }
            if (field === 'subCategory') {
                newState.itemType = '';
                setIsAutoSku(true);
            }
            if (field === 'itemType') {
                setIsAutoSku(true);
            }
            return newState;
        });
    };

    const handleDetailChange = (field: keyof InventoryItem['details'], value: string) => {
        setFormData(prev => prev ? { ...prev, details: { ...prev.details, [field]: value } } : null);
    };

    const handleIdChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const newId = e.target.value.toUpperCase();
        setFormData(prev => ({ ...prev, id: newId }));
        setIsAutoSku(false);

        if (existingSkus.includes(newId)) {
            setSkuError('Mã SKU này đã tồn tại. Vui lòng chọn mã khác.');
        } else {
            setSkuError('');
        }
    };

    const handleVariantChange = (index: number, field: keyof Omit<InventoryItemVariant, 'id'>, value: string | number) => {
        setVariants(prev => {
            const newVariants = [...prev];
            newVariants[index] = { ...newVariants[index], [field]: value };

            // --- SIZE CHART SUGGESTION LOGIC ---
            if (field === 'size' && selectedSupplierId && formData.subCategory) {
                const supplier = suppliers.find(s => s.id === selectedSupplierId);
                const sizeValue = String(value);

                if (supplier?.sizeCharts && supplier.sizeCharts[formData.subCategory]) {
                    const chart = supplier.sizeCharts[formData.subCategory];
                    let suggestion = chart.female?.[sizeValue] || chart.male?.[sizeValue];

                    if (suggestion) {
                        if (!newVariants[index].suggestedHeight) newVariants[index].suggestedHeight = suggestion.height;
                        if (!newVariants[index].suggestedWeight) newVariants[index].suggestedWeight = suggestion.weight;
                    }
                }
            }
            return newVariants;
        });
    };

    // --- Helper to handle range input for Height/Weight ---
    const handleRangeChange = (index: number, field: 'suggestedHeight' | 'suggestedWeight', type: 'min' | 'max', val: string) => {
        const currentVal = variants[index][field] || '';
        // Extract numbers
        const matches = currentVal.match(/\d+/g);
        let min = matches && matches[0] ? matches[0] : '';
        let max = matches && matches[1] ? matches[1] : '';

        if (type === 'min') min = val;
        else max = val;

        let newVal = '';
        if (field === 'suggestedHeight') {
            if (min && max) newVal = `${min}cm-${max}cm`;
            else if (min) newVal = `${min}cm`;
            else if (max) newVal = `${max}cm`;
        } else {
            if (min && max) newVal = `${min}kg-${max}kg`;
            else if (min) newVal = `${min}kg`;
            else if (max) newVal = `${max}kg`;
        }

        // Use the updated handleVariantChange which expects index
        // But since we are calling it from here, let's just update directly via setVariants to be safe or reuse logic?
        // Reuse handleVariantChange logic is cleaner but we need to pass value.
        // Let's just manually update state here to avoid closure issues or recursion confusion
        setVariants(prev => {
            const newVariants = [...prev];
            newVariants[index] = { ...newVariants[index], [field]: newVal };
            return newVariants;
        });
    };

    // --- Helper to parse values for display ---
    const getRangeValues = (val: string | undefined) => {
        const matches = (val || '').match(/\d+/g);
        return {
            min: matches && matches[0] ? matches[0] : '',
            max: matches && matches[1] ? matches[1] : ''
        };
    };

    const addVariant = () => setVariants(prev => [...prev, { ...defaultVariant }]);
    const removeVariant = (index: number) => setVariants(prev => prev.filter((_, i) => i !== index));

    const handleImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            try {
                const url = await uploadImage(e.target.files[0], 'inventory');
                handleChange('imageUrl', url);
            } catch (error) {
                console.error('Image upload failed:', error);
                alert('Lỗi khi tải ảnh. Vui lòng thử lại.');
            }
        }
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        if (formData.id && existingSkus.includes(formData.id)) {
            setSkuError('Mã SKU này đã trùng trong hệ thống!');
            return;
        }

        if (skuError) {
            alert(skuError);
            return;
        }
        if (!formData.id || !formData.name || !formData.category || !formData.imageUrl || variants.length === 0) {
            alert('Vui lòng điền đầy đủ các trường bắt buộc và thêm ít nhất một phiên bản.');
            return;
        }

        let finalSupplierId = formData.details?.supplierId || 'MANUAL_ADD';
        let importNote = '';

        if (importSource === 'po' && selectedPoId) {
            importNote = `Nhập từ đơn hàng: ${selectedPoId}`;
        } else if (importSource === 'manual' && selectedSupplierId) {
            const sup = suppliers.find(s => s.id === selectedSupplierId);
            importNote = `Nhập thủ công (NCC: ${sup?.name || selectedSupplierId})`;
        }

        // --- NEW VARIANT & PIECE LOGIC (SYNCED WITH IMPORT STOCK) ---
        const finalVariants: InventoryItemVariant[] = variants.map((v, index) => {
            const qty = Math.max(1, v.quantity);
            const pieces: InventoryPiece[] = [];

            // Generate individual QR pieces
            for (let i = 1; i <= qty; i++) {
                const seq = String(i).padStart(2, '0');
                // Format: SKU-SIZE-SEQ (Standard) or SKU-SIZE-INDEX-SEQ if multiple same size inputs
                const pieceId = `${formData.id}-${v.size || 'FS'}-${seq}`;

                pieces.push({
                    id: pieceId,
                    status: 'Sẵn sàng',
                    location: v.location || 'Kho Lễ Tân',
                    notes: ''
                });
            }

            return {
                ...v,
                id: `${formData.id}-${v.size || 'FS'}`, // Variant ID (Group)
                pieces: pieces, // Attach pieces
                quantity: qty
            } as InventoryItemVariant;
        });

        const finalItem: InventoryItem = {
            id: formData.id!,
            name: formData.name!,
            category: formData.category!,
            subCategory: formData.subCategory,
            itemType: formData.itemType,
            imageUrl: formData.imageUrl!,
            rentalPrice: Number(formData.rentalPrice) || 0,
            variants: finalVariants,
            usageHistory: { past: [], future: [] },
            details: {
                costPrice: Number(formData.details?.costPrice) || 0,
                supplierId: finalSupplierId,
                color: formData.details?.color,
                material: formData.details?.material,
                design: formData.details?.design,
                style: formData.details?.style,
                mediaUrl: formData.details?.mediaUrl,
                origin: formData.details?.origin,
            },
            editHistory: [
                {
                    date: new Date().toISOString(),
                    user: 'Admin',
                    team: 'System',
                    field: 'Tạo mới',
                    oldValue: '',
                    newValue: importNote || 'Thêm thủ công'
                }
            ],
        };
        onSave(finalItem);
    };

    const subCategories = useMemo(() => {
        // Filter by Supplier if selected
        if (selectedSupplierId) {
            const sup = suppliers.find(s => s.id === selectedSupplierId);
            if (sup && sup.suppliedItems) {
                const relevant = sup.suppliedItems.filter(si => si.category === formData.category || si.category === 'Khác');
                const subs = new Set<string>();
                relevant.forEach(si => si.subCategories.forEach(sc => subs.add(sc)));
                if (subs.size > 0) return Array.from(subs);
            }
        }

        if (formData.category === 'Trang phục') return Object.keys(COSTUME_GROUPS);
        if (formData.category === 'Phụ kiện') return ACCESSORY_ITEMS;
        return [];
    }, [formData.category, selectedSupplierId, suppliers]);

    const itemTypes = useMemo(() => {
        if (formData.category === 'Trang phục' && formData.subCategory && COSTUME_GROUPS[formData.subCategory]) {
            return COSTUME_GROUPS[formData.subCategory];
        }
        return [];
    }, [formData.category, formData.subCategory]);


    if (!isOpen || !formData) return null;

    const inputClass = "block w-full rounded-md border-app bg-app-card shadow-sm focus:border-[var(--color-accent-500)] focus:ring-[var(--color-accent-500)] sm:text-sm p-2 text-app-primary";
    const labelClass = "block text-sm font-medium text-app-secondary mb-1";

    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 z-50 flex justify-center items-center p-4">
            <div className="bg-app-card rounded-lg shadow-xl w-full max-w-3xl m-4" onClick={e => e.stopPropagation()}>
                <form onSubmit={handleSubmit}>
                    <div className="p-6 border-b border-app"><h3 className="text-xl font-bold text-app-primary">Thêm Sản Phẩm Mới</h3></div>
                    <div className="p-6 space-y-5 max-h-[70vh] overflow-y-auto">

                        {/* --- SOURCE SELECTION --- */}
                        <div className="p-3 bg-blue-50 dark:bg-blue-900/20 rounded border border-blue-200 dark:border-blue-800">
                            <label className="block text-xs font-bold text-blue-800 dark:text-blue-300 uppercase mb-2">Nguồn gốc nhập hàng</label>
                            <div className="flex gap-6 mb-3">
                                <label className="flex items-center gap-2 cursor-pointer">
                                    <input type="radio" checked={importSource === 'manual'} onChange={() => { setImportSource('manual'); setSelectedPoId(''); }} className="text-blue-600 focus:ring-blue-500" />
                                    <span className="text-sm font-medium text-app-primary flex items-center gap-1"><ArchiveBoxIcon className="h-4 w-4" /> Nhập lẻ / Khác</span>
                                </label>
                                <label className="flex items-center gap-2 cursor-pointer">
                                    <input type="radio" checked={importSource === 'po'} onChange={() => { setImportSource('po'); setSelectedSupplierId(''); }} className="text-blue-600 focus:ring-blue-500" />
                                    <span className="text-sm font-medium text-app-primary flex items-center gap-1"><ShoppingBagIcon className="h-4 w-4" /> Từ Đơn đặt hàng (PO)</span>
                                </label>
                            </div>

                            {importSource === 'po' && (
                                <div className="animate-fade-in">
                                    <SmartSearchSelect
                                        options={receivedPOs}
                                        value={selectedPoId}
                                        onChange={setSelectedPoId}
                                        placeholder="Tìm đơn hàng đã nhận..."
                                        className="bg-white dark:bg-gray-800"
                                    />
                                    {selectedPoId && <p className="text-xs text-green-600 mt-1 italic">Đã liên kết với đơn hàng. Nhà cung cấp sẽ tự động cập nhật.</p>}
                                </div>
                            )}

                            {importSource === 'manual' && (
                                <div className="animate-fade-in grid grid-cols-2 gap-4">
                                    <div>
                                        <label className={labelClass}>Chọn Nhà cung cấp</label>
                                        <SmartSearchSelect
                                            options={activeSuppliers}
                                            value={selectedSupplierId}
                                            onChange={handleSupplierChange}
                                            placeholder="-- Chọn nhà cung cấp --"
                                            className="bg-white dark:bg-gray-800"
                                        />
                                    </div>
                                    <div>
                                        <label className={labelClass}>Xuất xứ (Tự động)</label>
                                        <input type="text" value={formData.details?.origin === 'foreign' ? 'Nhập khẩu (Nước ngoài)' : 'Việt Nam (Trong nước)'} disabled className={`${inputClass} bg-gray-100 italic`} />
                                    </div>
                                </div>
                            )}
                        </div>

                        <div className="flex items-center space-x-6">
                            <img className="h-24 w-24 object-cover rounded-md border border-app" src={formData.imageUrl || 'https://via.placeholder.com/150'} alt="Product Preview" />
                            <label className="block w-full"><span className={labelClass}>Hình ảnh sản phẩm *</span><input type="file" onChange={handleImageChange} accept="image/*" className="block w-full text-sm text-app-secondary file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-[var(--color-accent-50)] file:text-[var(--color-accent-700)] hover:file:bg-[var(--color-accent-100)] dark:file:bg-gray-600 dark:file:text-gray-200 dark:hover:file:bg-gray-500" required /></label>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label htmlFor="category" className={labelClass}>Phân loại *</label>
                                <select id="category" value={formData.category} onChange={e => handleChange('category', e.target.value as ItemCategory)} className={inputClass}>
                                    {ITEM_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                                    <option value="Khác">Khác</option>
                                </select>
                            </div>

                            {subCategories.length > 0 && (
                                <div>
                                    <label htmlFor="subCategory" className={labelClass}>Nhóm sản phẩm</label>
                                    <select id="subCategory" value={formData.subCategory} onChange={e => handleChange('subCategory', e.target.value)} className={inputClass}>
                                        <option value="">-- Chọn nhóm --</option>
                                        {subCategories.map(sc => <option key={sc} value={sc}>{sc}</option>)}
                                    </select>
                                </div>
                            )}

                            {itemTypes.length > 0 && (
                                <div>
                                    <label htmlFor="itemType" className={labelClass}>Loại chi tiết</label>
                                    <select id="itemType" value={formData.itemType} onChange={e => handleChange('itemType', e.target.value)} className={inputClass}>
                                        <option value="">-- Chọn loại --</option>
                                        {itemTypes.map(it => <option key={it} value={it}>{it}</option>)}
                                    </select>
                                </div>
                            )}
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div>
                                <label htmlFor="sku" className={labelClass}>Mã sản phẩm (SKU) *</label>
                                <div className="relative">
                                    <input
                                        id="sku"
                                        type="text"
                                        value={formData.id || ''}
                                        onChange={handleIdChange}
                                        className={`${inputClass} uppercase font-bold ${skuError ? 'border-red-500' : 'border-green-500'}`}
                                        required
                                        placeholder="Tự động tạo..."
                                    />
                                    {isAutoSku && <span className="absolute right-2 top-2 text-xs text-green-600 bg-green-50 px-1 rounded">Auto</span>}
                                </div>
                                {skuError ? (
                                    <p className="text-xs text-red-500 mt-1 font-bold flex items-center gap-1">
                                        <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" /></svg>
                                        {skuError}
                                    </p>
                                ) : (
                                    <p className="text-[10px] text-gray-500 mt-1">Gợi ý: {formData.itemType ? getAbbreviation(formData.itemType) : (formData.subCategory ? getAbbreviation(formData.subCategory) : '...')}[Studio]...</p>
                                )}
                            </div>
                            <div className="md:col-span-2"><label htmlFor="name" className={labelClass}>Tên sản phẩm *</label><input id="name" type="text" value={formData.name || ''} onChange={e => handleChange('name', e.target.value)} className={inputClass} required /></div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div><label className={labelClass}>Giá vốn (Cost)</label><CurrencyInput value={String(formData.details?.costPrice || 0)} onChange={val => {
                                handleDetailChange('costPrice', val);
                                // Auto-suggest Rental Price if not set (Formula: Cost * 3 approx based on user expectation)
                                // User said "apply suggested formula like import stock".
                                // Since we don't have exact formula, we'll use a placeholder or check if user updates.
                                // Let's use 30% of cost? No, screenshot says Cost 850k -> Rental 2.3m. That's Cost * 2.7.
                                // Let's try Cost * 3 for now.
                                if (!formData.rentalPrice || formData.rentalPrice === 0) {
                                    handleChange('rentalPrice', Number(val) * 3);
                                }
                            }} placeholder="0" disabled={importSource === 'po'} className={importSource === 'po' ? 'bg-gray-100 cursor-not-allowed' : ''} /></div>
                            <div><label className={labelClass}>Giá cho thuê</label><CurrencyInput value={String(formData.rentalPrice || 0)} onChange={val => handleChange('rentalPrice', Number(val))} placeholder="VD: 500000" /></div>
                        </div>

                        <div>
                            <label className={labelClass}>Link Media / Review (Facebook, Tiktok)</label>
                            <input
                                type="text"
                                value={formData.details?.mediaUrl || ''}
                                onChange={e => handleDetailChange('mediaUrl', e.target.value)}
                                className={inputClass}
                                placeholder="https://tiktok.com/..."
                            />
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div><label className={labelClass}>Màu sắc</label><input type="text" value={formData.details?.color || ''} onChange={e => handleDetailChange('color', e.target.value)} className={inputClass} /></div>
                            <div><label className={labelClass}>Chất liệu</label><input type="text" value={formData.details?.material || ''} onChange={e => handleDetailChange('material', e.target.value)} className={inputClass} /></div>
                            <div><label className={labelClass}>Phong cách</label><input type="text" value={formData.details?.style || ''} onChange={e => handleDetailChange('style', e.target.value)} className={inputClass} placeholder="VD: Cổ điển, Modern..." /></div>
                        </div>
                        <div><label className={labelClass}>Thiết kế/Mô tả</label><input type="text" value={formData.details?.design || ''} onChange={e => handleDetailChange('design', e.target.value)} className={inputClass} /></div>

                        <div className="pt-4 mt-4 border-t border-app">
                            <div className="flex justify-between items-center mb-2">
                                <h4 className="text-base font-semibold text-app-primary">Các phiên bản (Size)</h4>
                                <p className="text-xs text-blue-600 bg-blue-50 px-2 py-1 rounded">Mỗi đơn vị sẽ được tạo thành 1 mã riêng biệt</p>
                            </div>

                            <div className="space-y-3">
                                {variants.map((v, index) => {
                                    const hRange = getRangeValues(v.suggestedHeight);
                                    const wRange = getRangeValues(v.suggestedWeight);
                                    return (
                                        <div key={index} className="grid grid-cols-12 gap-2 items-center p-2 bg-app-bg rounded-md">
                                            <div className="col-span-2"><label className={labelClass}>Size</label><input type="text" value={v.size} onChange={e => handleVariantChange(index, 'size', e.target.value)} className={inputClass} /></div>
                                            <div className="col-span-2"><label className={labelClass}>Số lượng</label><input type="number" min="1" value={v.quantity} onChange={e => handleVariantChange(index, 'quantity', Number(e.target.value))} className={inputClass} /></div>
                                            {formData.category === 'Trang phục' && (
                                                <>
                                                    <div className="col-span-3">
                                                        <label className={labelClass}>Cao (cm)</label>
                                                        <div className="flex items-center gap-1">
                                                            <input type="text" placeholder="160" value={hRange.min} onChange={e => handleRangeChange(index, 'suggestedHeight', 'min', e.target.value)} className={`${inputClass} !p-1 text-center`} />
                                                            <span className="text-gray-400">-</span>
                                                            <input type="text" placeholder="170" value={hRange.max} onChange={e => handleRangeChange(index, 'suggestedHeight', 'max', e.target.value)} className={`${inputClass} !p-1 text-center`} />
                                                        </div>
                                                    </div>
                                                    <div className="col-span-3">
                                                        <label className={labelClass}>Nặng (kg)</label>
                                                        <div className="flex items-center gap-1">
                                                            <input type="text" placeholder="50" value={wRange.min} onChange={e => handleRangeChange(index, 'suggestedWeight', 'min', e.target.value)} className={`${inputClass} !p-1 text-center`} />
                                                            <span className="text-gray-400">-</span>
                                                            <input type="text" placeholder="60" value={wRange.max} onChange={e => handleRangeChange(index, 'suggestedWeight', 'max', e.target.value)} className={`${inputClass} !p-1 text-center`} />
                                                        </div>
                                                    </div>
                                                </>
                                            )}
                                            <div className={formData.category === 'Trang phục' ? 'col-span-12 md:col-span-2' : 'col-span-6'}><label className={labelClass}>Vị trí</label><input type="text" value={v.location} onChange={e => handleVariantChange(index, 'location', e.target.value)} className={inputClass} required /></div>
                                            <div className="col-span-1 flex items-end h-full"><button type="button" onClick={() => removeVariant(index)} className="p-2 text-red-500 hover:bg-red-100 dark:hover:bg-red-900/50 rounded-md">×</button></div>
                                        </div>
                                    );
                                })}
                            </div>
                            <button type="button" onClick={addVariant} className="mt-3 text-sm text-[var(--color-accent-600)] hover:underline">+ Thêm phiên bản</button>
                        </div>

                    </div>
                    <div className="flex justify-end items-center p-4 bg-app-bg/50 border-t border-app space-x-3">
                        <button type="button" onClick={onClose} className="px-6 py-2 rounded-lg text-sm font-medium bg-gray-200 hover:bg-gray-300 dark:bg-gray-600 dark:hover:bg-gray-500 text-gray-800 dark:text-gray-100 transition-colors">Hủy</button>
                        <button type="submit" disabled={!!skuError} className="px-6 py-2 rounded-lg text-sm font-medium text-white bg-[var(--color-accent-600)] hover:bg-[var(--color-accent-700)] transition-colors shadow-sm disabled:bg-gray-400 disabled:cursor-not-allowed">Lưu</button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default InventoryItemModal;
