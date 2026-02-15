
import React, { useState, useMemo, useEffect } from 'react';
import { Contract, StudioEventDayDetails, SelectedItemCostume, CostumeReturnPayload, CostumeReturnCondition, ItemReturnDecision, InventoryItem, CostumeRoleKey } from '../../../../types';
import CurrencyInput from '../../../../components/CurrencyInput';
import { useInventory, useContracts } from '../../../../contexts/AppContext'; 
import { getVietnamDateString } from '../../../../utils/dateUtils';
import { XMarkIcon } from '../shared/Icons';

interface UnrolledItem {
  uniqueId: string;
  inventoryItemId: string;
  variantId: string;
  name: string;
  size?: string;
  groupKey: CostumeRoleKey | 'extraRentals';
  location: string;
  originalLocation?: string; 
  rentalPrice: number;
  itemInstanceIndex: number;
  resolvingLogIndex?: number;
  depositAmount?: number;
}

interface CostumeReturnModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: (payload: CostumeReturnPayload) => void;
    contract: Contract;
    dayKey: 'engagementDay' | 'weddingDay';
    returnMode: 'primary' | 'deferred';
}

const CostumeReturnModal: React.FC<CostumeReturnModalProps> = ({ isOpen, onClose, onSave, contract, dayKey, returnMode }) => {
    const [decisions, setDecisions] = useState<Record<string, Partial<Omit<ItemReturnDecision, 'decisionId'>>>>({});
    const [isLate, setIsLate] = useState(false);
    const { inventoryItems } = useInventory();
    const { handleCostumeReturn } = useContracts();

    const dayDetails = useMemo(() => contract.items.find(i => i.type === 'Gói Combo')?.studioWeddingDetails?.[dayKey], [contract, dayKey]);

    const getBestLocationSuggestion = (item: InventoryItem | undefined, currentVariantId: string): string => {
        if (!item) return '';
        const allVariants = item.variants.filter(v => v.status !== 'Loại bỏ');
        const currentVariant = allVariants.find(v => v.id === currentVariantId);
        const isTemporaryLocation = (loc: string) => {
            if (!loc) return true;
            const lower = loc.toLowerCase().trim();
            const tempKeywords = ['chờ', 'lễ tân', 'soạn', 'khách', 'bàn giao', 'xử lý', 'ship', 'a0']; 
            return tempKeywords.some(k => lower.includes(k));
        };
        if (currentVariant && currentVariant.originalLocation && !isTemporaryLocation(currentVariant.originalLocation)) {
            return currentVariant.originalLocation;
        }
        if (item.editHistory && item.editHistory.length > 0) {
            const sortedHistory = [...item.editHistory].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
            for (const record of sortedHistory) {
                if ((record.field === 'Vị trí' || record.field.includes('location'))) {
                     const oldLoc = record.oldValue;
                     const newLoc = record.newValue;
                     if (isTemporaryLocation(newLoc) && oldLoc && !isTemporaryLocation(oldLoc)) return oldLoc;
                     if (newLoc && !isTemporaryLocation(newLoc)) return newLoc; 
                }
                if (record.field === 'Nhập kho' && record.newValue && !isTemporaryLocation(record.newValue)) return record.newValue;
            }
        }
        const stableSibling = allVariants.find(v => v.id !== currentVariantId && v.status === 'Sẵn sàng' && v.location && !isTemporaryLocation(v.location));
        if (stableSibling) return stableSibling.location;
        if (currentVariant && currentVariant.location && !isTemporaryLocation(currentVariant.location)) return currentVariant.location;
        return '';
    };

    const { costumeGroupsToProcess, unrolledItemsByGroup } = useMemo(() => {
        const groups: { key: CostumeRoleKey | 'extraRentals'; label: string }[] = [
            { key: 'bride', label: 'Cô dâu' }, { key: 'groom', label: 'Chú rể' },
            { key: 'bridesmaids', label: 'Bê lễ Nữ' }, { key: 'groomsmen', label: 'Bê lễ Nam' },
            { key: 'extraRentals', label: 'Thuê thêm' },
        ];
        const unrolled: Record<string, UnrolledItem[]> = {};
        const activeGroups: { key: CostumeRoleKey | 'extraRentals'; label: string }[] = [];
        if (dayDetails?.costumes) {
            groups.forEach(({ key, label }) => {
                const groupData = key === 'extraRentals' ? null : (dayDetails.costumes as any)[key];
                const items: SelectedItemCostume[] = key === 'extraRentals' ? dayDetails.costumes.extraRentals : (groupData && (groupData.useService || groupData.items?.length > 0)) ? groupData.items : [];
                if (items && items.length > 0) {
                    unrolled[key] = [];
                    items.forEach(item => {
                        const masterItem = inventoryItems.find(i => i.id === item.inventoryItemId);
                        const originalLocationSuggestion = getBestLocationSuggestion(masterItem, item.variantId);
                        const currentVariant = masterItem?.variants.find(v => v.id === item.variantId);
                        const currentLocation = currentVariant?.location || '';
                        if (returnMode === 'primary') {
                            const resolvedCount = item.returnLog?.filter(log => log.resolved || ['nguyen-ven', 'mat', 'hu-hong', 'ban-nhe'].includes(log.condition) || (log.condition === 'thieu' && log.action === 'compensate')).length || 0;
                            const pendingDeferredCount = item.returnLog?.filter(log => !log.resolved && log.condition === 'thieu' && log.action === 'return-later').length || 0;
                            const skipCount = resolvedCount + pendingDeferredCount;
                            for (let i = skipCount; i < item.quantity; i++) {
                                unrolled[key].push({ uniqueId: `${item.variantId}-${i}`, inventoryItemId: item.inventoryItemId, variantId: item.variantId, name: item.name, size: item.size, groupKey: key, location: currentLocation, originalLocation: originalLocationSuggestion, rentalPrice: masterItem?.rentalPrice || 0, itemInstanceIndex: i });
                            }
                        } else {
                            (item.returnLog || []).forEach((log, index) => {
                                if (!log.resolved && log.condition === 'thieu' && log.action === 'return-later') {
                                    unrolled[key].push({ uniqueId: `${item.variantId}-${index}-deferred`, inventoryItemId: item.inventoryItemId, variantId: item.variantId, name: item.name, size: item.size, groupKey: key, location: currentLocation, originalLocation: originalLocationSuggestion, rentalPrice: masterItem?.rentalPrice || 0, itemInstanceIndex: index, resolvingLogIndex: index, depositAmount: log.depositAmount || 0 });
                                }
                            });
                        }
                    });
                    if (unrolled[key].length > 0) activeGroups.push({ key, label });
                }
            });
        }
        return { costumeGroupsToProcess: activeGroups, unrolledItemsByGroup: unrolled };
    }, [dayDetails, inventoryItems, returnMode, isOpen]);
    
    useEffect(() => {
        if(isOpen) {
             const initialDecisions: Record<string, Partial<Omit<ItemReturnDecision, 'decisionId'>>> = {};
             const allItems = (Object.values(unrolledItemsByGroup) as UnrolledItem[][]).flat();
             allItems.forEach((itemInfo: UnrolledItem) => {
                initialDecisions[itemInfo.uniqueId] = { condition: 'nguyen-ven', newLocation: itemInfo.originalLocation || '', compensationAmount: 0, decisionDate: getVietnamDateString() };
             });
             setDecisions(initialDecisions);
             setIsLate(false);
        }
    }, [isOpen, unrolledItemsByGroup]);

    if (!isOpen || !dayDetails) return null;
    
    const handleDecisionChange = (uniqueId: string, field: keyof Omit<ItemReturnDecision, 'decisionId'>, value: any) => {
        setDecisions(prev => {
            const newDecisions = { ...prev };
            const currentDecision = newDecisions[uniqueId] || { condition: 'nguyen-ven' };
            const updatedDecision = { ...currentDecision, [field]: value };
            const allItemsFlat: UnrolledItem[] = (Object.values(unrolledItemsByGroup) as UnrolledItem[][]).flat();
            const itemInfo = allItemsFlat.find(i => i.uniqueId === uniqueId);
            if (field === 'condition') {
                updatedDecision.notes = ''; updatedDecision.compensationAmount = 0; updatedDecision.newReturnDate = ''; updatedDecision.depositAmount = 0; updatedDecision.action = undefined; updatedDecision.newLocation = '';
                if (value === 'nguyen-ven') updatedDecision.newLocation = itemInfo?.originalLocation || '';
                else if (value === 'mat' || value === 'hu-hong') { if (value === 'mat') updatedDecision.compensationAmount = itemInfo?.rentalPrice || 0; updatedDecision.notes = value === 'mat' ? 'Khách hàng làm mất' : 'Hư hỏng cần bồi thường'; if (value === 'hu-hong') updatedDecision.newLocation = 'Kho Xử Lý'; }
                else if (value === 'thieu') updatedDecision.action = 'return-later';
                else if (value === 'ban-nhe') { updatedDecision.notes = 'Bẩn/Lỗi nhẹ, cần giặt ủi/sửa'; updatedDecision.newLocation = 'Kho Xử Lý'; }
            }
            if (field === 'action' && value === 'compensate') { if (!updatedDecision.compensationAmount) updatedDecision.compensationAmount = itemInfo?.rentalPrice || 0; updatedDecision.notes = 'Khách làm mất (báo thiếu)'; }
            newDecisions[uniqueId] = updatedDecision;
            return newDecisions;
        });
    };
    
    const handleSubmit = () => {
        const payload: CostumeReturnPayload = {
            isLate, returnMode,
            decisions: (Object.entries(decisions) as [string, Partial<Omit<ItemReturnDecision, 'decisionId'>>][]).map(([uniqueId, decision]) => {
                const allItemsFlat = (Object.values(unrolledItemsByGroup) as UnrolledItem[][]).flat();
                const itemInfo = allItemsFlat.find(i => i.uniqueId === uniqueId)!;
                const finalAction = decision.action || (decision.condition === 'thieu' ? 'return-later' : undefined);
                const decisionData: Omit<ItemReturnDecision, 'decisionId' | 'resolved' | 'resolvedDate'> = { condition: decision.condition!, action: finalAction, notes: decision.notes, compensationAmount: decision.compensationAmount, depositAmount: decision.depositAmount, decisionDate: getVietnamDateString(), newReturnDate: decision.newReturnDate, newLocation: decision.newLocation };
                return { groupKey: itemInfo.groupKey, inventoryItemId: itemInfo.inventoryItemId, variantId: itemInfo.variantId, itemInstanceIndex: itemInfo.itemInstanceIndex, resolvingLogIndex: itemInfo.resolvingLogIndex, decisionData: decisionData };
            })
        };
        onSave(payload); 
    };
    
    const financialSummary = useMemo(() => {
        if (returnMode !== 'deferred') return null;
        let totalDeposit = 0; let totalCompensation = 0;
        (Object.values(unrolledItemsByGroup) as UnrolledItem[][]).flat().forEach(item => {
             const decision = decisions[item.uniqueId];
             if (decision) { totalDeposit += (item.depositAmount || 0); totalCompensation += (decision.compensationAmount || 0); }
        });
        const diff = totalCompensation - totalDeposit;
        return { totalDeposit, totalCompensation, diff };
    }, [unrolledItemsByGroup, decisions, returnMode]);

    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 z-[70] flex justify-center items-center p-4" onClick={onClose}>
            <div className="bg-app-card rounded-lg shadow-xl w-full max-w-4xl m-4 flex flex-col max-h-[90vh]" onClick={e => e.stopPropagation()}>
                <div className="p-4 border-b border-app">
                    <h3 className="text-xl font-bold text-app-primary">{returnMode === 'primary' ? 'Xác nhận Trả đồ' : 'Xử lý Trả bù (Đồ thiếu)'}</h3>
                    <p className="text-sm text-app-secondary">Hợp đồng: {contract.id} - Ngày: {new Date().toLocaleDateString('vi-VN')}</p>
                </div>
                <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
                    {returnMode === 'primary' && (
                         <div className="flex items-center mb-4"><input id="isLate" type="checkbox" checked={isLate} onChange={e => setIsLate(e.target.checked)} className="h-4 w-4 rounded border-gray-400 text-[var(--color-accent-600)] focus:ring-[var(--color-accent-500)]" /><label htmlFor="isLate" className="ml-2 text-sm font-medium text-red-600">Khách trả đồ trễ hẹn</label></div>
                    )}
                    {costumeGroupsToProcess.map(({ key, label }) => (
                        <div key={key} className="p-4 border border-app rounded-md bg-white dark:bg-gray-900/50">
                            <h4 className="font-semibold text-app-primary mb-3 border-b border-app/50 pb-1">{label}</h4>
                            <div className="space-y-4">
                                {(unrolledItemsByGroup[key] || []).map(item => {
                                    const decision = decisions[item.uniqueId] || { condition: 'nguyen-ven' };
                                    const deposit = item.depositAmount || 0;
                                    const compensation = decision.compensationAmount || 0;
                                    const diff = compensation - deposit;
                                    return (
                                        <div key={item.uniqueId} className="p-3 bg-app-bg rounded-md border border-app shadow-sm grid grid-cols-12 gap-4">
                                            <div className="col-span-4">
                                                <p className="text-sm font-bold text-app-primary">{item.name}</p>
                                                <p className="text-xs text-app-secondary">Size: {item.size || 'N/A'}</p>
                                                <p className="text-xs text-app-secondary font-mono">{item.inventoryItemId}</p>
                                                {returnMode === 'deferred' && <p className="text-xs text-purple-600 font-bold mt-1">Đã cọc: {deposit.toLocaleString('vi-VN')} đ</p>}
                                            </div>
                                            <div className="col-span-8 space-y-3">
                                                <div>
                                                    <label className="block text-xs font-medium text-app-secondary mb-1">Tình trạng xử lý</label>
                                                    <select value={decision.condition} onChange={e => handleDecisionChange(item.uniqueId, 'condition', e.target.value)} className="w-full p-2 border rounded-md text-sm bg-app-card">
                                                        <option value="nguyen-ven">Đã trả (Nguyên vẹn)</option>
                                                        <option value="ban-nhe">Trả nhưng Bẩn/Lỗi nhẹ</option>
                                                        <option value="hu-hong">Trả nhưng Hư hỏng (Đền bù)</option>
                                                        {returnMode === 'primary' && <option value="thieu">Thiếu</option>}
                                                        <option value="mat">Mất / Không thể trả (Đền bù)</option>
                                                    </select>
                                                </div>
                                                {decision.condition === 'nguyen-ven' && (
                                                    <div><label className="block text-xs font-medium text-app-secondary mb-1">Vị trí cất đồ {item.originalLocation ? <span className="text-green-600 font-bold">(Gợi ý kho: {item.originalLocation})</span> : ''}</label><input type="text" value={decision.newLocation || ''} onChange={e => handleDecisionChange(item.uniqueId, 'newLocation', e.target.value)} className="w-full p-2 border rounded-md text-sm bg-app-card" placeholder={item.originalLocation || "VD: Kệ A, Tủ 1..."}/></div>
                                                )}
                                                {decision.condition === 'ban-nhe' && (
                                                     <div className="p-2 bg-orange-50 dark:bg-orange-900/20 rounded border border-orange-200"><label className="block text-xs font-medium text-gray-500 mb-1">Ghi chú tình trạng</label><input type="text" value={decision.notes || ''} onChange={e => handleDecisionChange(item.uniqueId, 'notes', e.target.value)} className="w-full text-sm p-2 border rounded-md" placeholder="VD: Dính bẩn, cần giặt hấp..."/><p className="text-[10px] text-orange-600 mt-1 italic">* Sản phẩm sẽ được chuyển vào danh sách 'Chờ xử lý' (Kho xử lý).</p></div>
                                                )}
                                                {(decision.condition === 'hu-hong' || decision.condition === 'mat') && (
                                                    <div className="p-3 bg-red-50 dark:bg-red-900/20 rounded-md border border-red-200 space-y-2">
                                                         <div className="grid grid-cols-2 gap-3">
                                                            <div><label className="block text-xs font-medium text-red-700 mb-1">Lý do/Ghi chú *</label><input type="text" value={decision.notes || ''} onChange={e => handleDecisionChange(item.uniqueId, 'notes', e.target.value)} className="w-full text-sm p-2 border rounded-md" required placeholder="VD: Rách không sửa được..."/></div>
                                                            <div><label className="block text-xs font-medium text-red-700 mb-1">Số tiền bồi thường/phạt *</label><CurrencyInput value={String(decision.compensationAmount || '')} onChange={val => handleDecisionChange(item.uniqueId, 'compensationAmount', Number(val))} /></div>
                                                        </div>
                                                        {decision.condition === 'hu-hong' && <p className="text-[10px] text-orange-600 mt-1 italic">* Sản phẩm sẽ được chuyển vào danh sách 'Chờ xử lý' (Kho xử lý).</p>}
                                                    </div>
                                                )}
                                                 {decision.condition === 'thieu' && returnMode === 'primary' && (
                                                    <div className="p-3 bg-purple-50 dark:bg-purple-900/20 rounded-md border border-purple-200 space-y-3">
                                                        <div className="flex items-center gap-4"><label className="flex items-center gap-2 cursor-pointer"><input type="radio" name={`action_${item.uniqueId}`} checked={decision.action === 'return-later'} onChange={() => handleDecisionChange(item.uniqueId, 'action', 'return-later')} className="text-purple-600" /><span className="text-sm font-medium">Thiếu (Hẹn trả)</span></label><label className="flex items-center gap-2 cursor-pointer"><input type="radio" name={`action_${item.uniqueId}`} checked={decision.action === 'compensate'} onChange={() => handleDecisionChange(item.uniqueId, 'action', 'compensate')} className="text-red-600" /><span className="text-sm font-medium">Làm mất (Đền)</span></label></div>
                                                        {decision.action === 'return-later' && (
                                                            <div className="grid grid-cols-2 gap-3 pt-2 border-t border-purple-200">
                                                                <div><label className="block text-[10px] uppercase font-bold text-gray-400">Ngày hẹn trả</label><input type="date" value={decision.newReturnDate || ''} onChange={e => handleDecisionChange(item.uniqueId, 'newReturnDate', e.target.value)} className="w-full text-sm p-2 border rounded-md"/></div>
                                                                <div><label className="block text-[10px] uppercase font-bold text-gray-400">Tiền cọc (Đang giữ)</label><CurrencyInput value={String(decision.depositAmount || '')} onChange={val => handleDecisionChange(item.uniqueId, 'depositAmount', Number(val))} placeholder="0" /></div>
                                                            </div>
                                                        )}
                                                        {decision.action === 'compensate' && (
                                                            <div className="grid grid-cols-2 gap-3 pt-2 border-t border-purple-200">
                                                                <div><label className="block text-[10px] uppercase font-bold text-gray-400">Lý do</label><input type="text" value={decision.notes || ''} onChange={e => handleDecisionChange(item.uniqueId, 'notes', e.target.value)} className="w-full text-sm p-2 border rounded-md" placeholder="VD: Báo mất..."/></div>
                                                                <div><label className="block text-[10px] uppercase font-bold text-gray-400">Số tiền bồi thường</label><CurrencyInput value={String(decision.compensationAmount || '')} onChange={val => handleDecisionChange(item.uniqueId, 'compensationAmount', Number(val))} /></div>
                                                            </div>
                                                        )}
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    ))}
                </div>
                {financialSummary && (
                    <div className="p-4 bg-gray-50 dark:bg-gray-800 border-t border-app">
                        <div className="flex justify-between items-center text-sm font-semibold mb-2"><span>Tổng tiền cọc (giữ):</span><span>{financialSummary.totalDeposit.toLocaleString('vi-VN')} đ</span></div>
                        <div className="flex justify-between items-center text-sm font-semibold mb-2"><span>Tổng phí bồi thường:</span><span className="text-red-500">{financialSummary.totalCompensation.toLocaleString('vi-VN')} đ</span></div>
                         <div className="flex justify-between items-center text-base font-bold border-t border-dashed border-gray-300 pt-2"><span>Tổng kết toán:</span><span className={financialSummary.diff >= 0 ? 'text-red-600' : 'text-green-600'}>{financialSummary.diff >= 0 ? `Khách trả thêm: ${financialSummary.diff.toLocaleString('vi-VN')} đ` : `Hoàn tiền khách: ${Math.abs(financialSummary.diff).toLocaleString('vi-VN')} đ`}</span></div>
                    </div>
                )}
                <div className="flex justify-end p-4 bg-app-bg/50 border-t border-app gap-3">
                    <button type="button" onClick={onClose} className="px-6 py-2 rounded-lg text-sm font-medium bg-gray-200">Hủy</button>
                    <button type="button" onClick={handleSubmit} className="px-6 py-2 rounded-lg text-sm font-medium text-white bg-green-600 hover:bg-green-700">Lưu & Hoàn tất</button>
                </div>
            </div>
        </div>
    );
};

export default CostumeReturnModal;
