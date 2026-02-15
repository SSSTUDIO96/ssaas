import React, { useState, useMemo, useRef, useEffect } from 'react';
import { PurchaseOrder, InventoryItem, InventoryItemVariant, ItemCategory } from '../../../types';
import CurrencyInput from '../../../components/CurrencyInput';
import { useAuth } from '../../../contexts/AuthContext';
import { useContracts, useInventory, useSettings } from '../../../contexts/AppContext';
import { CheckBadgeIcon, CameraIcon, ExclamationTriangleIcon, QrCodeIcon, CreditCardIcon, BanknotesIcon, TruckIcon, PhotoIcon, ArrowDownTrayIcon } from '../../contracts/components/shared/Icons';
import { getVietnamDateString } from '../../../utils/dateUtils';
import { calculatePOValue } from '../../../utils/financialUtils'; // Import helper
import { getAbbreviation } from '../../../utils/textUtils';
import { ITEM_CATEGORIES, COSTUME_GROUPS, ACCESSORY_ITEMS } from '../../../constants';

import { uploadImage } from '../../../services/uploadService';

interface ReceiveOrderModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: (updatedOrder: PurchaseOrder, newInventoryItems?: InventoryItem[]) => void;
    order: PurchaseOrder;
}

const ReceiveOrderModal: React.FC<ReceiveOrderModalProps> = ({ isOpen, onClose, onSave, order }) => {
    const { user, checkPermission } = useAuth();
    const { addExpense } = useContracts();
    const { inventoryItems, handleReceiveSave } = useInventory(); // Needed for SKU generation
    const { studioInfo } = useSettings();

    // Payment State
    const [finalPayment, setFinalPayment] = useState('');
    const [actualShippingCost, setActualShippingCost] = useState<string>(String(order.shippingCost || 0));

    // Images State
    // Pre-fill if exists
    const [packageImage, setPackageImage] = useState<string | null>(order.packageImageUrl || null);
    const [paymentProofImage, setPaymentProofImage] = useState<string | null>(null); // Ảnh Bill thanh toán

    const [paymentMethod, setPaymentMethod] = useState<'Tiền mặt' | 'Chuyển khoản (QR)' | 'Chuyển khoản (Thường)' | 'Ship/Code'>('Ship/Code');
    const [codSubMethod, setCodSubMethod] = useState<'Tiền mặt' | 'Chuyển khoản'>('Tiền mặt');

    // NEW: Receipt Date State
    const [receiptDate, setReceiptDate] = useState(order.receiptDate || getVietnamDateString());

    // NEW: Auto Import State
    const [isAutoImport, setIsAutoImport] = useState(true);

    // NEW: Success State
    const [isSuccess, setIsSuccess] = useState(false);

    // NEW: Submitting State
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Refs
    const packageInputRef = useRef<HTMLInputElement>(null);
    const proofInputRef = useRef<HTMLInputElement>(null);

    // Calculations - Use Shared Utility
    const { totalQuantity, goodsPrice } = useMemo(() => calculatePOValue(order), [order]);

    // Calculate total paid so far
    const totalPaidBefore = (order.deposit || 0) + (order.finalPayment || 0);
    const isDebtPayment = order.status === 'Đã nhận';

    const isDirector = checkPermission(undefined, ['Giám Đốc', 'Phó giám đốc', 'Leader']);
    const isRestricted = user?.team === 'Lễ Tân' && !isDirector;

    // Reset Form
    useEffect(() => {
        if (isOpen) {
            const initialShip = order.shippingCost || 0;
            const initialTotal = goodsPrice + initialShip;
            const initialDebt = Math.max(0, initialTotal - totalPaidBefore);

            setFinalPayment(String(initialDebt));
            setActualShippingCost(String(initialShip));
            setPaymentMethod('Ship/Code');
            setPackageImage(order.packageImageUrl || null);
            setPaymentProofImage(null);
            setReceiptDate(order.receiptDate || getVietnamDateString());
            setIsAutoImport(false); // Default to false as per user request
            setIsSuccess(false);
        }
    }, [isOpen, order]);

    // Logic: Auto calculate shipping if Payment > Debt (Goods only)
    const handlePaymentChange = (value: string) => {
        setFinalPayment(value);
        // Only auto-calc shipping if it's the first time receiving (not debt payment later)
        // Or if we decide debt payment can also include shipping adjustment
        if (!isDebtPayment) {
            const payAmount = Number(value);
            const debtGoodsOnly = Math.max(0, goodsPrice - totalPaidBefore);
            if (payAmount > debtGoodsOnly) {
                const extra = payAmount - debtGoodsOnly;
                setActualShippingCost(String(extra));
            }
        }
    };

    const [imageUploading, setImageUploading] = useState(false);
    const handleImageChange = async (e: React.ChangeEvent<HTMLInputElement>, type: 'package' | 'proof') => {
        if (e.target.files && e.target.files[0]) {
            setImageUploading(true);
            try {
                const url = await uploadImage(e.target.files[0], 'inventory');
                if (type === 'package') setPackageImage(url);
                else setPaymentProofImage(url);
            } catch (error) {
                console.error('Upload failed:', error);
                alert('Upload ảnh thất bại. Vui lòng thử lại.');
            } finally {
                setImageUploading(false);
            }
        }
    };

    const canSubmit = useMemo(() => {
        // Require proof image if paying now
        const hasPayment = Number(finalPayment) > 0;

        if (hasPayment && !paymentProofImage) {
            return false;
        }

        // Require package image if receiving (unless it's just a debt payment for an already received order)
        if (!isDebtPayment && !packageImage) {
            return false;
        }

        return true;
    }, [packageImage, paymentProofImage, finalPayment, isDebtPayment]);

    // --- AUTO IMPORT LOGIC (simplified from ImportStockModal) ---
    const generateInventoryItems = (): InventoryItem[] => {
        const generatedItems: InventoryItem[] = [];
        const usedSkusInBatch = new Set<string>();

        order.items.forEach((poItem, idx) => {
            // 1. Determine Category/SubCategory/Type
            let subCategory = '';
            let itemType = '';
            let category: ItemCategory | 'Khác' = poItem.category || 'Trang phục';

            const poSub = poItem.subCategory || '';
            const poType = poItem.itemType || '';

            // LOGIC CẢI TIẾN: Mapping đúng phân cấp nhóm
            // Fix: User report that PO data is not syncing. We should trust the PO data if available.
            if (category === 'Trang phục') {
                if (poSub) {
                    subCategory = poSub;
                    itemType = poType;
                } else {
                    // Fallback inference if PO didn't have specific data (legacy)
                    const foundGroup = Object.keys(COSTUME_GROUPS).find(group => COSTUME_GROUPS[group].includes(poSub));
                    if (foundGroup) {
                        subCategory = foundGroup;
                        itemType = poSub;
                    } else {
                        subCategory = 'Khác';
                    }
                }
            } else if (category === 'Phụ kiện') {
                subCategory = poSub || 'Khác';
                itemType = poType;
            } else {
                subCategory = poSub;
                itemType = poType;
            }

            // 2. Generate SKU
            let sku = '';
            // Check existing by name... skipped for speed, assume new or smart merge?
            // ImportStockModal checks name match. We can do simple check.
            const existingItem = inventoryItems.find(i => i.name.toLowerCase() === poItem.name.toLowerCase());
            if (existingItem) {
                sku = existingItem.id;
            } else {
                let prefixSource = itemType || subCategory || category;
                const prefix = getAbbreviation(prefixSource);
                const studioPrefix = getAbbreviation(studioInfo.name || 'Studio');
                const baseSku = `${prefix}${studioPrefix}`;

                const existingCount = inventoryItems.filter(i => i.id.startsWith(baseSku)).length;
                const batchCount = Array.from(usedSkusInBatch).filter(id => id.startsWith(baseSku)).length;
                sku = `${baseSku}${String(existingCount + batchCount + 1).padStart(2, '0')}`;
            }
            usedSkusInBatch.add(sku);

            // 3. Process Variants (Handle Pair Splitting)
            const isPairGroup = (subCategory || '').includes('Áo dài cặp'); // Simplistic check
            // If pair, we MIGHT need to split, but PurchaseOrderItem variants might already be split or paired.
            // ImportStockModal assumes User enters "Nam: L - Nu: M".
            // If we are auto-importing, we take the variant as is, unless we want to be smart.
            // "Nhập kho nhóm Cặp" logic:
            // Construct InventoryItemVariant
            const invVariants: InventoryItemVariant[] = (poItem.variants || []).flatMap((v, vIdx) => {
                const qty = Math.max(1, v.quantity);
                const variants = [];
                for (let i = 0; i < qty; i++) {
                    // MAPPING CHI TIẾT VARIANT
                    variants.push({
                        id: `${sku}-V${vIdx + 1}-${i}`,
                        size: v.size,
                        quantity: 1, // Split into individuals
                        location: 'Kho tổng',
                        status: 'Sẵn sàng' as const,
                        suggestedHeight: v.suggestedHeight, // MAP HERE
                        suggestedWeight: v.suggestedWeight, // MAP HERE
                        imageUrl: poItem.variants.length > 1 ? undefined : undefined,
                        pieces: [] // Init empty pieces
                    });
                }
                return variants;
            });

            // Build Item
            const newItem: InventoryItem = {
                id: sku,
                name: poItem.name,
                category,
                subCategory,
                itemType,
                imageUrl: existingItem?.imageUrl || 'https://via.placeholder.com/150', // Default placeholder or logic?
                rentalPrice: existingItem?.rentalPrice || (poItem.price * 3) || 0,
                variants: invVariants,
                usageHistory: existingItem?.usageHistory || { past: [], future: [] },
                details: {
                    costPrice: poItem.price,
                    supplierId: order.supplierId,
                    manufacturer: poItem.manufacturer, // Synced
                    style: poItem.style,               // Synced
                    color: poItem.color,               // Synced
                    material: poItem.material,           // Synced
                    design: poItem.design,             // New Synced
                },
                suggestedHeight: invVariants[0]?.suggestedHeight, // Fallback top level
                suggestedWeight: invVariants[0]?.suggestedWeight, // Fallback top level
                editHistory: []
            };
            generatedItems.push(newItem);
        });

        return generatedItems;
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!canSubmit || isSubmitting) {
            if (!canSubmit) alert('Vui lòng tải đủ hình ảnh yêu cầu.');
            return;
        }
        setIsSubmitting(true);

        const actualShip = Number(actualShippingCost);
        const paidNow = Number(finalPayment);

        // 1. Create Expense Record ONLY IF PAYING NOW
        if (paidNow > 0) {
            const expenseCategory = order.orderType === 'asset' ? 'Đầu tư' : 'Vật tư';
            const nowISO = new Date().toISOString();

            // Use receiptDate selected by user for the expense date as well, or keep consistent
            const expenseDate = receiptDate || nowISO.split('T')[0];

            // Determine note based on context - UPDATED FORMAT
            const note = isDebtPayment
                ? `Thanh toán công nợ đơn hàng [${order.id}]`
                : `Thanh toán nốt khi nhận hàng đơn [${order.id}]`;

            addExpense({
                date: expenseDate,
                amount: paidNow,
                category: expenseCategory,
                description: note,
                payerId: user?.id || 999, // Current user is the payer
                sourceId: order.id, // CRITICAL: Link to PO ID
                sourceType: 'PurchaseOrder', // CRITICAL: Correct Type
                status: 'Đã thanh toán',
                totalAmount: paidNow,
                paidAmount: paidNow,
                remainingAmount: 0,
                payments: [{
                    id: `pay-po-receive-${Date.now()}`,
                    date: nowISO,
                    amount: paidNow,
                    method: paymentMethod === 'Ship/Code' ? `Ship/COD (${codSubMethod})` : paymentMethod,
                    payerId: user?.id || 999,
                    notes: isDebtPayment ? `Thanh toán nợ đơn [${order.id}]` : `Thanh toán nốt khi nhận hàng đơn [${order.id}]`,
                    proofImageUrl: paymentProofImage || undefined
                }]
            });
        }

        // 2. Update Order
        const updatedOrder: PurchaseOrder = {
            ...order,
            status: 'Đã nhận', // Ensure status is set
            finalPayment: (order.finalPayment || 0) + paidNow,
            shippingCost: actualShip,
            packageImageUrl: packageImage || undefined,
            paymentProofUrl: paymentProofImage || undefined,
            receiptDate: receiptDate, // User selected date
            receiverId: order.receiverId || user?.id, // Keep original receiver if exists, else set current
            isInventoryImported: isAutoImport ? true : order.isInventoryImported // Keep existing import status
        };

        let addedItems: InventoryItem[] | undefined = undefined;

        // 3. Auto Import
        if (isAutoImport && !order.isInventoryImported) {
            addedItems = generateInventoryItems();
        }

        setIsSuccess(true);

        // Wait 1 second before saving and closing
        setTimeout(() => {
            onSave(updatedOrder, addedItems);
        }, 1000);
    };

    if (!isOpen) return null;

    if (isSuccess) {
        return (
            <div className="fixed inset-0 bg-black bg-opacity-60 z-[60] flex justify-center items-center p-4">
                <div className="bg-app-card rounded-xl shadow-2xl p-8 text-center animate-fade-in-up transform scale-110">
                    <div className="w-20 h-20 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-6 shadow-sm">
                        <CheckBadgeIcon className="h-12 w-12" />
                    </div>
                    <h3 className="text-2xl font-bold text-app-primary mb-2">
                        {isDebtPayment ? 'Thanh toán thành công!' : 'Đã nhận hàng thành công!'}
                    </h3>
                    {isAutoImport && <p className="text-sm text-blue-600 font-bold mt-2">+ Đã tự động nhập kho</p>}
                    <p className="text-app-secondary">Đang cập nhật dữ liệu...</p>
                </div>
            </div>
        );
    }

    const labelClass = "block text-xs font-medium text-app-secondary mb-1";
    const goodsDebt = Math.max(0, goodsPrice - totalPaidBefore);
    const modalTitle = isDebtPayment ? 'Thanh toán Công nợ (Đã nhận hàng)' : 'Thanh toán & Nhận hàng (Bước 1)';

    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 z-50 flex justify-center items-center p-4">
            <div className="bg-app-card rounded-lg shadow-xl w-full max-w-xl m-4 flex flex-col max-h-[90vh] overflow-hidden" onClick={e => e.stopPropagation()}>
                <form onSubmit={handleSubmit} className="flex flex-col h-full">
                    <div className="p-4 border-b border-app flex-shrink-0">
                        <h3 className="text-lg font-bold text-app-primary">{modalTitle}</h3>
                        <p className="text-xs text-app-secondary mt-1">Đơn hàng: <span className="font-mono font-bold text-blue-600">{order.id}</span> - {order.items.length} mặt hàng.</p>
                    </div>

                    <div className="p-5 space-y-5 overflow-y-auto flex-grow">
                        {/* 0. RECEIPT DATE */}
                        <div>
                            <label className={labelClass}>Ngày nhận hàng / thanh toán</label>
                            <input
                                type="date"
                                value={receiptDate}
                                onChange={e => setReceiptDate(e.target.value)}
                                className="block w-full rounded border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-sm p-2 text-app-primary"
                                required
                            />
                        </div>

                        {/* AUTO IMPORT TOGGLE */}
                        {!isDebtPayment && !order.isInventoryImported && (
                            <div className="flex items-center gap-2 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                                <input
                                    type="checkbox"
                                    className="w-4 h-4 text-blue-600 rounded cursor-pointer focus:ring-blue-500"
                                    checked={isAutoImport}
                                    onChange={e => setIsAutoImport(e.target.checked)}
                                />
                                <div>
                                    <p className="text-sm font-bold text-blue-800">Tự động nhập kho (Quick Import)</p>
                                    <p className="text-[10px] text-blue-600">Hệ thống sẽ tự tạo Mã SP và nhập kho ngay. (Tắt nếu muốn tùy chỉnh SKUs chi tiết sau)</p>
                                </div>
                                <ArrowDownTrayIcon className="h-5 w-5 text-blue-500 ml-auto" />
                            </div>
                        )}

                        {/* 1. FINANCIALS */}
                        <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-app shadow-sm space-y-3">
                            <h4 className="font-bold text-gray-800 dark:text-white border-b border-gray-200 pb-2 mb-2 text-xs uppercase">Xác nhận Chi phí</h4>

                            <div className="grid grid-cols-2 gap-4">
                                <div className="bg-gray-50 dark:bg-gray-900 p-2 rounded border border-gray-200 dark:border-gray-700">
                                    <p className="text-[10px] text-gray-500 uppercase font-bold">Tiền hàng</p>
                                    <p className="text-sm font-mono font-bold text-gray-800 dark:text-white">{goodsPrice.toLocaleString()} đ</p>
                                </div>
                                <div className="bg-gray-50 dark:bg-gray-900 p-2 rounded border border-gray-200 dark:border-gray-700">
                                    <p className="text-[10px] text-gray-500 uppercase font-bold">Đã thanh toán (Cọc + Trước)</p>
                                    <p className="text-sm font-mono font-bold text-green-600">{totalPaidBefore.toLocaleString()} đ</p>
                                </div>
                            </div>

                            {/* PAYMENT INPUT */}
                            <div className="pt-2">
                                <div className="flex justify-between items-end mb-1">
                                    <label className="block text-xs font-bold text-blue-700 dark:text-blue-300">SỐ TIỀN THỰC CHI (Lần này)</label>
                                    <span className="text-[10px] text-gray-400 italic">Còn thiếu tiền hàng: {goodsDebt.toLocaleString()} đ</span>
                                </div>
                                <div className="relative">
                                    <CurrencyInput
                                        value={finalPayment}
                                        onChange={handlePaymentChange}
                                        className="block w-full rounded-lg border-2 border-blue-500 text-2xl font-bold text-blue-600 p-2 text-right focus:ring-0 focus:border-blue-600 bg-blue-50 dark:bg-blue-900/10"
                                        placeholder="Nhập số tiền..."
                                    />
                                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-xs text-blue-700 font-medium">VND</span>
                                </div>
                            </div>

                            {/* AUTO SHIPPING CALC */}
                            <div>
                                <label className={labelClass}>Phí vận chuyển {isDebtPayment ? '(Đã chốt)' : '(Tự động tính nếu Chi > Tiền hàng)'}</label>
                                <CurrencyInput
                                    value={actualShippingCost}
                                    onChange={setActualShippingCost}
                                    className="block w-full rounded border-gray-300 dark:border-gray-600 bg-gray-100 dark:bg-gray-800 text-sm p-2 text-orange-600 font-bold"
                                    placeholder="0"
                                    disabled={isDebtPayment} // Disable editing shipping if already received
                                />
                            </div>

                            {/* Payment Method */}
                            <div>
                                <label className={labelClass}>Hình thức thanh toán</label>
                                <div className="grid grid-cols-2 gap-2 mt-1">
                                    <label className={`flex flex-col items-center justify-center p-2 rounded border cursor-pointer ${paymentMethod === 'Ship/Code' ? 'bg-orange-50 border-orange-500 text-orange-700' : 'border-gray-200'}`}>
                                        <input type="radio" checked={paymentMethod === 'Ship/Code'} onChange={() => setPaymentMethod('Ship/Code')} className="hidden" />
                                        <TruckIcon className="h-5 w-5 mb-1" />
                                        <span className="text-[10px] font-bold">Ship/COD</span>
                                    </label>
                                    <label className={`flex flex-col items-center justify-center p-2 rounded border cursor-pointer ${paymentMethod === 'Chuyển khoản (QR)' ? 'bg-blue-50 border-blue-500 text-blue-700' : 'border-gray-200'}`}>
                                        <input type="radio" checked={paymentMethod === 'Chuyển khoản (QR)'} onChange={() => setPaymentMethod('Chuyển khoản (QR)')} className="hidden" />
                                        <QrCodeIcon className="h-5 w-5 mb-1" />
                                        <span className="text-[10px] font-bold">CK (QR)</span>
                                    </label>
                                    <label className={`flex flex-col items-center justify-center p-2 rounded border cursor-pointer ${paymentMethod === 'Chuyển khoản (Thường)' ? 'bg-blue-50 border-blue-500 text-blue-700' : 'border-gray-200'}`}>
                                        <input type="radio" checked={paymentMethod === 'Chuyển khoản (Thường)'} onChange={() => setPaymentMethod('Chuyển khoản (Thường)')} className="hidden" />
                                        <CreditCardIcon className="h-5 w-5 mb-1" />
                                        <span className="text-[10px] font-bold">CK Thường</span>
                                    </label>
                                    <label className={`flex flex-col items-center justify-center p-2 rounded border cursor-pointer ${paymentMethod === 'Tiền mặt' ? 'bg-green-50 border-green-500 text-green-700' : 'border-gray-200'}`}>
                                        <input type="radio" checked={paymentMethod === 'Tiền mặt'} onChange={() => setPaymentMethod('Tiền mặt')} className="hidden" />
                                        <BanknotesIcon className="h-5 w-5 mb-1" />
                                        <span className="text-[10px] font-bold">Tiền mặt</span>
                                    </label>
                                </div>
                                {/* Sub-option for Ship/COD */}
                                {paymentMethod === 'Ship/Code' && (
                                    <div className="col-span-2 flex items-center gap-3 p-2 bg-orange-50 dark:bg-orange-900/10 rounded border border-orange-200 dark:border-orange-700 mt-1">
                                        <span className="text-[10px] font-bold text-orange-700 dark:text-orange-300 whitespace-nowrap">Nhận lại bằng:</span>
                                        <label className={`flex items-center gap-1.5 px-3 py-1 rounded cursor-pointer text-[10px] font-bold ${codSubMethod === 'Tiền mặt' ? 'bg-green-100 text-green-700 border border-green-400' : 'bg-white text-gray-500 border border-gray-200'}`}>
                                            <input type="radio" checked={codSubMethod === 'Tiền mặt'} onChange={() => setCodSubMethod('Tiền mặt')} className="hidden" />
                                            💵 Tiền mặt
                                        </label>
                                        <label className={`flex items-center gap-1.5 px-3 py-1 rounded cursor-pointer text-[10px] font-bold ${codSubMethod === 'Chuyển khoản' ? 'bg-blue-100 text-blue-700 border border-blue-400' : 'bg-white text-gray-500 border border-gray-200'}`}>
                                            <input type="radio" checked={codSubMethod === 'Chuyển khoản'} onChange={() => setCodSubMethod('Chuyển khoản')} className="hidden" />
                                            🏦 Chuyển khoản
                                        </label>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* 2. IMAGES UPLOAD SECTION */}
                        <div className="grid grid-cols-2 gap-4">
                            {/* Payment Proof (Required if paying) */}
                            {Number(finalPayment) > 0 && (
                                <div className={`p-3 rounded border-2 border-dashed ${!paymentProofImage ? 'border-red-300 bg-red-50' : 'border-green-300 bg-green-50'} ${isDebtPayment ? 'col-span-2' : ''}`}>
                                    <div className="text-center mb-2">
                                        <BanknotesIcon className={`h-6 w-6 mx-auto ${!paymentProofImage ? 'text-red-500' : 'text-green-500'}`} />
                                        <p className="text-[10px] font-bold mt-1 text-gray-700">1. Ảnh Bill Thanh toán *</p>
                                    </div>
                                    {paymentProofImage ? (
                                        <div className="relative group">
                                            <img src={paymentProofImage} className="w-full h-20 object-cover rounded" />
                                            <button type="button" onClick={() => proofInputRef.current?.click()} className="absolute inset-0 bg-black/40 text-white text-xs opacity-0 group-hover:opacity-100 flex items-center justify-center">Đổi</button>
                                        </div>
                                    ) : (
                                        <button type="button" onClick={() => proofInputRef.current?.click()} className="w-full py-4 text-xs font-medium text-gray-500 bg-white border border-gray-200 rounded hover:bg-gray-50">Tải ảnh Bill</button>
                                    )}
                                    <input type="file" ref={proofInputRef} onChange={e => handleImageChange(e, 'proof')} className="hidden" accept="image/*" />
                                </div>
                            )}

                            {/* Package Image - Show if not debt payment OR if user wants to update it */}
                            {!isDebtPayment && (
                                <div className={`p-3 rounded border-2 border-dashed ${!packageImage ? 'border-red-300 bg-red-50' : 'border-green-300 bg-green-50'} ${Number(finalPayment) <= 0 ? 'col-span-2' : ''}`}>
                                    <div className="text-center mb-2">
                                        <CameraIcon className={`h-6 w-6 mx-auto ${!packageImage ? 'text-red-500' : 'text-green-500'}`} />
                                        <p className="text-[10px] font-bold mt-1 text-gray-700">
                                            {Number(finalPayment) > 0 ? '2. ' : ''}Ảnh Kiện hàng Thực tế *
                                        </p>
                                    </div>
                                    {packageImage ? (
                                        <div className="relative group">
                                            <img src={packageImage} className="w-full h-20 object-cover rounded" />
                                            <button type="button" onClick={() => packageInputRef.current?.click()} className="absolute inset-0 bg-black/40 text-white text-xs opacity-0 group-hover:opacity-100 flex items-center justify-center">Đổi</button>
                                        </div>
                                    ) : (
                                        <button type="button" onClick={() => packageInputRef.current?.click()} className="w-full py-4 text-xs font-medium text-gray-500 bg-white border border-gray-200 rounded hover:bg-gray-50">Tải ảnh Kiện</button>
                                    )}
                                    <input type="file" ref={packageInputRef} onChange={e => handleImageChange(e, 'package')} className="hidden" accept="image/*" />
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="flex justify-end items-center p-4 bg-app-bg/50 border-t border-app space-x-3 flex-shrink-0">
                        <button type="button" onClick={onClose} className="px-5 py-2 rounded text-xs font-bold bg-gray-200 hover:bg-gray-300">Hủy</button>
                        <button
                            type="submit"
                            disabled={!canSubmit}
                            className={`px-5 py-2 rounded text-xs font-bold text-white shadow-sm transition-colors ${!canSubmit ? 'bg-gray-400 cursor-not-allowed' : 'bg-green-600 hover:bg-green-700'}`}
                        >
                            {isDebtPayment ? 'Xác nhận Thanh toán' : 'Xác nhận Đã Nhận'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default ReceiveOrderModal;
