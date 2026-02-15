
import React, { useEffect, useState } from 'react';
import { SelectedContractItem, ComboPackage, CustomerInfo, ShootDayInfo, ProductHandoverInfo, StudioWeddingDetails, SingleService, CostumeGroupStatus, ReturnStatus, SelectedItemCostume, PSCPhotographerAssignment, Staff } from '../../../../types';
import { getItemName } from '../utils';
import CurrencyInput from '../../../../components/CurrencyInput';
import ComboPackageDetails from './ComboPackageDetails';
import MemberInfoSection from './MemberInfoSection';
import ShootDayInfoSection from './ShootDayInfoSection';
import ProductHandoverSection from './ProductHandoverSection';
import EventDayStudioPackageDetails from './EventDayStudioPackageDetails';
import { ArchiveBoxIcon, CheckIcon, PlusIcon, CheckBadgeIcon, PencilIcon } from '../shared/Icons';
import { useInventory, useContracts , usePersonnel } from '../../../../contexts/AppContext';
import { MakeupFormSection } from '../formSections/eventDay/MakeupFormSection';

interface SelectedItemCardProps {
    serviceItem: SelectedContractItem;
    onUpdate: (updatedItem: SelectedContractItem) => void;
    onRemove: () => void;
    customerInfo: CustomerInfo;
    contractId: string;
    isCreating?: boolean; // New prop
    onSave?: () => void;
}

const TrashIcon = (props: React.SVGProps<SVGSVGElement>) => (<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}><path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.134-2.036-2.134H8.716C7.58 2.25 6.67 3.204 6.67 4.384v.916m7.5 0a48.667 48.667 0 00-7.5 0" /></svg>);

