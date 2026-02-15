
import React, { useState, useEffect, useRef } from 'react';
import { PurchaseOrder, InventoryItem, ItemCategory } from '../../../types';
import { calculatePOValue } from '../../../utils/financialUtils';
import CurrencyInput from '../../../components/CurrencyInput';
import { useSettings, useInventory } from '../../../contexts/AppContext';
import { getVietnamDateString } from '../../../utils/dateUtils';
import { PhotoIcon, LinkIcon, ExclamationTriangleIcon } from '../../contracts/components/shared/Icons';
import { uploadImage } from '../../../services/uploadService';
import { getAbbreviation } from '../../../utils/textUtils';
import { ITEM_CATEGORIES, COSTUME_GROUPS, ACCESSORY_ITEMS } from '../../../constants';
import BatchPrintLabelModal from './BatchPrintLabelModal';

interface ImportStockModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: (updatedOrder: PurchaseOrder, inventoryDataList: any[]) => void;
    order: PurchaseOrder;
    onPrintLabels?: (items: InventoryItem[]) => void;
}

interface InventoryConfig {
    sku: string;
    groupSku?: string; // Parent SKU for paired items (e.g., SS-ADBL-01)
    rentalPrice: number;
    imageUrl: string | null;
    location: string;
    isDuplicate: boolean;
    category: ItemCategory | 'Khác';
    subCategory: string;
    itemType: string;
    customSubCategory: string;
    customItemType: string;
    mediaUrl: string;
    manufacturer: string;
    style: string;
    color: string;
    material: string;
    design: string;
    rentalPriceMale?: number;
    rentalPriceFemale?: number;
}

