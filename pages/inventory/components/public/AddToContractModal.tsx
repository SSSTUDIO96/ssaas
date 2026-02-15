
import React, { useMemo, useState, useEffect } from 'react';
import { InventoryItem, Contract, ComboPackage, InventoryItemStatus } from '../../../../types';
import SmartSearchSelect from '../../../../components/SmartSearchSelect';
import CurrencyInput from '../../../../components/CurrencyInput';
import { XMarkIcon, LightBulbIcon, CheckBadgeIcon, CameraIcon, ExclamationTriangleIcon, ArchiveBoxIcon } from '../../../contracts/components/shared/Icons';

interface AddToContractModalProps {
    isOpen: boolean;
    onClose: () => void;
    item: InventoryItem;
    itemCode: string;
    itemName: string;
    itemPrice: number;
    variants: any[];
    contracts: Contract[];
    onConfirm: (
        contractId: string, 
        dayKey: 'engagementDay' | 'weddingDay' | 'shootDay', 
        variantId: string,
        mode: 'package' | 'extra',
        details: { 
            role?: 'bride' | 'groom' | 'groomsmen' | 'bridesmaids';
            conceptIndex?: number; 
            conceptMode?: 'existing' | 'new_included' | 'new_free' | 'new_charge';
            conceptFee?: number;
            extraPhotos?: number;
            discountType?: 'amount' | 'percent';
            discountValue?: number;
            upgradeFee?: number;
            timeRange?: { startTime?: string; endTime?: string };
            // New fields for Past Events
            actualStatus?: InventoryItemStatus;
            actualLocation?: string;
        }
    ) => void;
}