const getStatusColor = (status: string) => {
    switch (status) {
        case 'Chưa chuẩn bị': return 'bg-red-100 text-red-800 border-red-200';
        case 'Đã chuẩn bị': return 'bg-orange-100 text-orange-800 border-orange-200';
        case 'Chờ lấy': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
        case 'Đã lấy': return 'bg-blue-100 text-blue-800 border-blue-200';
        case 'Đã lấy một phần': return 'bg-yellow-100 text-yellow-800 border-yellow-300';
        case 'Đã trả': return 'bg-green-100 text-green-800 border-green-200';
        case 'Trả trễ': return 'bg-red-200 text-red-900 border-red-300';
        default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
};


const SelectedItemCard: React.FC<SelectedItemCardProps> = ({ serviceItem, onUpdate, onRemove, customerInfo, contractId, isCreating = false, onSave }) => {
    const { handleSaveInventoryItem, inventoryItems } = useInventory();
    const { staffList } = usePersonnel();

    // Default edit mode if creating new item, otherwise read-only view
    const [isEditing, setIsEditing] = useState(isCreating);

    // --- State for Manual Adjustment ---
    const [isAddingAdjustment, setIsAddingAdjustment] = useState(false);
    const [newAdjReason, setNewAdjReason] = useState('');
    const [newAdjAmount, setNewAdjAmount] = useState<number>(0);

    // --- State for ProductHandover Section Collapse (Default closed when creating) ---
    const [isHandoverCollapsed, setIsHandoverCollapsed] = useState(isCreating);

    // Auto-assign photographer to post-production if it's empty
    useEffect(() => {
        if (serviceItem.type === 'Gói Combo') {
            const photographerId = serviceItem.shootDayInfo?.personnel.Photo;
            const handoverStaffId = serviceItem.productHandoverInfo?.assignedStaffId;

            if (photographerId && !handoverStaffId) {
                const newHandoverInfo = {
                    ...serviceItem.productHandoverInfo,
                    assignedStaffId: photographerId,
                };
                onUpdate({ ...serviceItem, productHandoverInfo: newHandoverInfo as ProductHandoverInfo });
            }
        }
    }, [serviceItem.shootDayInfo?.personnel.Photo]);

    // Rental Status Management (Simplified for Single Items)
    const [status, setStatus] = useState<CostumeGroupStatus>(serviceItem.rentalStatus || 'Chưa chuẩn bị');
    const [returnStatus, setReturnStatus] = useState<ReturnStatus>(serviceItem.returnStatus);

    useEffect(() => {
        // Sync local status with prop if it changes externally
        if (serviceItem.rentalStatus && serviceItem.rentalStatus !== status) setStatus(serviceItem.rentalStatus);
        if (serviceItem.returnStatus && serviceItem.returnStatus !== returnStatus) setReturnStatus(serviceItem.returnStatus);
    }, [serviceItem.rentalStatus, serviceItem.returnStatus]);

    // Type-safe price access
    const itemPrice = serviceItem.item
        ? ('salePrice' in serviceItem.item
            ? serviceItem.item.salePrice
            : (serviceItem.item as SingleService).price)
        : 0;

    const itemTotal = itemPrice * serviceItem.quantity;

    let discountAmount = 0;
    if (serviceItem.discountType === 'percent') {
        const rawDiscount = (itemTotal * serviceItem.discountValue) / 100;
        discountAmount = Math.round(rawDiscount / 10000) * 10000;
    } else {
        discountAmount = serviceItem.discountValue;
    }
    discountAmount = Math.min(itemTotal, discountAmount);
    const itemFinalPrice = itemTotal - discountAmount;

    const handleQuantityChange = (newQuantity: number) => {
        const quantity = Math.max(1, newQuantity);
        onUpdate({ ...serviceItem, quantity });
    };

    const handleDiscountChange = (field: 'discountType' | 'discountValue', value: string | number) => {
        const updatedItem = { ...serviceItem };
        if (field === 'discountType') {
            updatedItem.discountType = value as 'percent' | 'amount';
            updatedItem.discountValue = 0;
        } else {
            updatedItem.discountValue = Math.max(0, Number(value));
        }
        onUpdate(updatedItem);
    };

    // Handler for Rental Dates
    const handleRentalDateChange = (field: 'pickupDate' | 'usageDate' | 'returnDate', value: string) => {
        const updatedRentalDates = {
            ...(serviceItem.rentalDates || { pickupDate: '', usageDate: '', returnDate: '' }),
            [field]: value
        };
        onUpdate({ ...serviceItem, rentalDates: updatedRentalDates });
    };


    const handleMemberInfoChange = (newMemberInfo: Record<string, any>) => {
        onUpdate({ ...serviceItem, memberInfo: newMemberInfo });
    };

    const handleShootDayInfoChange = (newShootDayInfo: ShootDayInfo) => {
        onUpdate({ ...serviceItem, shootDayInfo: newShootDayInfo });
    };

    const handleHandoverInfoChange = (newHandoverInfo: ProductHandoverInfo) => {
        onUpdate({ ...serviceItem, productHandoverInfo: newHandoverInfo });
    };

    // --- AUTO-CALCULATE HANDOVER DATES ---
    useEffect(() => {
        if (!serviceItem.item || serviceItem.type !== 'Gói Combo') return;

        const pkg = serviceItem.item as ComboPackage;
        const shootDate = serviceItem.shootDayInfo?.date;
        const weddingDate = serviceItem.studioWeddingDetails?.weddingDay?.date;
        const category = pkg.category;

        // Only auto-update if dates are missing or if we want to enforce rules?
        // User wants "Auto update", so we should update when dependencies change.
        // But we should avoid overwriting if user manually changed it?
        // For now, let's update if the target date is empty OR if the dependencies just changed (reactive).
        // To be safe and user-friendly, maybe only if "isCreating" or if the current value matches the OLD default?
        // Easier approach: Just calc and update. User can change back.
        // But infinite loops are a risk if we don't check for equality.

        if (!shootDate) return;

        const addDays = (dStr: string, days: number) => {
            const d = new Date(dStr);
            d.setDate(d.getDate() + days);
            return d.toISOString().split('T')[0]; // Simple YYYY-MM-DD
        };

        let newEditedDate = '';
        let newPrintDate = '';

        if (category === 'Cưới Studio') {
            // Rule 1: Edited Photos = Shoot + 7 days
            newEditedDate = addDays(shootDate, 7);

            // Rule 2: Prints = Wedding Costume Pickup Date (Ngày lấy váy)
            const weddingPickup = serviceItem.studioWeddingDetails?.weddingDay?.pickupDate;
            if (weddingPickup) {
                newPrintDate = weddingPickup;
            } else if (weddingDate) {
                // Fallback
                newPrintDate = addDays(weddingDate, -2);
            }
        } else {
            // Rule: Edited = Shoot + 4 days, Prints = Shoot + 3 days
            newEditedDate = addDays(shootDate, 4);
            newPrintDate = addDays(shootDate, 3);
        }

        const currentHandover = serviceItem.productHandoverInfo || {};
        const currentEdited = currentHandover.editedPhotoInfo?.returnDate;
        const currentPrint = currentHandover.printedProductInfo?.returnDate;

        let needsUpdate = false;

        // Check Edited Date
        if (newEditedDate && currentEdited !== newEditedDate) {
            needsUpdate = true;
        }
        // Check Print Date 
        if (newPrintDate && currentPrint !== newPrintDate) {
            needsUpdate = true;
        }

        if (needsUpdate) {
            onUpdate({
                ...serviceItem,
                productHandoverInfo: {
                    ...currentHandover,
                    editedPhotoInfo: {
                        ...currentHandover.editedPhotoInfo,
                        returnDate: newEditedDate || currentEdited // Keep old if new is empty
                    },
                    printedProductInfo: {
                        ...currentHandover.printedProductInfo,
                        returnDate: newPrintDate || currentPrint
                    }
                } as ProductHandoverInfo
            });
        }
    }, [
        serviceItem.shootDayInfo?.date,
        serviceItem.studioWeddingDetails?.weddingDay?.date,
        serviceItem.studioWeddingDetails?.weddingDay?.pickupDate,
        (serviceItem.item as ComboPackage)?.category
    ]);

    // --- LOGIC TỰ ĐỘNG TÍNH TOÁN ĐIỀU CHỈNH GIÁ (NÂNG CẤP/TRỪ TIỀN) ---
    const handleStudioWeddingDetailsChange = (newDetails: StudioWeddingDetails) => {
        // 1. Preserve EXISTING Manual adjustments (Not "Phí nâng cấp" or "Trừ tiền makeup" auto generated)
        const currentAdjustments = serviceItem.priceAdjustments || [];
        const manualAdjustments = currentAdjustments.filter(adj =>
            !adj.reason.startsWith('Nâng cấp') && !adj.reason.startsWith('Trừ tiền:')
        );

        const newAdjustments: { amount: number; reason: string }[] = [...manualAdjustments];

        // 2. Logic Trừ tiền Makeup (Nếu không dùng)
        if (!newDetails.engagementDay.makeup.useService) {
            newAdjustments.push({ amount: -200000, reason: 'Trừ tiền: Không dùng Makeup Ăn hỏi' });
        }
        if (!newDetails.weddingDay.makeup.useService) {
            newAdjustments.push({ amount: -200000, reason: 'Trừ tiền: Không dùng Makeup Cưới' });
        }

        // 3. Logic Tính tiền Nâng cấp Váy (Upgrade Fee)
        const pkg = serviceItem.item as ComboPackage;

        const calculateUpgrade = (items: SelectedItemCostume[], limit: number, label: string) => {
            if (!items) return;
            items.forEach(item => {
                // IMPORTANT: Use item.rentalPrice which is locked at selection time
                const price = item.rentalPrice || 0;
                if (price > limit) {
                    const diff = (price - limit); // Difference per item
                    const totalDiff = diff * item.quantity;
                    newAdjustments.push({
                        amount: totalDiff,
                        reason: `Nâng cấp ${label}: ${item.name} (+${diff.toLocaleString()}đ/cái)`
                    });
                }
            });
        };

        // Check Engagement Upgrades
        if (pkg.eventDays?.engagement?.maxBrideDressValue) {
            calculateUpgrade(newDetails.engagementDay.costumes.bride?.items || [], pkg.eventDays.engagement.maxBrideDressValue, 'Váy/Áo dài Ăn hỏi');
        }

        // Check Wedding Upgrades
        if (pkg.eventDays?.wedding?.maxBrideDressValue) {
            calculateUpgrade(newDetails.weddingDay.costumes.bride?.items || [], pkg.eventDays.wedding.maxBrideDressValue, 'Váy Cưới');
        }

        onUpdate({
            ...serviceItem,
            studioWeddingDetails: newDetails,
            priceAdjustments: newAdjustments,
        });
    };

    // --- MANUAL ADJUSTMENT HANDLERS ---
    const handleAddAdjustment = () => {
        if (!newAdjReason || newAdjAmount === 0) {
            alert("Vui lòng nhập nội dung và số tiền (khác 0).");
            return;
        }
        onAddPriceAdjustment(newAdjAmount, newAdjReason);

        // Reset form
        setNewAdjReason('');
        setNewAdjAmount(0);
        setIsAddingAdjustment(false);
    };

    // --- SHARED ADD ADJUSTMENT HANDLER ---
    const onAddPriceAdjustment = (amount: number, reason: string) => {
        const newAdj = { amount, reason };
        const updatedAdjustments = [...(serviceItem.priceAdjustments || []), newAdj];
        onUpdate({ ...serviceItem, priceAdjustments: updatedAdjustments });
    };


    const handleRemoveAdjustment = (index: number) => {
        const updatedAdjustments = [...(serviceItem.priceAdjustments || [])];
        updatedAdjustments.splice(index, 1);
        onUpdate({ ...serviceItem, priceAdjustments: updatedAdjustments });
    };


    const { engagementDay, weddingDay } = serviceItem.studioWeddingDetails || {};
    let isFarApart = true; // Default to far apart
    if (engagementDay?.date && weddingDay?.date) {
        try {
            const engagementDate = new Date(engagementDay.date);
            const weddingDate = new Date(weddingDay.date);
            if (!isNaN(engagementDate.getTime()) && !isNaN(weddingDate.getTime())) {
                const engagementDayStart = new Date(engagementDate.getFullYear(), engagementDate.getMonth(), engagementDate.getDate());
                const weddingDayStart = new Date(weddingDate.getFullYear(), weddingDate.getMonth(), weddingDate.getDate());
                const diffTime = Math.abs(weddingDayStart.getTime() - engagementDayStart.getTime());
                const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                isFarApart = diffDays > 1;
            }
        } catch (e) {
            console.error("Date parsing error in SelectedItemCard", e);
        }
    }

    const isRentalItem = serviceItem.type === 'Dịch vụ lẻ' && serviceItem.item && (serviceItem.item as SingleService).category === 'Thuê đồ';
    const isContractSaved = !contractId.startsWith('TEMP-');

    // --- Rental Workflow Handlers ---

    const parseRentalId = (id: string) => {
        // Expected ID format: RENT-{invItemId}-{variantId}
        const parts = id.split('-');
        if (parts[0] === 'RENT' && parts.length >= 3) {
            return { invItemId: parts[1], variantId: parts.slice(2).join('-') };
        }
        return null;
    };

    const updateInventoryStatus = (newStatus: 'Chờ lấy' | 'Đang thuê' | 'Sẵn sàng', location?: string) => {
        const ids = parseRentalId(serviceItem.item.id);
        if (ids) {
            const masterItem = inventoryItems.find(i => i.id === ids.invItemId);
            if (masterItem) {
                const newVariants = masterItem.variants.map(v =>
                    v.id === ids.variantId
                        ? { ...v, status: newStatus, location: location || v.location }
                        : v
                );
                handleSaveInventoryItem({ ...masterItem, variants: newVariants });
            }
        }
    };

    const handleRentalPrepare = () => {
        // Logic: Update inventory to 'Chờ lấy', Update item status to 'Đã chuẩn bị'
        const newLoc = prompt("Nhập vị trí cất đồ (Tủ chờ lấy):");
        if (newLoc) {
            updateInventoryStatus('Chờ lấy', newLoc);
            setStatus('Đã chuẩn bị');
            onUpdate({ ...serviceItem, rentalStatus: 'Đã chuẩn bị' });
        }
    };

    const handleRentalPickup = () => {
        // Logic: Update inventory to 'Đang thuê', Update item status to 'Đã lấy'
        updateInventoryStatus('Đang thuê');
        setStatus('Đã lấy');
        onUpdate({ ...serviceItem, rentalStatus: 'Đã lấy' });
    };

    const handleRentalReturn = () => {
        // For full return flow, we would open a modal.
        // Here simplified: Ask if intact.
        if (window.confirm("Xác nhận khách trả đồ nguyên vẹn?")) {
            const originalLoc = prompt("Vị trí cất kho (nhập kho):");
            if (originalLoc) {
                updateInventoryStatus('Sẵn sàng', originalLoc);
                setReturnStatus('Đã trả');
                onUpdate({ ...serviceItem, returnStatus: 'Đã trả' });
            }
        }
    };


    const inputClass = "block w-full rounded-md border-app bg-app-card shadow-sm focus:border-[var(--color-accent-500)] focus:ring-[var(--color-accent-500)] sm:text-sm p-2 text-app-primary";

    return (
        <div className="p-4 bg-app-bg rounded-lg border border-app relative">
            <button type="button" onClick={onRemove} className="absolute top-2 right-2 p-1 text-red-500 hover:bg-red-100 dark:hover:bg-red-900/50 rounded-full">
                <TrashIcon className="h-4 w-4" />
            </button>

            {/* Header: Name and Price */}
            <div className="flex justify-between items-start">
                <div>
                    <p className="font-bold text-app-primary">
                        {serviceItem.item ? getItemName(serviceItem.item) : 'Dịch vụ không xác định'}
                        <span className="ml-2 font-normal text-sm text-app-secondary">
                            ({itemPrice.toLocaleString('vi-VN')} đ)
                        </span>
                    </p>
                    <p className="text-xs text-app-secondary">{serviceItem.type} / {(serviceItem.item as any)?.category || (serviceItem.item as any)?.group || ''}</p>
                    {/* Rental Status Badge */}
                    {isRentalItem && isContractSaved && (
                        <div className="mt-1">
                            <span className={`px-2 py-0.5 text-[10px] font-bold rounded border ${getStatusColor(returnStatus || status)}`}>
                                {returnStatus || status}
                            </span>
                        </div>
                    )}
                </div>
            </div>

            {/* Rental Item Dates & Workflow */}
            {isRentalItem && (
                <div className="mt-3 pt-3 border-t border-app/50">
                    <h6 className="text-sm font-semibold text-gray-600 dark:text-gray-400 mb-2">Lịch thuê đồ</h6>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div>
                            <label className="text-xs font-medium text-gray-500 block mb-1">Ngày lấy đồ</label>
                            <input type="date" value={serviceItem.rentalDates?.pickupDate || ''} onChange={e => handleRentalDateChange('pickupDate', e.target.value)} className={inputClass} required />
                        </div>
                        <div>
                            <label className="text-xs font-medium text-gray-500 block mb-1">Ngày sử dụng</label>
                            <input type="date" value={serviceItem.rentalDates?.usageDate || ''} onChange={e => handleRentalDateChange('usageDate', e.target.value)} className={inputClass} required />
                        </div>
                        <div>
                            <label className="text-xs font-medium text-gray-500 block mb-1">Ngày trả đồ</label>
                            <input type="date" value={serviceItem.rentalDates?.returnDate || ''} onChange={e => handleRentalDateChange('returnDate', e.target.value)} className={inputClass} required />
                        </div>
                    </div>

                    {/* Workflow Buttons (Only active if contract is saved) */}
                    {isContractSaved && (
                        <div className="mt-3 flex gap-2 justify-end">
                            {status === 'Chưa chuẩn bị' && (
                                <button onClick={handleRentalPrepare} className="px-3 py-1 bg-blue-100 text-blue-700 text-xs font-bold rounded hover:bg-blue-200 border border-blue-300">
                                    Chuẩn bị (Lên đơn)
                                </button>
                            )}
                            {(status === 'Đã chuẩn bị' || status === 'Chưa chuẩn bị') && (
                                <button onClick={handleRentalPickup} className="px-3 py-1 bg-orange-100 text-orange-700 text-xs font-bold rounded hover:bg-orange-200 border border-orange-300">
                                    Khách đã lấy
                                </button>
                            )}
                            {(status === 'Đã lấy' && returnStatus !== 'Đã trả') && (
                                <button onClick={handleRentalReturn} className="px-3 py-1 bg-green-100 text-green-700 text-xs font-bold rounded hover:bg-green-200 border border-green-300">
                                    Khách trả đồ
                                </button>
                            )}
                        </div>
                    )}
                </div>
            )}

            {/* Single Service Makeup Details */}
            {
                serviceItem.type === 'Dịch vụ lẻ' && (serviceItem.item as SingleService).category === 'Makeup' && serviceItem.makeupDetail && (
                    <div className="mt-3 pt-3 border-t border-app/50 relative">
                        {/* View/Edit Toggle Header */}
                        <div className="flex justify-between items-center mb-3">
                            <h6 className="text-sm font-semibold text-gray-600 dark:text-gray-400">Chi tiết dịch vụ Makeup</h6>
                            {/* ONLY SHOW TOGGLE IF CONTRACT IS SAVED (Not creating new) */}
                            {isContractSaved && (
                                <div className="flex items-center gap-2">
                                    {!isEditing ? (
                                        <button
                                            type="button"
                                            onClick={() => setIsEditing(true)}
                                            className="text-blue-600 hover:text-blue-800 flex items-center gap-1 text-xs font-medium"
                                        >
                                            <PencilIcon className="h-4 w-4" /> Sửa thông tin
                                        </button>
                                    ) : (
                                        <button
                                            type="button"
                                            onClick={() => {
                                                if (onSave) onSave();
                                                setIsEditing(false);
                                            }}
                                            className="text-green-600 hover:text-green-800 flex items-center gap-1 text-xs font-bold bg-green-50 px-2 py-1 rounded border border-green-200"
                                        >
                                            <CheckBadgeIcon className="h-4 w-4" /> Lưu thay đổi
                                        </button>
                                    )}

                                    {/* Hoàn thành Checkbox (Always visible or only in view?) - Keep always visible for quick access */}
                                    <label className="flex items-center cursor-pointer ml-4">
                                        <div className="relative">
                                            <input
                                                type="checkbox"
                                                className="sr-only"
                                                checked={serviceItem.completionStatus?.Makeup || false}
                                                onChange={(e) => {
                                                    const checked = e.target.checked;
                                                    const newStatus = { ...(serviceItem.completionStatus || {}), Makeup: checked };
                                                    onUpdate({ ...serviceItem, completionStatus: newStatus });
                                                }}
                                            />
                                            <div className={`block w-10 h-6 rounded-full transition-colors ${serviceItem.completionStatus?.Makeup ? 'bg-green-500' : 'bg-gray-300'}`}></div>
                                            <div className={`dot absolute left-1 top-1 bg-white w-4 h-4 rounded-full transition-transform ${serviceItem.completionStatus?.Makeup ? 'transform translate-x-4' : ''}`}></div>
                                        </div>
                                        <span className="ml-2 text-xs font-medium text-gray-700">Hoàn thành</span>
                                    </label>
                                </div>
                            )}
                        </div>

                        {/* VIEW MODE */}
                        {isContractSaved && !isEditing ? (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm bg-gray-50 dark:bg-gray-800/50 p-3 rounded-md border border-gray-200 dark:border-gray-700">
                                <div>
                                    <span className="block text-xs font-medium text-gray-500">Ngày thực hiện:</span>
                                    <span className="font-semibold text-app-primary">
                                        {serviceItem.executionDate ? new Date(serviceItem.executionDate).toLocaleDateString('vi-VN') : 'Chưa chốt'}
                                    </span>
                                </div>
                                <div>
                                    <span className="block text-xs font-medium text-gray-500">Thời gian:</span>
                                    <span className="font-semibold text-app-primary">
                                        {serviceItem.makeupDetail.startTime || 'Chưa chốt'} - {serviceItem.makeupDetail.endTime || '...'}
                                    </span>
                                </div>
                                <div className="md:col-span-2">
                                    <span className="block text-xs font-medium text-gray-500">Địa điểm:</span>
                                    <div className="font-medium text-app-primary">
                                        {serviceItem.makeupDetail.locationType === 'studio' ? 'Tại Studio' : 'Về nhà'}
                                        {serviceItem.makeupDetail.locationType !== 'studio' && (
                                            <span className="text-gray-600 dark:text-gray-400 font-normal">
                                                - {serviceItem.makeupDetail.locationType === 'home_bride' ? 'Nhà Gái' : serviceItem.makeupDetail.locationType === 'home_groom' ? 'Nhà Trai' : 'Khác'}
                                                {serviceItem.makeupDetail.otherLocationAddress ? ` (${serviceItem.makeupDetail.otherLocationAddress})` : ''}
                                                - {serviceItem.makeupDetail.travelDistanceKm || 0}km
                                            </span>
                                        )}
                                    </div>
                                </div>
                            </div>
                        ) : (
                            /* EDIT MODE (Or Creating Mode) */
                            <>
                                <div className="mb-4">
                                    <label className="text-xs font-medium text-gray-500 block mb-1">Ngày thực hiện</label>
                                    <input
                                        type="date"
                                        value={serviceItem.executionDate || ''}
                                        onChange={(e) => onUpdate({ ...serviceItem, executionDate: e.target.value })}
                                        className={inputClass}
                                        style={{ maxWidth: '200px' }}
                                    />
                                </div>

                                <MakeupFormSection
                                    dayKey={`single-${serviceItem.id}`}
                                    makeupDetails={serviceItem.makeupDetail}
                                    onChange={(newDetails: any) => {
                                        onUpdate({ ...serviceItem, makeupDetail: newDetails });
                                    }}
                                    date={serviceItem.executionDate}
                                    contractId={contractId}
                                    memberInfo={{ brideAddress: customerInfo.address }}
                                    isInPackage={false}
                                    pkgEventDetails={{}}
                                />
                            </>
                        )}
                    </div>
                )
            }

            {/* Combo Details & Member Info */}
            {
                serviceItem.type === 'Gói Combo' && serviceItem.item && (
                    <>
                        <ComboPackageDetails pkg={serviceItem.item as ComboPackage} />
                        <MemberInfoSection
                            pkgCategory={(serviceItem.item as ComboPackage).category}
                            memberInfo={serviceItem.memberInfo || {}}
                            onMemberInfoChange={handleMemberInfoChange}
                            customerInfo={customerInfo}
                        />
                        {/* 1. HIDE Standard Sections for PSC */}
                        {(serviceItem.item as ComboPackage).category !== 'PSC' && (
                            <>
                                <ShootDayInfoSection
                                    pkg={serviceItem.item as ComboPackage}
                                    shootDayInfo={serviceItem.shootDayInfo!}
                                    memberInfo={serviceItem.memberInfo || {}}
                                    onShootDayInfoChange={handleShootDayInfoChange}
                                    contractId={contractId}
                                    canEditPhoto={true}
                                    canEditMakeup={true}
                                    canEditCostumes={true}
                                    canAssignPhoto={true}
                                    canAssignMakeup={true}
                                    onAddPriceAdjustment={onAddPriceAdjustment}
                                    isCreating={isCreating}
                                />
                                {serviceItem.studioWeddingDetails && (
                                    <EventDayStudioPackageDetails
                                        pkg={serviceItem.item as ComboPackage}
                                        details={serviceItem.studioWeddingDetails}
                                        memberInfo={serviceItem.memberInfo || {}}
                                        onChange={handleStudioWeddingDetailsChange}
                                        contractId={contractId}
                                        canEditPhoto={true}
                                        canEditMakeup={true}
                                        canEditCostumes={true}
                                        canAssignPhoto={true}
                                        canAssignMakeup={true}
                                    />
                                )}
                            </>
                        )}

                        {/* PSC (Phóng Sự Cưới) Details Section */}
                        {serviceItem.pscDetails && (serviceItem.item as ComboPackage).category === 'PSC' && (
                            <div className="mt-4 p-4 rounded-lg bg-purple-50 dark:bg-purple-900/20 border border-purple-200 dark:border-purple-800">
                                <h5 className="font-semibold text-purple-800 dark:text-purple-200 mb-3 flex items-center gap-2">
                                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
                                        <path d="M12 9a3.75 3.75 0 100 7.5A3.75 3.75 0 0012 9z" />
                                        <path fillRule="evenodd" d="M9.344 3.071a49.52 49.52 0 015.312 0c.967.052 1.83.585 2.332 1.39l.821 1.317c.24.383.645.643 1.11.71.386.054.77.113 1.152.177 1.432.239 2.429 1.493 2.429 2.909V18a3 3 0 01-3 3h-15a3 3 0 01-3-3V9.574c0-1.416.997-2.67 2.429-2.909.382-.064.766-.123 1.151-.178a1.56 1.56 0 001.11-.71l.822-1.315a2.942 2.942 0 012.332-1.39zM6.75 12.75a5.25 5.25 0 1110.5 0 5.25 5.25 0 01-10.5 0zm12-1.5a.75.75 0 100-1.5.75.75 0 000 1.5z" clipRule="evenodd" />
                                    </svg>
                                    Chi tiết Phóng Sự Cưới (PSC)
                                </h5>
                                <div className="space-y-4">
                                    {/* Event Date and Location */}
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                        <div>
                                            <label className="text-xs font-medium text-gray-500 block mb-1">Ngày sự kiện</label>
                                            <input
                                                type="date"
                                                value={serviceItem.pscDetails.eventDate || ''}
                                                onChange={(e) => onUpdate({
                                                    ...serviceItem,
                                                    pscDetails: { ...serviceItem.pscDetails!, eventDate: e.target.value }
                                                })}
                                                className={inputClass}
                                            />
                                        </div>
                                        <div>
                                            <label className="text-xs font-medium text-gray-500 block mb-1">Loại địa điểm</label>
                                            <select
                                                value={serviceItem.pscDetails.locationType || 'venue'}
                                                onChange={(e) => onUpdate({
                                                    ...serviceItem,
                                                    pscDetails: { ...serviceItem.pscDetails!, locationType: e.target.value as any }
                                                })}
                                                className={inputClass}
                                            >
                                                <option value="groom_home">Nhà trai</option>
                                                <option value="bride_home">Nhà gái</option>
                                                <option value="venue">Nhà hàng / Địa điểm</option>
                                                <option value="other">Khác</option>
                                            </select>
                                        </div>
                                        <div>
                                            <label className="text-xs font-medium text-gray-500 block mb-1">Địa chỉ</label>
                                            <input
                                                type="text"
                                                value={serviceItem.pscDetails.locationAddress || ''}
                                                placeholder="Nhập địa chỉ..."
                                                onChange={(e) => onUpdate({
                                                    ...serviceItem,
                                                    pscDetails: { ...serviceItem.pscDetails!, locationAddress: e.target.value }
                                                })}
                                                className={inputClass}
                                            />
                                        </div>
                                    </div>

                                    {/* Photographers Assignment */}
                                    <div>
                                        <div className="flex justify-between items-center mb-2">
                                            <label className="text-xs font-medium text-gray-500">Phân công thợ chụp ({serviceItem.pscDetails.photographers?.length || 0} người)</label>

                                            {/* Quantity Control */}
                                            <div className="flex items-center gap-2">
                                                <span className="text-xs text-gray-400">Số lượng:</span>
                                                <input
                                                    type="number"
                                                    min="1"
                                                    max="10"
                                                    className="w-16 text-center text-xs p-1 border rounded"
                                                    value={serviceItem.pscDetails.photographers?.length || 1}
                                                    onChange={(e) => {
                                                        const newCount = Math.max(1, Number(e.target.value));
                                                        const currentList = serviceItem.pscDetails?.photographers || [];
                                                        let newList = [...currentList];

                                                        if (newCount > currentList.length) {
                                                            // Add more
                                                            for (let i = currentList.length; i < newCount; i++) {
                                                                newList.push({ startTime: '', endTime: '', location: '' });
                                                            }
                                                        } else if (newCount < currentList.length) {
                                                            // Remove last
                                                            newList = newList.slice(0, newCount);
                                                        }

                                                        onUpdate({ ...serviceItem, pscDetails: { ...serviceItem.pscDetails!, photographers: newList } });
                                                    }}
                                                />
                                            </div>
                                        </div>

                                        <div className="space-y-3">
                                            {(serviceItem.pscDetails.photographers || []).map((photog, idx) => (
                                                <div key={idx} className="grid grid-cols-1 md:grid-cols-4 gap-3 p-3 bg-white dark:bg-gray-800 rounded-md border border-gray-200 dark:border-gray-700">
                                                    <div>
                                                        <label className="text-[10px] font-medium text-gray-400 block mb-1">Thợ chụp {idx + 1}</label>
                                                        <select
                                                            value={photog.staffId || ''}
                                                            onChange={(e) => {
                                                                const newPhotographers = [...serviceItem.pscDetails!.photographers];
                                                                newPhotographers[idx] = { ...newPhotographers[idx], staffId: e.target.value ? Number(e.target.value) : undefined };
                                                                onUpdate({ ...serviceItem, pscDetails: { ...serviceItem.pscDetails!, photographers: newPhotographers } });
                                                            }}
                                                            className={inputClass}
                                                        >
                                                            <option value="">Chọn nhân viên...</option>
                                                            {staffList.filter(s => s.team === 'Photo' || (s.secondaryTeams || []).includes('Photo')).map(s => (
                                                                <option key={s.id} value={s.id}>{s.name}</option>
                                                            ))}
                                                        </select>
                                                    </div>
                                                    <div>
                                                        <label className="text-[10px] font-medium text-gray-400 block mb-1">Giờ bắt đầu</label>
                                                        <input
                                                            type="time"
                                                            value={photog.startTime || ''}
                                                            onChange={(e) => {
                                                                const newPhotographers = [...serviceItem.pscDetails!.photographers];
                                                                newPhotographers[idx] = { ...newPhotographers[idx], startTime: e.target.value };
                                                                onUpdate({ ...serviceItem, pscDetails: { ...serviceItem.pscDetails!, photographers: newPhotographers } });
                                                            }}
                                                            className={inputClass}
                                                        />
                                                    </div>
                                                    <div>
                                                        <label className="text-[10px] font-medium text-gray-400 block mb-1">Giờ kết thúc</label>
                                                        <input
                                                            type="time"
                                                            value={photog.endTime || ''}
                                                            onChange={(e) => {
                                                                const newPhotographers = [...serviceItem.pscDetails!.photographers];
                                                                newPhotographers[idx] = { ...newPhotographers[idx], endTime: e.target.value };
                                                                onUpdate({ ...serviceItem, pscDetails: { ...serviceItem.pscDetails!, photographers: newPhotographers } });
                                                            }}
                                                            className={inputClass}
                                                        />
                                                    </div>
                                                    <div>
                                                        <label className="text-[10px] font-medium text-gray-400 block mb-1">Địa điểm chụp</label>
                                                        <input
                                                            type="text"
                                                            placeholder="VD: Nhà trai, Nhà hàng..."
                                                            value={photog.location || ''}
                                                            onChange={(e) => {
                                                                const newPhotographers = [...serviceItem.pscDetails!.photographers];
                                                                newPhotographers[idx] = { ...newPhotographers[idx], location: e.target.value };
                                                                onUpdate({ ...serviceItem, pscDetails: { ...serviceItem.pscDetails!, photographers: newPhotographers } });
                                                            }}
                                                            className={inputClass}
                                                        />
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}
                        {/* Collapsible Product Handover Section */}
                        <div className="mt-4 p-4 rounded-lg bg-sky-50 dark:bg-sky-900/20">
                            <button
                                type="button"
                                onClick={() => setIsHandoverCollapsed(!isHandoverCollapsed)}
                                className="w-full flex justify-between items-center font-semibold text-app-primary"
                            >
                                <span>Thông tin Bàn giao Sản phẩm</span>
                                <svg
                                    className={`h-5 w-5 transition-transform ${isHandoverCollapsed ? '' : 'rotate-180'}`}
                                    fill="none" viewBox="0 0 24 24" stroke="currentColor"
                                >
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                </svg>
                            </button>
                            {!isHandoverCollapsed && (
                                <div className="mt-3">
                                    <ProductHandoverSection
                                        pkg={serviceItem.item as ComboPackage}
                                        handoverInfo={serviceItem.productHandoverInfo!}
                                        onHandoverInfoChange={handleHandoverInfoChange}
                                        shootDayDate={serviceItem.shootDayInfo?.date}
                                        isFarApart={isFarApart}
                                        engagementPickupDate={engagementDay?.pickupDate}
                                        weddingPickupDate={weddingDay?.pickupDate}
                                        weddingDate={weddingDay?.date}
                                        contractId={contractId}
                                    />
                                </div>
                            )}
                        </div>
                    </>
                )
            }

            {/* Actions and Totals Section */}
            <div className="mt-4 pt-4 border-t border-dashed border-app space-y-3">

                {/* Auto Price Adjustments Display */}
                {(serviceItem.priceAdjustments && serviceItem.priceAdjustments.length > 0) || isAddingAdjustment ? (
                    <div className="bg-orange-50 dark:bg-orange-900/20 p-2 rounded border border-orange-200 dark:border-orange-800 mb-2">
                        <div className="flex justify-between items-center mb-1">
                            <p className="text-[10px] uppercase font-bold text-orange-800 dark:text-orange-200">Các khoản điều chỉnh / Phụ phí:</p>
                            {!isAddingAdjustment && (
                                <button type="button" onClick={() => setIsAddingAdjustment(true)} className="text-[10px] text-blue-600 hover:underline flex items-center gap-1 font-bold">
                                    <PlusIcon className="h-3 w-3" /> Thêm phụ phí
                                </button>
                            )}
                        </div>

                        <div className="space-y-1">
                            {serviceItem.priceAdjustments?.map((adj, i) => (
                                <div key={i} className="flex justify-between items-center text-xs text-orange-700 dark:text-orange-300 group">
                                    <span>- {adj.reason}</span>
                                    <div className="flex items-center gap-2">
                                        <span className="font-mono font-bold">{adj.amount > 0 ? '+' : ''}{adj.amount.toLocaleString()} đ</span>
                                        {/* Allow deleting manual adjustments (those NOT starting with keywords) */}
                                        {!adj.reason.startsWith('Nâng cấp') && !adj.reason.startsWith('Trừ tiền:') && (
                                            <button type="button" onClick={() => handleRemoveAdjustment(i)} className="text-red-500 hover:text-red-700 opacity-0 group-hover:opacity-100 transition-opacity">
                                                <TrashIcon className="h-3 w-3" />
                                            </button>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>

                        {/* Add Manual Adjustment Form */}
                        {isAddingAdjustment && (
                            <div className="mt-2 pt-2 border-t border-orange-200 grid grid-cols-12 gap-2 items-center animate-fade-in">
                                <div className="col-span-6">
                                    <input
                                        type="text"
                                        placeholder="Lý do (VD: Chụp thêm giờ)"
                                        value={newAdjReason}
                                        onChange={e => setNewAdjReason(e.target.value)}
                                        className="w-full text-xs p-1 border rounded"
                                    />
                                </div>
                                <div className="col-span-4">
                                    <CurrencyInput
                                        value={String(newAdjAmount)}
                                        onChange={val => setNewAdjAmount(Number(val))}
                                        className="w-full text-xs p-1 border rounded text-right"
                                        placeholder="Số tiền"
                                    />
                                </div>
                                <div className="col-span-2 flex gap-1">
                                    <button type="button" onClick={handleAddAdjustment} className="bg-green-600 text-white p-1 rounded hover:bg-green-700 w-full text-xs">Lưu</button>
                                    <button type="button" onClick={() => setIsAddingAdjustment(false)} className="bg-gray-300 text-gray-700 p-1 rounded hover:bg-gray-400 w-full text-xs">Hủy</button>
                                </div>
                            </div>
                        )}
                    </div>
                ) : (
                    <div className="text-right">
                        <button type="button" onClick={() => setIsAddingAdjustment(true)} className="text-xs text-blue-600 hover:underline font-medium">
                            + Thêm Phụ phí / Điều chỉnh
                        </button>
                    </div>
                )}

                {/* Quantity */}
                <div className="flex items-center justify-end space-x-2">
                    <label className="text-sm font-medium text-app-secondary">Số lượng:</label>
                    <input type="number" value={serviceItem.quantity} onChange={e => handleQuantityChange(parseInt(e.target.value, 10))} className={`${inputClass} w-20 text-center`} min="1" />
                </div>
                {/* Discount */}
                <div className="grid grid-cols-12 gap-2 items-start">
                    <label className="col-span-3 text-sm font-medium text-app-secondary self-center">Giảm giá:</label>
                    <div className="col-span-3">
                        <select value={serviceItem.discountType} onChange={e => handleDiscountChange('discountType', e.target.value)} className={`${inputClass} !p-2`}>
                            <option value="amount">VND</option>
                            <option value="percent">%</option>
                        </select>
                    </div>
                    <div className="col-span-6 relative">
                        {serviceItem.discountType === 'percent' ? (
                            <input
                                type="number"
                                value={serviceItem.discountValue}
                                onChange={e => handleDiscountChange('discountValue', e.target.value)}
                                className={inputClass}
                                placeholder="Nhập %"
                            />
                        ) : (
                            <CurrencyInput
                                value={String(serviceItem.discountValue)}
                                onChange={val => handleDiscountChange('discountValue', val)}
                                placeholder="Nhập số tiền"
                                className={inputClass}
                            />
                        )}
                        {serviceItem.discountType === 'percent' && serviceItem.discountValue > 0 && (
                            <p className="mt-1 text-xs text-app-secondary text-right pr-1 italic">
                                Tương đương: -{discountAmount.toLocaleString('vi-VN')} đ
                            </p>
                        )}
                    </div>
                </div>

                {/* Totals for this item */}
                <div className="pt-2 border-t border-app/50 text-sm space-y-1">
                    <div className="flex justify-between items-center"><span className="text-app-secondary">Tổng tiền:</span><span className="font-mono">{itemTotal.toLocaleString('vi-VN')} đ</span></div>
                    {/* Sum of Adjustments */}
                    {serviceItem.priceAdjustments && serviceItem.priceAdjustments.length > 0 && (
                        <div className="flex justify-between items-center"><span className="text-app-secondary">Phụ phí / Điều chỉnh:</span><span className="font-mono text-orange-600">{serviceItem.priceAdjustments.reduce((s, a) => s + a.amount, 0).toLocaleString('vi-VN')} đ</span></div>
                    )}
                    <div className="flex justify-between items-center"><span className="text-app-secondary">Giảm giá:</span><span className="font-mono text-red-500">- {discountAmount.toLocaleString('vi-VN')} đ</span></div>
                    <div className="flex justify-between items-center font-bold text-base"><span className="text-app-primary">Thành tiền:</span><span className="font-mono text-green-600">{(itemFinalPrice + (serviceItem.priceAdjustments?.reduce((s, a) => s + a.amount, 0) || 0)).toLocaleString('vi-VN')} đ</span></div>
                </div>
            </div>
        </div >
    );
};

export default SelectedItemCard;