const ImportStockModal: React.FC<ImportStockModalProps> = ({ isOpen, onClose, onSave, order, onPrintLabels }) => {
    const { studioInfo } = useSettings();
    const { inventoryItems, suppliers } = useInventory();

    // Auto-fill manufacturer from supplier info
    const supplier = suppliers.find(s => s.id === order.supplierId);
    const originLabel = order.origin === 'foreign' ? 'Nước ngoài' : 'Trong nước';
    const supplierManufacturer = supplier ? `${supplier.name} (${originLabel})` : '';

    const [inventoryConfigs, setInventoryConfigs] = useState<Record<number, InventoryConfig>>({});
    const [stagingItems, setStagingItems] = useState<any[]>([]);
    const [isSuccessStep, setIsSuccessStep] = useState(false);
    const [savedItemsForPrint, setSavedItemsForPrint] = useState<InventoryItem[]>([]);
    const [showPrintModal, setShowPrintModal] = useState(false);
    const [previewImage, setPreviewImage] = useState<string | null>(null);
    const [initError, setInitError] = useState<string | null>(null);

    const itemImageInputRef = useRef<HTMLInputElement>(null);
    const [activeImageUploadIndex, setActiveImageUploadIndex] = useState<number | null>(null);

    // Initialize staging items and configs
    useEffect(() => {
        if (!isOpen) return;

        try {
            setInitError(null);
            const expandedItems: any[] = [];
            const initialConfigs: Record<number, InventoryConfig> = {};

            // Expand PO items (handle pair splitting)
            const orderItems = order?.items || [];

            orderItems.forEach((poItem) => {
                if (!poItem) return;

                const poSub = poItem.subCategory || '';

                // Check for Pair items that need splitting
                if (poSub && typeof poSub === 'string' && poSub.includes('Áo dài cặp')) {
                    const isWedding = poSub.includes('CD CR') || poSub.includes('Cô dâu');
                    const variants = poItem.variants || [];

                    // FILTER variants by gender - each variant already has gender='male' or 'female'
                    const maleVariants = variants
                        .filter((v: any) => v.gender === 'male')
                        .map((v: any) => ({
                            size: v.size || 'FS',
                            quantity: v.quantity || 1,
                            suggestedHeight: v.suggestedHeight || '',
                            suggestedWeight: v.suggestedWeight || '',
                            gender: 'male' as const,
                        }));

                    const femaleVariants = variants
                        .filter((v: any) => v.gender === 'female')
                        .map((v: any) => ({
                            size: v.size || 'FS',
                            quantity: v.quantity || 1,
                            suggestedHeight: v.suggestedHeight || '',
                            suggestedWeight: v.suggestedWeight || '',
                            gender: 'female' as const,
                        }));

                    // Determine itemType based on wedding or not
                    const maleItemType = isWedding ? 'Áo dài chú rể' : 'Áo dài bê lễ Nam';
                    const femaleItemType = isWedding ? 'Áo dài cô dâu' : 'Áo dài bê lễ nữ';

                    // Male item - subCategory is the GROUP ('Áo dài'), itemType is the SPECIFIC type
                    expandedItems.push({
                        ...poItem,
                        name: `${poItem.name} ${isWedding ? '(Chú rể)' : '(Nam)'}`,
                        subCategory: 'Áo dài',
                        itemType: maleItemType,
                        variants: maleVariants,
                        isSplit: true,
                        gender: 'male',
                    });

                    // Female item
                    expandedItems.push({
                        ...poItem,
                        name: `${poItem.name} ${isWedding ? '(Cô dâu)' : '(Nữ)'}`,
                        subCategory: 'Áo dài',
                        itemType: femaleItemType,
                        variants: femaleVariants,
                        isSplit: true,
                        gender: 'female',
                    });
                } else {
                    expandedItems.push(poItem);
                }
            });

            setStagingItems(expandedItems);

            // Create configs for each expanded item
            expandedItems.forEach((item, idx) => {
                if (!item) return;

                let category = (item.category as ItemCategory) || 'Trang phục';
                let subCat = item.subCategory || '';
                let itemTypeStr = item.itemType || '';

                // --- AUTO CORRECTION: Check hierarchy (Fixing User Report) ---
                if (category === 'Trang phục') {
                    // Check if subCat is actually a Child Item (e.g. "Váy Cưới" instead of "Váy")
                    const foundGroupKey = Object.keys(COSTUME_GROUPS).find(groupKey =>
                        COSTUME_GROUPS[groupKey].includes(subCat)
                    );

                    if (foundGroupKey) {
                        // Found parent! Remap.
                        // e.g. subCat="Váy Cưới" -> foundGroupKey="Váy"
                        if (!itemTypeStr) {
                            itemTypeStr = subCat; // Move "Váy Cưới" to ItemType
                        }
                        subCat = foundGroupKey; // Set SubCat to "Váy"
                    }
                }

                // Check for existing inventory item (ignoring temp IDs)
                const existing = inventoryItems.find(inv =>
                    inv && inv.name && item.name &&
                    inv.name.toLowerCase() === item.name.toLowerCase() &&
                    !inv.id.startsWith('item-')
                );

                if (existing) {
                    initialConfigs[idx] = {
                        sku: existing.id,
                        rentalPrice: existing.rentalPrice || 0,
                        imageUrl: existing.imageUrl || null,
                        location: existing.variants?.[0]?.location || '',
                        isDuplicate: true,
                        category: existing.category,
                        subCategory: existing.subCategory || '',
                        itemType: existing.itemType || '',
                        customSubCategory: '',
                        customItemType: '',
                        mediaUrl: existing.details?.mediaUrl || '',
                        manufacturer: existing.details?.manufacturer || '',
                        style: existing.details?.style || '',
                        color: existing.details?.color || '',
                        material: existing.details?.material || '',
                        design: existing.details?.design || '',
                    };
                } else {
                    // Generate new SKU
                    const studioPrefix = getAbbreviation(studioInfo?.name || 'Studio');
                    // const itemTypeStr = item.itemType || ''; // Using corrected variable from outer scope
                    const genderFlag = item.gender; // 'male' or 'female' from split logic

                    // Special SKU format for Áo dài bê lễ
                    // Format: SS-BLT-01 (Nam/Trai) or SS-BLG-01 (Nữ/Gái)
                    // Paired items (Nam + Nữ from same order) share the same sequence number
                    if (itemTypeStr.includes('Áo dài bê lễ')) {
                        const genderSuffix = genderFlag === 'male' ? 'T' : 'G'; // T = Trai, G = Gái
                        const skuPrefix = `${studioPrefix}BL${genderSuffix}`;

                        // Count existing PAIRS in inventory (max of T and G counts)
                        const existingTCount = inventoryItems.filter(inv => inv.id?.startsWith(`${studioPrefix}BLT`)).length;
                        const existingGCount = inventoryItems.filter(inv => inv.id?.startsWith(`${studioPrefix}BLG`)).length;
                        const existingPairCount = Math.max(existingTCount, existingGCount);

                        // For paired items, use Math.floor(idx/2) so both Male and Female get same sequence
                        const pairIndex = Math.floor(idx / 2);
                        const seqNumber = String(existingPairCount + 1 + pairIndex).padStart(2, '0');
                        const newSku = `${skuPrefix}${seqNumber}`;

                        // Group SKU for the pair (e.g., SSADBL01)
                        const groupSku = `${studioPrefix}ADBL${seqNumber}`;

                        initialConfigs[idx] = {
                            sku: newSku,
                            groupSku: groupSku,
                            rentalPrice: 0, // Áo dài bê lễ - không gợi ý giá
                            imageUrl: null,
                            location: '',
                            isDuplicate: false,
                            category: category,
                            subCategory: subCat,
                            itemType: itemTypeStr,
                            customSubCategory: '',
                            customItemType: '',
                            mediaUrl: '',
                            manufacturer: item.manufacturer || supplierManufacturer,
                            style: item.style || '',
                            color: item.color || '',
                            material: item.material || '',
                            design: item.design || '',
                        };
                    } else if (itemTypeStr.includes('Áo dài chú rể') || itemTypeStr.includes('Áo dài cô dâu')) {
                        // Áo dài cô dâu / chú rể: SSADCR01 or SSADCD01
                        const typeSuffix = genderFlag === 'male' ? 'CR' : 'CD';
                        const skuPrefix = `${studioPrefix}AD${typeSuffix}`;

                        // Count existing PAIRS (max of CR and CD counts)
                        const existingCRCount = inventoryItems.filter(inv => inv.id?.startsWith(`${studioPrefix}ADCR`)).length;
                        const existingCDCount = inventoryItems.filter(inv => inv.id?.startsWith(`${studioPrefix}ADCD`)).length;
                        const existingPairCount = Math.max(existingCRCount, existingCDCount);

                        const pairIndex = Math.floor(idx / 2);
                        const seqNumber = String(existingPairCount + 1 + pairIndex).padStart(2, '0');
                        const newSku = `${skuPrefix}${seqNumber}`;

                        // Group SKU for CD/CR pair (e.g., SSADCDCR01)
                        const groupSku = `${studioPrefix}ADCDCR${seqNumber}`;

                        initialConfigs[idx] = {
                            sku: newSku,
                            groupSku: groupSku,
                            rentalPrice: 0, // Áo dài CD/CR - không gợi ý giá
                            imageUrl: null,
                            location: '',
                            isDuplicate: false,
                            category: category,
                            subCategory: subCat,
                            itemType: itemTypeStr,
                            customSubCategory: '',
                            customItemType: '',
                            mediaUrl: '',
                            manufacturer: item.manufacturer || supplierManufacturer,
                            style: item.style || '',
                            color: item.color || '',
                            material: item.material || '',
                            design: item.design || '',
                        };
                    } else if (itemTypeStr === 'Váy Cưới' || (subCat === 'Váy' && itemTypeStr === 'Váy Cưới')) {
                        // Váy Cưới: SSVC01, SSVC02, ... with sequential numbering
                        const skuPrefix = `${studioPrefix}VC`;
                        const existingVCCount = inventoryItems.filter(inv => inv.id?.startsWith(skuPrefix)).length;
                        const seqNumber = String(existingVCCount + 1).padStart(2, '0');
                        const newSku = `${skuPrefix}${seqNumber}`;

                        initialConfigs[idx] = {
                            sku: newSku,
                            rentalPrice: (item.price || 0) * 3, // Váy Cưới: gợi ý x3 giá nhập
                            imageUrl: null,
                            location: '',
                            isDuplicate: false,
                            category: category,
                            subCategory: subCat || 'Váy',
                            itemType: 'Váy Cưới',
                            customSubCategory: '',
                            customItemType: '',
                            mediaUrl: '',
                            manufacturer: item.manufacturer || supplierManufacturer,
                            style: item.style || '',
                            color: item.color || '',
                            material: item.material || '',
                            design: item.design || '',
                        };
                    } else {
                        // Default SKU format for other items (no dashes)
                        const typeForSku = itemTypeStr || subCat || category;
                        const typePrefix = getAbbreviation(typeForSku);
                        const existingCount = inventoryItems.filter(inv => inv.id?.startsWith(`${studioPrefix}${typePrefix}`)).length;
                        const seqNumber = String(existingCount + 1).padStart(2, '0');
                        const newSku = `${studioPrefix}${typePrefix}${seqNumber}`;

                        // Gợi ý giá thuê cho trang phục: x3 nếu subCat là Váy
                        const suggestedRental = (subCat === 'Váy') ? (item.price || 0) * 3 : 0;

                        initialConfigs[idx] = {
                            sku: newSku,
                            rentalPrice: suggestedRental,
                            imageUrl: null,
                            location: '',
                            isDuplicate: false,
                            category: category,
                            subCategory: subCat,
                            itemType: itemTypeStr,
                            customSubCategory: '',
                            customItemType: '',
                            mediaUrl: '',
                            manufacturer: item.manufacturer || supplierManufacturer,
                            style: item.style || '',
                            color: item.color || '',
                            material: item.material || '',
                            design: item.design || '',
                        };
                    }
                }
            });

            setInventoryConfigs(initialConfigs);

        } catch (error) {
            console.error('ImportStockModal init error:', error);
            setInitError(error instanceof Error ? error.message : 'Lỗi khởi tạo modal');
        }
    }, [isOpen, order, inventoryItems, studioInfo]);

    // Handle config change
    const handleConfigChange = (idx: number, field: keyof InventoryConfig, value: any) => {
        setInventoryConfigs(prev => ({
            ...prev,
            [idx]: { ...prev[idx], [field]: value }
        }));
    };

    // Handle image upload
    const triggerItemImageUpload = (idx: number) => {
        setActiveImageUploadIndex(idx);
        itemImageInputRef.current?.click();
    };

    const [itemImageUploading, setItemImageUploading] = useState(false);
    const handleItemImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file && activeImageUploadIndex !== null) {
            setItemImageUploading(true);
            try {
                const url = await uploadImage(file, 'inventory');
                handleConfigChange(activeImageUploadIndex, 'imageUrl', url);
            } catch (error) {
                console.error('Upload failed:', error);
                alert('Upload ảnh thất bại. Vui lòng thử lại.');
            } finally {
                setItemImageUploading(false);
            }
        }
        e.target.value = '';
    };

    // Check payment status - calculate balance correctly
    const poValue = calculatePOValue(order);
    const totalPaid = (order.deposit || 0) + (order.finalPayment || 0);
    const balance = poValue.totalAmount - totalPaid;
    const isFullyPaid = balance <= 0;

    // Check if can submit
    const canSubmit = isFullyPaid && stagingItems.length > 0;

    // Handle submit
    const handleSubmit = () => {
        // Build inventory data list for processing
        // We will construct fully formed InventoryItem objects here
        const newInventoryItems: InventoryItem[] = [];

        stagingItems.forEach((item, idx) => {
            const config = inventoryConfigs[idx];
            if (!item || !config) return;

            // Use the Configured SKU as the Item ID
            const newItemId = config.sku;

            // Process Variants to add Pieces (Individual QR Codes)
            const processedVariants = item.variants.map((v: any) => {
                const qty = v.quantity || 1;

                // If pieces already exist (re-import?), keep them via check, but here we assume new import needs generation
                // Or if user manually created them.
                // For simplified flow, we regenerate if missing.

                let pieces: any[] = v.pieces || [];
                if (pieces.length === 0) {
                    for (let i = 1; i <= qty; i++) {
                        const seq = String(i).padStart(2, '0');
                        const pieceId = `${newItemId}-${v.size || 'FS'}-${seq}`;
                        pieces.push({
                            id: pieceId, // Unique QR
                            status: 'Sẵn sàng',
                            location: config.location || v.location || 'Kho Lễ Tân',
                            notes: ''
                        });
                    }
                }

                // Ensure variant has a proper ID for QR functionality
                const variantId = v.id || `${newItemId}-${v.size || 'FS'}`;

                return {
                    ...v,
                    id: variantId, // Ensure variant has ID
                    pieces,
                    location: config.location || v.location,
                    status: 'Sẵn sàng' as const,
                    originalLocation: config.location || v.location || 'Kho Lễ Tân'
                };
            });

            const newItem: InventoryItem = {
                ...item,
                id: newItemId, // CORRECT ID
                name: item.name,
                category: config.category,
                subCategory: config.subCategory,
                itemType: config.itemType,
                groupSku: config.groupSku, // Ensure groupSku is saved
                rentalPrice: config.rentalPrice,
                imageUrl: config.imageUrl || item.imageUrl,
                variants: processedVariants, // Use processed variants with pieces
                details: {
                    color: config.color || item.color || '',
                    material: config.material || item.material || '',
                    design: config.design || item.design || '',
                    style: config.style || item.style || '',
                    manufacturer: config.manufacturer || item.manufacturer || '',
                    mediaUrl: config.mediaUrl || '',
                },
                usageHistory: { past: [], future: [] },
                editHistory: [
                    {
                        date: new Date().toISOString(),
                        user: 'Admin', // In real app, use user context
                        team: 'System',
                        field: 'Nhập kho',
                        oldValue: '',
                        newValue: `Nhập kho từ PO: ${order.id}`
                    }
                ]
            };

            newInventoryItems.push(newItem);
        });

        // Save items via parent callback (calls handleReceiveSave -> updates InventoryContext)
        // UPDATE: Force status to 'completed' here so parent knows it's done.
        const completedOrder = {
            ...order,
            status: 'Đã nhận' as const,
            isInventoryImported: true,
            receivedDate: getVietnamDateString()
        };
        onSave(completedOrder, newInventoryItems);

        // Update PO status to 'completed' happens in parent or we can do it if needed?
        // Parent handleImportStock calls onReceiveSave. 
        // ImportStockModal doesn't seem to trigger PO status update directly aside from passing updated order?
        // Actually handleImportStock (in PurchaseOrders) calls onReceiveSave.
        // We generally pass the updated Order if we changed it. Here we didn't change the order structure itself, 
        // but the parent might update status. 
        // Actually, let's assume parent handles status if we pass the order.

        alert("Nhập kho thành công!");

        // Store items for print and show print modal
        setSavedItemsForPrint(newInventoryItems);
        setIsSuccessStep(true);
        setShowPrintModal(true);
    };

    if (!isOpen) return null;

    const inputClass = "block w-full rounded-md border-app bg-app-card shadow-sm focus:border-[var(--color-accent-500)] focus:ring-[var(--color-accent-500)] sm:text-sm p-2 text-app-primary";
    const labelClass = "block text-xs font-bold text-gray-500 uppercase mb-1";

    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 z-[60] flex justify-center items-center p-4">
            <div className="bg-app-card rounded-lg shadow-xl w-full max-w-6xl m-4 flex flex-col max-h-[90vh]" onClick={e => e.stopPropagation()}>

                {/* Header */}
                <div className="p-6 border-b border-app flex justify-between items-start">
                    <div>
                        <h3 className="text-xl font-bold text-app-primary">Nhập Kho Sản Phẩm (Bước 2)</h3>
                        <p className="text-sm text-app-secondary">Đối chiếu với ảnh kiện hàng thực tế để nhập thông tin sản phẩm.</p>
                        <span className="text-xs font-bold text-purple-600 bg-purple-50 px-2 py-0.5 rounded border border-purple-100 mt-1 inline-block">
                            Nguồn gốc: {order.origin === 'foreign' ? 'Nhập khẩu' : 'Việt Nam'}
                        </span>
                    </div>
                    {order.packageImageUrl && (
                        <div className="flex flex-col items-center cursor-pointer" onClick={() => setPreviewImage(order.packageImageUrl!)}>
                            <span className="text-[10px] font-bold uppercase text-gray-500 mb-1">Ảnh Kiện hàng</span>
                            <img src={order.packageImageUrl} className="h-16 w-16 object-cover rounded border" alt="Package" />
                        </div>
                    )}
                </div>

                {/* Content */}
                <div className="p-6 space-y-4 overflow-y-auto flex-grow bg-gray-100 dark:bg-gray-900/50">

                    {/* Error Display */}
                    {initError && (
                        <div className="p-4 bg-red-100 border border-red-300 rounded text-red-700">
                            <strong>Lỗi:</strong> {initError}
                        </div>
                    )}

                    {/* Payment Warning */}
                    {!isFullyPaid && (
                        <div className="p-4 bg-red-50 border border-red-200 rounded-lg flex items-start gap-3">
                            <ExclamationTriangleIcon className="h-6 w-6 text-red-600 shrink-0" />
                            <div>
                                <h4 className="font-bold text-red-800 text-sm">Chưa đủ điều kiện nhập kho</h4>
                                <p className="text-sm text-red-700">Vui lòng thanh toán hết công nợ trước.</p>
                            </div>
                        </div>
                    )}

                    <input type="file" ref={itemImageInputRef} onChange={handleItemImageUpload} accept="image/*" className="hidden" />

                    {/* Items List */}
                    <div className={`space-y-4 ${!isFullyPaid ? 'opacity-50 pointer-events-none' : ''}`}>
                        {stagingItems.length === 0 && (
                            <div className="text-center py-8 text-gray-500">Không có sản phẩm nào.</div>
                        )}

                        {stagingItems.map((item, idx) => {
                            if (!item) {
                                return (
                                    <div key={`null-${idx}`} className="p-4 bg-red-100 border border-red-300 rounded text-red-700">
                                        ❌ Lỗi: Sản phẩm tại vị trí {idx + 1} bị trống
                                    </div>
                                );
                            }

                            const config = inventoryConfigs[idx];
                            if (!config) {
                                return (
                                    <div key={`loading-${idx}`} className="h-32 bg-gray-200 rounded animate-pulse" />
                                );
                            }

                            const itemName = item.name || 'Không tên';
                            const itemVariants = item.variants || [];
                            let subCategories = config.category === 'Trang phục' ? [...Object.keys(COSTUME_GROUPS)] : (config.category === 'Phụ kiện' ? [...ACCESSORY_ITEMS] : []);
                            if (config.subCategory && !subCategories.includes(config.subCategory)) {
                                subCategories.push(config.subCategory);
                            }

                            let itemTypes = (config.subCategory && COSTUME_GROUPS[config.subCategory]) ? [...COSTUME_GROUPS[config.subCategory]] : [];
                            if (config.itemType && !itemTypes.includes(config.itemType)) {
                                itemTypes.push(config.itemType);
                            }

                            // Check if this is the first item of a pair (male item, even index)
                            const isFirstOfPair = config.groupSku && idx % 2 === 0;

                            return (
                                <div key={`item-${idx}`}>
                                    {/* Group Header for Paired Items */}
                                    {isFirstOfPair && (
                                        <div className="mb-3 p-3 bg-gradient-to-r from-purple-100 to-purple-50 border border-purple-200 rounded-lg">
                                            <div className="flex items-center gap-3">
                                                <span className="text-xs font-bold text-purple-600 uppercase">Nhóm Cặp</span>
                                                <span className="px-3 py-1 bg-purple-600 text-white font-mono font-bold text-sm rounded">
                                                    {config.groupSku}
                                                </span>
                                                <span className="text-xs text-purple-500">
                                                    (Gồm 2 sản phẩm bên dưới)
                                                </span>
                                            </div>
                                        </div>
                                    )}

                                    <div className={`flex flex-col md:flex-row gap-4 p-4 border border-app rounded-lg bg-white dark:bg-gray-800 shadow-sm relative ${config.groupSku ? 'ml-4 border-l-4 border-l-purple-300' : ''}`}>

                                        {config.isDuplicate && (
                                            <div className="absolute top-2 right-2 px-2 py-1 bg-blue-100 text-blue-700 text-[10px] font-bold rounded">
                                                CẬP NHẬT SP CŨ
                                            </div>
                                        )}

                                        {/* Image Upload */}
                                        <div className="w-full md:w-36 flex-shrink-0 flex items-center justify-center">
                                            <div
                                                className={`w-28 h-28 rounded-lg border-2 border-dashed flex items-center justify-center overflow-hidden cursor-pointer ${config.imageUrl ? 'border-green-300' : 'border-red-300 bg-red-50'}`}
                                                onClick={() => triggerItemImageUpload(idx)}
                                            >
                                                {config.imageUrl ? (
                                                    <img src={config.imageUrl} alt={itemName} className="w-full h-full object-cover" />
                                                ) : (
                                                    <div className="text-center p-2">
                                                        <PhotoIcon className="w-8 h-8 text-red-400 mx-auto" />
                                                        <span className="text-[10px] text-red-500 font-bold block">Tải ảnh</span>
                                                    </div>
                                                )}
                                            </div>
                                        </div>

                                        {/* Details Grid */}
                                        <div className="flex-grow grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">

                                            {/* Name */}
                                            <div className="col-span-full">
                                                <label className={labelClass}>Tên sản phẩm</label>
                                                <input type="text" value={itemName} className={`${inputClass} font-bold`} readOnly />
                                            </div>

                                            {/* Category */}
                                            <div>
                                                <label className={labelClass}>Danh mục</label>
                                                <select
                                                    value={config.category}
                                                    onChange={e => handleConfigChange(idx, 'category', e.target.value as ItemCategory)}
                                                    className={inputClass}
                                                    disabled={config.isDuplicate}
                                                >
                                                    {ITEM_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                                                    <option value="Khác">Khác</option>
                                                </select>
                                            </div>

                                            {/* Sub Category */}
                                            <div>
                                                <label className={labelClass}>Nhóm hàng</label>
                                                <select
                                                    value={config.subCategory}
                                                    onChange={e => handleConfigChange(idx, 'subCategory', e.target.value)}
                                                    className={inputClass}
                                                    disabled={config.isDuplicate}
                                                >
                                                    <option value="">-- Chọn --</option>
                                                    {subCategories.map(sc => <option key={sc} value={sc}>{sc}</option>)}
                                                </select>
                                            </div>

                                            {/* Item Type */}
                                            <div>
                                                <label className={labelClass}>Loại chi tiết</label>
                                                <select
                                                    value={config.itemType}
                                                    onChange={e => handleConfigChange(idx, 'itemType', e.target.value)}
                                                    className={inputClass}
                                                    disabled={config.isDuplicate || itemTypes.length === 0}
                                                >
                                                    <option value="">-- Chọn --</option>
                                                    {itemTypes.map(it => <option key={it} value={it}>{it}</option>)}
                                                </select>
                                            </div>

                                            {/* SKU */}
                                            <div>
                                                <label className={labelClass}>
                                                    Mã SKU {config.groupSku ? <span className="text-purple-500">(Con)</span> : ''}
                                                </label>
                                                <input
                                                    type="text"
                                                    value={config.sku}
                                                    onChange={e => handleConfigChange(idx, 'sku', e.target.value)}
                                                    className={`${inputClass} font-mono ${config.groupSku ? 'border-purple-300' : ''}`}
                                                    disabled={config.isDuplicate}
                                                />
                                            </div>

                                            {/* Rental Price */}
                                            <div>
                                                <label className={labelClass}>Giá thuê</label>
                                                <CurrencyInput
                                                    value={String(config.rentalPrice || 0)}
                                                    onChange={(val) => handleConfigChange(idx, 'rentalPrice', parseInt(val) || 0)}
                                                    className={inputClass}
                                                />
                                            </div>

                                            {/* Location */}
                                            <div>
                                                <label className={labelClass}>Vị trí kho</label>
                                                <input
                                                    type="text"
                                                    value={config.location}
                                                    onChange={e => handleConfigChange(idx, 'location', e.target.value)}
                                                    className={inputClass}
                                                    placeholder="Kệ A1..."
                                                />
                                            </div>

                                            {/* --- ADDED DETAILS --- */}
                                            {/* Design */}
                                            <div>
                                                <label className={labelClass}>Thiết kế</label>
                                                <input
                                                    type="text"
                                                    value={config.design}
                                                    onChange={e => handleConfigChange(idx, 'design', e.target.value)}
                                                    className={inputClass}
                                                    placeholder="Cổ trang, ..."
                                                />
                                            </div>

                                            {/* Style */}
                                            <div>
                                                <label className={labelClass}>Kiểu dáng</label>
                                                <input
                                                    type="text"
                                                    value={config.style}
                                                    onChange={e => handleConfigChange(idx, 'style', e.target.value)}
                                                    className={inputClass}
                                                    placeholder="A-line, ..."
                                                />
                                            </div>

                                            {/* Color */}
                                            <div>
                                                <label className={labelClass}>Màu sắc</label>
                                                <input
                                                    type="text"
                                                    value={config.color}
                                                    onChange={e => handleConfigChange(idx, 'color', e.target.value)}
                                                    className={inputClass}
                                                />
                                            </div>

                                            {/* Material */}
                                            <div>
                                                <label className={labelClass}>Chất liệu</label>
                                                <input
                                                    type="text"
                                                    value={config.material}
                                                    onChange={e => handleConfigChange(idx, 'material', e.target.value)}
                                                    className={inputClass}
                                                />
                                            </div>

                                            {/* Manufacturer */}
                                            <div>
                                                <label className={labelClass}>Nhà sản xuất</label>
                                                <input
                                                    type="text"
                                                    value={config.manufacturer}
                                                    onChange={e => handleConfigChange(idx, 'manufacturer', e.target.value)}
                                                    className={inputClass}
                                                />
                                            </div>

                                            {/* Sizes Display with Height/Weight hints */}
                                            <div className="lg:col-span-2">
                                                <label className={labelClass}>Kích thước & Số lượng</label>
                                                <div className="flex flex-wrap gap-2 mt-1">
                                                    {itemVariants.length > 0 ? itemVariants.map((v: any, vIdx: number) => {
                                                        const hasBodyHint = v.suggestedHeight || v.suggestedWeight;
                                                        const bodyHint = hasBodyHint
                                                            ? `${v.suggestedHeight || '?'}cm / ${v.suggestedWeight || '?'}kg`
                                                            : null;

                                                        return (
                                                            <div key={vIdx} className="flex flex-col items-center">
                                                                <span className="px-3 py-1.5 bg-blue-50 text-blue-800 text-xs rounded-lg border border-blue-200 font-bold">
                                                                    {v.size || 'FS'} × {v.quantity || 1}
                                                                </span>
                                                                {bodyHint && (
                                                                    <span className="text-[10px] text-gray-500 mt-0.5 italic">
                                                                        {bodyHint}
                                                                    </span>
                                                                )}
                                                            </div>
                                                        );
                                                    }) : <span className="text-gray-400 text-xs">Không có</span>}
                                                </div>
                                            </div>

                                            {/* Media URL */}
                                            <div className="lg:col-span-2">
                                                <label className={labelClass}>Link Review</label>
                                                <div className="relative">
                                                    <input
                                                        type="text"
                                                        value={config.mediaUrl}
                                                        onChange={e => handleConfigChange(idx, 'mediaUrl', e.target.value)}
                                                        className={`${inputClass} pl-7`}
                                                        placeholder="https://..."
                                                    />
                                                    <LinkIcon className="h-4 w-4 text-gray-400 absolute top-2.5 left-2" />
                                                </div>
                                            </div>

                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* Footer */}
                <div className="flex justify-end items-center p-4 bg-app-bg/50 border-t border-app space-x-3 rounded-b-lg">
                    <button onClick={onClose} className="px-6 py-2 rounded-lg text-sm font-medium bg-gray-200 hover:bg-gray-300">
                        Để sau
                    </button>
                    <button
                        onClick={handleSubmit}
                        disabled={!canSubmit}
                        className={`px-6 py-2 rounded-lg text-sm font-bold text-white shadow-sm ${!canSubmit ? 'bg-gray-400 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-700'}`}
                    >
                        {!isFullyPaid ? 'Chưa thanh toán đủ' : 'Hoàn tất Nhập kho'}
                    </button>
                </div>
            </div>

            {/* Image Preview Lightbox */}
            {
                previewImage && (
                    <div
                        className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 p-4"
                        onClick={() => setPreviewImage(null)}
                    >
                        <div className="relative flex flex-col items-center justify-center">
                            <img
                                src={previewImage}
                                className="max-w-full max-h-[90vh] object-contain rounded-lg shadow-2xl"
                                alt="Preview"
                                onClick={(e) => e.stopPropagation()}
                            />
                            <button
                                className="mt-4 px-6 py-2 bg-white text-black font-bold rounded-full hover:bg-gray-200"
                                onClick={() => setPreviewImage(null)}
                            >
                                Đóng
                            </button>
                        </div>
                    </div>
                )
            }

            {/* Print Modal */}
            {showPrintModal && (
                <BatchPrintLabelModal
                    isOpen={showPrintModal}
                    onClose={() => {
                        setShowPrintModal(false);
                        // Close the import modal after user is done with printing
                        onClose();
                    }}
                    initialItems={savedItemsForPrint}
                />
            )}
        </div >
    );
};

export default ImportStockModal;