const AddToContractModal: React.FC<AddToContractModalProps> = ({ isOpen, onClose, item, itemCode, itemName, itemPrice, variants, contracts, onConfirm }) => {
    const [selectedContractId, setSelectedContractId] = useState('');
    const [selectedDayKey, setSelectedDayKey] = useState<'engagementDay' | 'weddingDay' | 'shootDay' | ''>('');
    const [selectedVariantId, setSelectedVariantId] = useState(variants.length > 0 ? variants[0].id : '');
    const [addMode, setAddMode] = useState<'package' | 'extra'>('extra');
    
    // Default Role & Concept
    const [targetRole, setTargetRole] = useState<'bride' | 'groom' | 'groomsmen' | 'bridesmaids'>('bride');
    const [targetConceptIndex, setTargetConceptIndex] = useState<number>(0);
    
    // New Concept Logic
    const [isNewConcept, setIsNewConcept] = useState(false);
    const [isExtraConcept, setIsExtraConcept] = useState(false); // Track if exceeding package limit
    const [conceptChargeMode, setConceptChargeMode] = useState<'free' | 'charge'>('charge');
    const [conceptServiceFee, setConceptServiceFee] = useState(1000000); // Default service fee
    const costumeSurcharge = Math.round(itemPrice * 0.3); // 30% of item price

    const [discountType, setDiscountType] = useState<'amount' | 'percent'>('amount');
    const [discountValue, setDiscountValue] = useState(0);

    // --- PAST EVENT STATE ---
    const [isPastEvent, setIsPastEvent] = useState(false);
    const [actualStatus, setActualStatus] = useState<InventoryItemStatus>('Sẵn sàng');
    const [actualLocation, setActualLocation] = useState('');

    // --- AUTO-SET DEFAULTS FOR DRESS/VEST ---
    useEffect(() => {
        if (isOpen) {
            const typeLower = item.itemType?.toLowerCase() || '';
            const subLower = item.subCategory?.toLowerCase() || '';
            
            if (subLower === 'váy' || typeLower.includes('váy') || typeLower.includes('cô dâu') || typeLower.includes('áo dài nữ')) {
                setTargetRole('bride');
                setAddMode('package');
            } else if (subLower === 'vest' || typeLower.includes('vest') || typeLower.includes('chú rể') || typeLower.includes('áo dài nam')) {
                setTargetRole('groom');
                setAddMode('package');
            } else {
                 setAddMode('extra'); 
            }
            setTargetConceptIndex(0);
            setIsNewConcept(false);
            setIsExtraConcept(false);
            setIsPastEvent(false);
            setActualStatus('Sẵn sàng');
            
            // Set initial location from the selected variant or first variant
            const initialVariant = variants.find(v => v.id === selectedVariantId) || variants[0];
            setActualLocation(initialVariant?.location || '');
        }
    }, [isOpen, item]);
    
    // Update location when variant changes
    useEffect(() => {
        const variant = variants.find(v => v.id === selectedVariantId);
        if (variant) {
            setActualLocation(variant.location || '');
        }
    }, [selectedVariantId, variants]);


    const contractOptions = useMemo(() => contracts.filter(c => c.status !== 'Đã hủy').map(c => ({ value: c.id, label: `${c.id} - ${c.customerInfo.name}` })), [contracts]);
    
    const selectedContract = useMemo(() => contracts.find(c => c.id === selectedContractId), [contracts, selectedContractId]);
    const mainItem = selectedContract?.items.find(i => i.type === 'Gói Combo');
    const pkg = mainItem?.item as ComboPackage | undefined;
    const dayDetails = mainItem?.studioWeddingDetails;
    const shootDetails = mainItem?.shootDayInfo;
    
    // Get Concepts List if Shoot Day is selected
    const existingConcepts = useMemo(() => {
        return shootDetails?.concepts || [];
    }, [shootDetails]);

    // Check if selected date is in the past
    useEffect(() => {
        let targetDateStr = '';
        if (selectedContractId && selectedDayKey) {
            if (selectedDayKey === 'shootDay') {
                targetDateStr = shootDetails?.date || '';
            } else if (dayDetails) {
                targetDateStr = (dayDetails as any)[selectedDayKey]?.date || '';
            }
        }

        if (targetDateStr) {
            const targetDate = new Date(targetDateStr);
            // Set to end of day to be lenient (if event is today, it's not "past" until tomorrow)
            // Or strict: set to beginning of day. Let's use strict Date object comparison.
            targetDate.setHours(23, 59, 59, 999);
            const now = new Date();
            
            if (targetDate < now) {
                setIsPastEvent(true);
            } else {
                setIsPastEvent(false);
            }
        } else {
            setIsPastEvent(false);
        }
    }, [selectedContractId, selectedDayKey, shootDetails, dayDetails]);


    // Handle Concept Selection Logic
    const handleConceptSelectChange = (val: string) => {
        const idx = Number(val);
        setTargetConceptIndex(idx);
        
        // Check package limit
        const packageConceptLimit = pkg?.shootInfo?.concepts || 1;
        
        if (idx >= existingConcepts.length) {
            setIsNewConcept(true);
            const conceptNumber = idx + 1;
            if (conceptNumber > packageConceptLimit) {
                setIsExtraConcept(true);
                setConceptChargeMode('charge'); 
            } else {
                setIsExtraConcept(false);
                setConceptChargeMode('free'); 
            }
        } else {
            setIsNewConcept(false);
            setIsExtraConcept(false);
        }
    };

    // Helper check usage conflict
    const checkUsageConflict = (pickupDate: string, returnDate: string, variantId: string) => {
        if (!pickupDate || !returnDate) return { isConflict: false, isTight: false, message: '' };
        
        // If it's a past event, we ignore conflicts because we are recording history/fact
        if (isPastEvent) return { isConflict: false, isTight: false, message: '' };

        const start = new Date(pickupDate);
        const end = new Date(returnDate);
        start.setHours(0,0,0,0); end.setHours(23,59,59,999);
        const allRecords = [...item.usageHistory.past, ...item.usageHistory.future];
        const conflict = allRecords.find(u => {
            if (u.variantId !== variantId) return false;
            const uStart = new Date(u.startDate); const uEnd = new Date(u.endDate);
            uStart.setHours(0,0,0,0); uEnd.setHours(23,59,59,999);
            return start <= uEnd && end >= uStart;
        });
        if (conflict) return { isConflict: true, isTight: false, message: `Trùng lịch với HĐ ${conflict.contractId}` };
        return { isConflict: false, isTight: false, message: '' };
    };

    const conflictStatus = useMemo(() => {
        if (!selectedContractId || !selectedDayKey || !selectedVariantId) return null;
        
        let pDate = '';
        let rDate = '';

        if (selectedDayKey === 'shootDay') {
            if (shootDetails?.date) {
                pDate = shootDetails.date;
                rDate = shootDetails.date;
            }
        } else if (dayDetails) {
            const targetDay = (dayDetails as any)[selectedDayKey];
            if (targetDay?.pickupDate && targetDay?.returnDate) {
                pDate = targetDay.pickupDate;
                rDate = targetDay.returnDate;
            }
        }

        if (!pDate || !rDate) return null;
        return checkUsageConflict(pDate, rDate, selectedVariantId);
    }, [selectedContractId, selectedDayKey, selectedVariantId, dayDetails, shootDetails, isPastEvent]);

    const calculatedUpgradeFee = useMemo(() => {
        if (addMode === 'package' && selectedContractId && selectedDayKey && pkg && selectedDayKey !== 'shootDay') {
            const eventConfig = pkg.eventDays?.[selectedDayKey === 'engagementDay' ? 'engagement' : 'wedding'];
            const maxVal = (eventConfig as any)?.maxBrideDressValue || 0;
            if (targetRole === 'bride' && maxVal > 0 && itemPrice > maxVal) return itemPrice - maxVal;
        }
        return 0;
    }, [addMode, selectedContractId, selectedDayKey, pkg, targetRole, itemPrice]);
    
    // Total for New Concept Charge
    const totalConceptCharge = useMemo(() => {
        if (!isNewConcept || !isExtraConcept || conceptChargeMode === 'free') return 0;
        return costumeSurcharge + conceptServiceFee;
    }, [isNewConcept, isExtraConcept, conceptChargeMode, costumeSurcharge, conceptServiceFee]);

    const finalUpgradeFee = useMemo(() => {
        let fee = calculatedUpgradeFee;
        if (discountValue > 0) {
            if (discountType === 'percent') {
                fee = fee - (fee * discountValue / 100);
            } else {
                fee = fee - discountValue;
            }
        }
        return Math.max(0, Math.round(fee));
    }, [calculatedUpgradeFee, discountType, discountValue]);

    if (!isOpen) return null;
    
    const handleSubmit = () => {
        if (!selectedContractId || !selectedDayKey || !selectedVariantId) { alert('Vui lòng chọn đầy đủ thông tin.'); return; }
        if (conflictStatus?.isConflict) { alert('Sản phẩm đang bị trùng lịch.'); return; }
        
        let determinedMode: 'existing' | 'new_included' | 'new_free' | 'new_charge' = 'existing';
        
        if (isNewConcept) {
            if (!isExtraConcept) {
                determinedMode = 'new_included';
            } else {
                determinedMode = conceptChargeMode === 'free' ? 'new_free' : 'new_charge';
            }
        }

        onConfirm(selectedContractId, selectedDayKey, selectedVariantId, addMode, { 
            role: addMode === 'package' ? targetRole : undefined, 
            conceptIndex: selectedDayKey === 'shootDay' ? targetConceptIndex : undefined,
            conceptMode: determinedMode,
            conceptFee: determinedMode === 'new_charge' ? conceptServiceFee : 0,
            extraPhotos: determinedMode === 'new_charge' ? 5 : 0,
            discountType: discountType, 
            discountValue: discountValue, 
            upgradeFee: calculatedUpgradeFee,
            timeRange: selectedDayKey === 'shootDay' ? { 
                startTime: shootDetails?.startTime, 
                endTime: shootDetails?.endTime 
            } : undefined,
            // Pass the actual state for past events
            actualStatus: isPastEvent ? actualStatus : undefined,
            actualLocation: isPastEvent ? actualLocation : undefined
        });
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-70 z-[200] flex justify-center items-center p-4">
            <div className="bg-white rounded-lg shadow-xl w-full max-w-md p-6 max-h-[90vh] overflow-y-auto">
                <div className="flex justify-between items-center mb-4 border-b pb-2"><h3 className="text-lg font-bold text-gray-800">Thêm vào Hợp đồng</h3><button onClick={onClose}><XMarkIcon className="h-6 w-6 text-gray-500" /></button></div>
                <div className="space-y-4">
                    <div className="p-3 bg-gray-100 rounded text-sm"><span className="font-bold block text-app-primary">{itemName}</span><div className="flex justify-between mt-1"><span className="text-xs text-gray-500">Mã: {itemCode}</span><span className="text-xs font-bold text-green-600">Giá: {itemPrice.toLocaleString()} đ</span></div></div>
                    <div><label className="block text-sm font-medium text-gray-700 mb-1">1. Chọn Hợp đồng</label><SmartSearchSelect options={contractOptions} value={selectedContractId} onChange={setSelectedContractId} placeholder="Nhập tên, SĐT hoặc mã HĐ..." className="w-full"/></div>
                    {selectedContractId && (
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">2. Chọn Ngày sử dụng</label>
                            <select className="block w-full p-2 border rounded-md text-sm bg-blue-50 border-blue-200 text-blue-800 font-medium" value={selectedDayKey} onChange={e => setSelectedDayKey(e.target.value as any)}>
                                <option value="">-- Chọn ngày --</option>
                                <option value="shootDay">📸 Ngày chụp Studio {shootDetails?.date ? `(${new Date(shootDetails.date).toLocaleDateString('vi-VN')})` : '(Chưa chốt ngày)'}</option>
                                {dayDetails?.engagementDay && (
                                    <option value="engagementDay">💍 Ngày Ăn Hỏi {dayDetails.engagementDay.date ? `(${new Date(dayDetails.engagementDay.date).toLocaleDateString('vi-VN')})` : ''}</option>
                                )}
                                {dayDetails?.weddingDay && (
                                    <option value="weddingDay">❤️ Ngày Cưới {dayDetails.weddingDay.date ? `(${new Date(dayDetails.weddingDay.date).toLocaleDateString('vi-VN')})` : ''}</option>
                                )}
                            </select>
                        </div>
                    )}
                    <div><label className="block text-sm font-medium text-gray-700 mb-1">3. Chọn Phiên bản (Size)</label><select className="block w-full p-2 border rounded-md text-sm" value={selectedVariantId} onChange={e => setSelectedVariantId(e.target.value)}>{variants.map(v => (<option key={v.id} value={v.id}>Size: {v.size || 'FS'} - Kho: {v.location}</option>))}</select></div>
                    {conflictStatus?.isConflict && <div className="p-2 bg-red-100 text-red-700 text-xs rounded border border-red-200">{conflictStatus.message}</div>}
                    
                    {/* PAST EVENT ADJUSTMENT */}
                    {isPastEvent && selectedContractId && selectedDayKey && (
                        <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-md animate-fade-in">
                            <div className="flex items-center gap-2 mb-2 text-yellow-800 font-bold text-sm">
                                <ExclamationTriangleIcon className="h-4 w-4" />
                                <span>Cập nhật thực tế (Vì ngày chụp đã qua)</span>
                            </div>
                            <p className="text-xs text-gray-600 mb-3">
                                Sự kiện này đã diễn ra. Vui lòng xác nhận trạng thái hiện tại của sản phẩm trong kho:
                            </p>
                            <div className="space-y-3">
                                <div>
                                    <label className="block text-xs font-bold text-gray-700 mb-1">Trạng thái hiện tại</label>
                                    <select 
                                        value={actualStatus} 
                                        onChange={e => setActualStatus(e.target.value as InventoryItemStatus)} 
                                        className="block w-full p-2 border rounded-md text-sm bg-white"
                                    >
                                        <option value="Sẵn sàng">Sẵn sàng (Đã trả về kho)</option>
                                        <option value="Bảo trì">Bảo trì (Giặt/Sửa)</option>
                                        <option value="Loại bỏ">Loại bỏ (Hư hỏng/Mất)</option>
                                        <option value="Chờ trả bù">Đang bị giữ (Khách chưa trả)</option>
                                    </select>
                                </div>
                                {actualStatus !== 'Loại bỏ' && (
                                    <div>
                                        <label className="block text-xs font-bold text-gray-700 mb-1">Vị trí hiện tại (Tủ/Kệ)</label>
                                        <input 
                                            type="text" 
                                            value={actualLocation} 
                                            onChange={e => setActualLocation(e.target.value)} 
                                            className="block w-full p-2 border rounded-md text-sm"
                                            placeholder="VD: Tủ A1, Kho giặt..."
                                        />
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    {/* STUDIO SHOOT SPECIFIC LOGIC (Show only if not handled by Past Event logic effectively, or keep for consistency) */}
                    {selectedContractId && selectedDayKey === 'shootDay' && (
                         <div className="pt-2 border-t border-dashed border-gray-300">
                             <p className="text-sm font-bold text-green-600 mb-2 flex items-center gap-1">
                                 <LightBulbIcon className="h-4 w-4"/>
                                 4. Thiết lập cho Buổi Chụp
                             </p>
                             
                             <div className="mb-3">
                                 <label className="block text-xs font-medium text-gray-600 mb-1">Dành cho ai?</label>
                                 <div className="flex gap-4">
                                    <label className="flex items-center gap-2 cursor-pointer"><input type="radio" checked={targetRole === 'bride'} onChange={() => setTargetRole('bride')} className="text-green-600" /><span className="text-sm">Cô dâu / Nữ</span></label>
                                    <label className="flex items-center gap-2 cursor-pointer"><input type="radio" checked={targetRole === 'groom'} onChange={() => setTargetRole('groom')} className="text-green-600" /><span className="text-sm">Chú rể / Nam</span></label>
                                </div>
                             </div>

                             {/* Concept Selection */}
                             <div>
                                 <label className="block text-xs font-medium text-gray-600 mb-1">Thuộc Concept nào?</label>
                                 <select 
                                    className="block w-full p-2 border rounded-md text-sm bg-green-50 border-green-200 text-green-800 font-bold"
                                    value={targetConceptIndex}
                                    onChange={(e) => handleConceptSelectChange(e.target.value)}
                                 >
                                     {existingConcepts.map((c, idx) => (
                                         <option key={idx} value={idx}>
                                             Concept {idx + 1}: {c.conceptId === 'custom' ? (c.customConceptDescription || 'Tự chọn') : c.conceptId}
                                         </option>
                                     ))}
                                     <option value={existingConcepts.length}>+ Tạo Concept Mới (Concept {existingConcepts.length + 1})</option>
                                 </select>
                             </div>

                             {/* New Concept Config */}
                             {isNewConcept && (
                                <div className="mt-3 p-3 bg-white border border-yellow-300 rounded-lg shadow-sm">
                                    {isExtraConcept ? (
                                        // Case: Extra Concept (Exceeds Limit)
                                        <>
                                            <div className="mb-2 text-xs font-bold text-orange-600 bg-orange-50 p-1.5 rounded text-center border border-orange-200">
                                                Concept Phát sinh (Gói {pkg?.shootInfo?.concepts || 1} concept)
                                            </div>
                                            <div className="flex gap-4 mb-3 border-b border-yellow-100 pb-2">
                                                <label className="flex items-center gap-2 cursor-pointer">
                                                    <input type="radio" checked={conceptChargeMode === 'charge'} onChange={() => setConceptChargeMode('charge')} className="text-orange-600"/>
                                                    <span className="text-sm font-bold text-orange-700">Tính phí phát sinh</span>
                                                </label>
                                                <label className="flex items-center gap-2 cursor-pointer">
                                                    <input type="radio" checked={conceptChargeMode === 'free'} onChange={() => setConceptChargeMode('free')} className="text-green-600"/>
                                                    <span className="text-sm font-medium text-gray-600">Miễn phí (Đổi ý)</span>
                                                </label>
                                            </div>

                                            {conceptChargeMode === 'charge' && (
                                                <div className="space-y-2 text-xs">
                                                    <div className="flex justify-between items-center text-gray-600">
                                                        <span>Phụ phí trang phục (30%):</span>
                                                        <span className="font-mono font-bold">{costumeSurcharge.toLocaleString()} đ</span>
                                                    </div>
                                                    <div>
                                                        <div className="flex justify-between items-center text-gray-600 mb-1">
                                                            <span>Phí dịch vụ Concept (Photo/Make):</span>
                                                            <span className="text-[10px] italic text-gray-400">Có thể sửa</span>
                                                        </div>
                                                        <CurrencyInput 
                                                            value={String(conceptServiceFee)} 
                                                            onChange={(val) => setConceptServiceFee(Number(val))} 
                                                            className="w-full p-1.5 text-right border rounded text-xs font-bold text-orange-600"
                                                        />
                                                    </div>
                                                    <div className="flex justify-between items-center pt-2 border-t border-dashed border-gray-300">
                                                        <span className="font-bold text-orange-800 uppercase">Tổng cộng vào HĐ:</span>
                                                        <span className="font-mono font-black text-base text-red-600">{totalConceptCharge.toLocaleString()} đ</span>
                                                    </div>
                                                    <div className="flex items-center gap-1.5 bg-green-50 p-1.5 rounded text-green-700 border border-green-200 mt-1">
                                                        <CameraIcon className="h-3 w-3" />
                                                        <span className="font-bold">Quyền lợi:</span> Tự động cộng thêm <strong className="text-lg">5</strong> ảnh sửa.
                                                    </div>
                                                </div>
                                            )}
                                        </>
                                    ) : (
                                        // Case: Included in Package
                                        <div className="text-center p-2">
                                            <span className="text-sm font-bold text-green-700 flex items-center justify-center gap-2">
                                                <CheckBadgeIcon className="h-5 w-5"/>
                                                Concept Trong Gói ({targetConceptIndex + 1}/{pkg?.shootInfo?.concepts || 1})
                                            </span>
                                            <p className="text-xs text-gray-500 mt-1">Không phát sinh chi phí.</p>
                                        </div>
                                    )}
                                </div>
                             )}
                        </div>
                    )}

                    {/* EVENT DAY SPECIFIC LOGIC */}
                    {selectedContractId && selectedDayKey !== 'shootDay' && (
                        <div className="pt-2 border-t border-dashed border-gray-300">
                            <label className="block text-sm font-bold text-blue-600 mb-2">4. Hình thức thêm (Ngày Tiệc)</label>
                            <div className="flex gap-4 mb-3">
                                <label className="flex items-center gap-2 cursor-pointer"><input type="radio" checked={addMode === 'package'} onChange={() => { setAddMode('package'); setDiscountValue(0); }} className="text-blue-600" /><span className="text-sm">Trong gói (Theo suất)</span></label>
                                <label className="flex items-center gap-2 cursor-pointer"><input type="radio" checked={addMode === 'extra'} onChange={() => { setAddMode('extra'); setDiscountValue(0); }} className="text-purple-600" /><span className="text-sm">Thuê thêm (Ngoài gói)</span></label>
                            </div>
                        
                            {addMode === 'package' ? (
                                <div className="p-3 bg-blue-50 rounded border border-blue-100 space-y-3">
                                    <div>
                                        <label className="block text-xs font-semibold text-blue-800 mb-1">Vai trò sử dụng</label>
                                        <select value={targetRole} onChange={e => setTargetRole(e.target.value as any)} className="block w-full p-1.5 text-sm border rounded">
                                            <option value="bride">Cô dâu</option>
                                            <option value="groom">Chú rể</option>
                                            <option value="bridesmaids">Bê lễ Nữ</option>
                                            <option value="groomsmen">Bê lễ Nam</option>
                                        </select>
                                    </div>
                                    {calculatedUpgradeFee > 0 && (
                                        <div className="flex flex-col gap-2 text-xs bg-orange-50 p-2 rounded border border-orange-200">
                                            <div className="flex items-start gap-2 text-orange-800">
                                                <ExclamationTriangleIcon className="h-4 w-4 shrink-0 mt-0.5" />
                                                <div><p className="font-bold">Phát sinh phí nâng cấp!</p><p>Giá trị váy vượt định mức gói.</p></div>
                                            </div>
                                            <div className="flex justify-between items-center text-gray-600 mt-1"><span>Phí gốc:</span><span className="font-mono">{calculatedUpgradeFee.toLocaleString()} đ</span></div>
                                            
                                            <div className="flex gap-2 items-center h-9 mt-1">
                                                <label className="font-semibold text-orange-800 whitespace-nowrap min-w-[60px]">Giảm giá:</label>
                                                <select value={discountType} onChange={e => setDiscountType(e.target.value as any)} className="h-full p-1 text-xs border rounded w-16 bg-white"><option value="amount">VNĐ</option><option value="percent">%</option></select>
                                                <div className="flex-grow h-full relative">
                                                    {discountType === 'percent' ? (<input type="number" value={discountValue} onChange={e => setDiscountValue(Number(e.target.value))} className="w-full h-full p-2 text-xs border rounded" placeholder="%" />) : (<CurrencyInput value={String(discountValue)} onChange={val => setDiscountValue(Number(val))} className="w-full h-full p-2 text-xs border rounded" placeholder="0" />)}
                                                </div>
                                            </div>
                                            <div className="border-t border-orange-200 pt-1 mt-1 flex justify-between items-center">
                                                <span className="font-bold text-orange-800">Sẽ cộng thêm vào HĐ:</span>
                                                <span className="font-bold text-red-600 text-sm">{finalUpgradeFee.toLocaleString()} đ</span>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            ) : (
                                <div className="p-3 bg-purple-50 rounded border border-purple-100 space-y-3">
                                    <p className="text-xs text-purple-800 font-medium">Sẽ tính phí thuê ngoài: <strong>{itemPrice.toLocaleString()} đ</strong></p>
                                    <div className="flex gap-2 items-center h-9">
                                        <label className="text-xs font-semibold whitespace-nowrap min-w-[60px]">Giảm giá:</label>
                                        <select value={discountType} onChange={e => setDiscountType(e.target.value as any)} className="h-full p-1 text-xs border rounded w-16 bg-white"><option value="amount">VNĐ</option><option value="percent">%</option></select>
                                        <div className="w-full h-full relative">
                                            {discountType === 'percent' ? (<input type="number" value={discountValue} onChange={e => setDiscountValue(Number(e.target.value))} className="w-full h-full p-2 text-xs border rounded" placeholder="%" />) : (<CurrencyInput value={String(discountValue)} onChange={val => setDiscountValue(Number(val))} className="w-full h-full p-2 text-xs border rounded" placeholder="0" />)}
                                        </div>
                                    </div>
                                    <div className="text-right text-xs font-bold text-purple-700 border-t border-purple-200 pt-1 mt-1">Thành tiền: {discountType === 'percent' ? (itemPrice * (1 - discountValue/100)).toLocaleString() : Math.max(0, itemPrice - discountValue).toLocaleString()} đ</div>
                                </div>
                            )}
                        </div>
                    )}
                </div>
                <div className="flex justify-end gap-2 mt-6"><button onClick={onClose} className="px-4 py-2 bg-gray-200 rounded text-sm font-medium">Hủy</button><button onClick={handleSubmit} disabled={conflictStatus?.isConflict} className="px-4 py-2 bg-blue-600 text-white rounded text-sm font-bold hover:bg-blue-700 disabled:bg-gray-400">Xác nhận Thêm</button></div>
            </div>
        </div>
    );
};

export default AddToContractModal;
