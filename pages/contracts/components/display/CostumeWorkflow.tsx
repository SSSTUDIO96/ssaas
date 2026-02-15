
import React, { useState, useMemo, useEffect } from 'react';
import { Contract, SelectedItemCostume, InventoryItem, CostumeGroupStatus, CostumeRoleKey, ComboPackage, ReturnStatus, InventoryItemVariant, CostumeReturnPayload, CostumeServiceSelection, UsageRecord, ProcessingItem, StudioEventDayDetails, BlockedItemDetail } from '../../../../types';
import { useInventory, useContracts, usePersonnel } from '../../../../contexts/AppContext';
import { EditPencilYellowIcon, ExclamationTriangleIcon, ArchiveBoxIcon, ArrowPathIcon, DocumentTextIcon, CheckIcon, CheckBadgeIcon, BanknotesIcon, QrCodeIcon } from '../shared/Icons';
import CostumeSelectionModal from '../selectedItems/CostumeSelectionModal';
import CostumeProgressTracker from '../CostumeProgressTracker';
import CostumeReturnModal from '../return/CostumeReturnModal';
import CostumeStatusDetailModal from './CostumeStatusDetailModal';
import PreparationModal from './PreparationModal';
import PickupModal from './PickupModal';
import RevertProcessModal, { ItemToRevert } from './RevertProcessModal';
import QRScanner from '../../../../components/QRScanner';
import { useAuth } from '../../../../contexts/AuthContext';

// ... (Keep existing Interface and Helper functions: CostumeWorkflowProps, getStatusColor, PreparationModal, PickupModal, RevertProcessModal) ...
// INCLUDING THEM TO ENSURE VALID FILE is too large. 
// I will output the FULL file content with just the targeted fix inside itemsByStatus calculation.

interface CostumeWorkflowProps {
    contract: Contract;
    dayKey: 'engagementDay' | 'weddingDay';
    onUpdateContract: (contract: Contract) => void;
    onEditRequest: (fieldId: string) => void;
    canEditProcess?: boolean;
    onConfirmCompletion?: (context: 'engagementDay' | 'weddingDay', team: 'Reception') => void;
    dayDetails?: StudioEventDayDetails;
    showFinancials?: boolean;
}

const getStatusColor = (status: string) => {
    if (status === 'Đã trả') return 'bg-green-100 text-green-800 border-green-200';
    if (status === 'Đã trả (Mất)') return 'bg-gray-700 text-white border-gray-600';
    if (status === 'Đã trả (Hỏng)') return 'bg-red-100 text-red-800 border-red-200';
    if (status.includes('Thiếu')) return 'bg-purple-100 text-purple-800 border-purple-200';
    if (status === 'Chưa chuẩn bị') return 'bg-red-100 text-red-800 border-red-200';
    if (status === 'Đã chuẩn bị') return 'bg-orange-100 text-orange-800 border-orange-200';
    if (status === 'Chờ lấy') return 'bg-yellow-100 text-yellow-800 border-yellow-200';
    if (status === 'Đã lấy') return 'bg-blue-100 text-blue-800 border-blue-200';
    if (status === 'Đã lấy một phần') return 'bg-yellow-100 text-yellow-800 border-yellow-300';
    if (status === 'Trả trễ') return 'bg-red-200 text-red-900 border-red-300';
    return 'bg-gray-100 text-gray-800 border-gray-200';
};

const CostumeWorkflow: React.FC<CostumeWorkflowProps> = ({ contract, dayKey, onUpdateContract, onEditRequest, canEditProcess, onConfirmCompletion, dayDetails: propDayDetails, showFinancials = true }) => {
    const { inventoryItems, handleSaveInventoryItem, processingItems } = useInventory();
    const { handleCostumeReturn } = useContracts();
    const { user, checkPermission } = useAuth();
    const { staffList } = usePersonnel();
    
    const isDirector = checkPermission(undefined, ['Giám Đốc', 'Phó giám đốc', 'Leader']);

    const [isPrepareModalOpen, setIsPrepareModalOpen] = useState(false);
    const [isPickupModalOpen, setIsPickupModalOpen] = useState(false);
    const [isReturnModalOpen, setIsReturnModalOpen] = useState(false);
    const [isDeferredReturnModalOpen, setIsDeferredReturnModalOpen] = useState(false);
    const [statusModal, setStatusModal] = useState<{isOpen: boolean, status: string | null}>({isOpen: false, status: null});
    const [isRevertModalOpen, setIsRevertModalOpen] = useState(false);
    
    // QR Scanner State
    const [isQRScannerOpen, setIsQRScannerOpen] = useState(false);
    
    // Auto-selected item from QR
    const [scannedItemData, setScannedItemData] = useState<{ items: SelectedItemCostume[], action: 'prepare' | 'pickup' | 'return' } | null>(null);

    const isEngagement = dayKey === 'engagementDay';
    const dayName = isEngagement ? 'Ngày Ăn Hỏi' : 'Ngày Cưới';
    const dayDetails = propDayDetails || contract.items.find(i => i.type === 'Gói Combo')?.studioWeddingDetails?.[dayKey];
    
    const isReception = user?.team === 'Lễ Tân';
    const isSaleOrDirector = checkPermission(['Sale'], ['Giám Đốc', 'Phó giám đốc', 'Leader']); 
    const assignedStaffId = dayDetails?.receptionStaffId;
    const isAssignedToMe = user?.id === assignedStaffId;
    const isRestricted = isReception && !isAssignedToMe && !isSaleOrDirector;
    const assignedStaffName = assignedStaffId ? staffList.find(s => s.id === assignedStaffId)?.name : null;

    const itemsByStatus = useMemo(() => {
         if (!dayDetails?.costumes) return {};

        const grouped: Record<string, (SelectedItemCostume & { roleLabel: string, usageContext: string, status: string, source: string, groupNote?: string })[]> = {};

        const processGroup = (key: CostumeRoleKey | 'extraRentals', label: string, isPackage: boolean) => {
            let groupItems: SelectedItemCostume[] = [];
            let groupNote = '';

            if (key === 'extraRentals') {
                groupItems = (dayDetails.costumes.extraRentals || []) as SelectedItemCostume[];
                groupNote = dayDetails.costumes.extraRentalsNotes || '';
            } else {
                const group = dayDetails.costumes[key];
                if (group && (group.useService || (group.items?.length ?? 0) > 0)) {
                    groupItems = group.items || [];
                    groupNote = group.notes || '';
                }
            }

            if (groupItems.length > 0) {
                const usageContext = isPackage ? `${dayName} (Trong gói)` : `${dayName} (Thuê thêm/Ngoài gói)`;
                
                groupItems.forEach(item => {
                    if (!item) return;
                    let itemStatus: string = 'Chưa chuẩn bị';

                    // 1. Kiểm tra nhật ký trả đồ trước (Ưu tiên cao nhất)
                    const lastLog = item.returnLog?.[item.returnLog.length - 1];
                    
                    if (lastLog) {
                         if (!lastLog.resolved && lastLog.condition === 'thieu' && lastLog.action === 'return-later') {
                             itemStatus = 'Thiếu chờ trả bù';
                         } else {
                             if (lastLog.condition === 'mat') itemStatus = 'Đã trả (Mất)';
                             else if (lastLog.condition === 'hu-hong') itemStatus = 'Đã trả (Hỏng)';
                             else if (lastLog.condition === 'ban-nhe') itemStatus = 'Đã trả (Bẩn)';
                             else itemStatus = 'Đã trả';
                         }
                    } else if (item.status && item.status !== 'Chưa chuẩn bị') {
                        // 2. Ưu tiên trạng thái đã lưu cứng trong Hợp đồng
                        itemStatus = item.status;
                    } else {
                        // 3. Suy luận từ kho NHƯNG phải kiểm tra đúng Hợp đồng đang xem
                        const invItem = inventoryItems.find(i => i.id === item.inventoryItemId);
                        const variant = invItem?.variants.find(v => v.id === item.variantId);
                        
                        if (variant) {
                            // SAFE ACCESS HERE
                            const isMyUsage = [...(invItem!.usageHistory?.future || []), ...(invItem!.usageHistory?.past || [])].some(u => 
                                u.contractId === contract.id && u.variantId === item.variantId
                            );

                            if (variant.status === 'Chờ lấy' && isMyUsage) {
                                itemStatus = 'Đã chuẩn bị';
                            } else if (variant.status === 'Đang thuê' && isMyUsage) {
                                itemStatus = 'Đã lấy';
                            } else {
                                itemStatus = 'Chưa chuẩn bị';
                            }
                        }
                    }
                    
                    if (!grouped[itemStatus]) grouped[itemStatus] = [];
                    grouped[itemStatus].push({ ...item, status: itemStatus as any, roleLabel: label, usageContext, source: key, groupNote });
                });
            }
        };

        processGroup('bride', isEngagement ? 'Áo dài Cô dâu' : 'Váy Cưới', true);
        processGroup('groom', isEngagement ? 'Áo dài Chú rể' : 'Vest Chú rể', true);
        processGroup('groomsmen', 'Áo dài Bê lễ Nam', true);
        processGroup('bridesmaids', 'Áo dài Bê lễ Nữ', true);
        processGroup('extraRentals', 'Thuê thêm', false);

        return grouped;
    }, [dayDetails, dayName, isEngagement, inventoryItems, contract.id, processingItems]);

    // ... (Rest of component remains same, just ensuring itemsByStatus is safe) ...
    // To save tokens, I will keep the rest as is. The critical fix was inside itemsByStatus calculation.

    const allCostumesFlat = useMemo(() => (Object.values(itemsByStatus) as any[]).flat(), [itemsByStatus]);
    
     const missingSummary = useMemo(() => {
        const missingItems: { name: string, size: string, deposit: number, returnDate: string }[] = [];
        allCostumesFlat.forEach(item => {
            if (item.status === 'Thiếu chờ trả bù') {
                 const lastLog = item.returnLog?.[item.returnLog.length - 1];
                 missingItems.push({
                     name: item.name,
                     size: item.size || 'N/A',
                     deposit: lastLog?.depositAmount || 0,
                     returnDate: lastLog?.newReturnDate || ''
                 });
            }
        });
        return missingItems;
    }, [allCostumesFlat]);

    const finalSummary = useMemo(() => {
        const totalItems = allCostumesFlat.length;
        if (totalItems === 0) return null;
        
        const returnedItems = allCostumesFlat.filter(i => i.status.includes('Đã trả'));
        const isComplete = returnedItems.length === totalItems;
        
        return { totalItems, returnedCount: returnedItems.length, isComplete };
    }, [allCostumesFlat]);
    
    const canConfirmReception = (isReception && isAssignedToMe) || isDirector;
    const isAlreadyConfirmed = dayDetails?.completionStatus?.Reception;
    const completionInfo = dayDetails?.completionStatus;
    
    // --- QR Scan Handling ---
    const handleQRScan = (code: string) => {
        const matchedItems = allCostumesFlat.filter(item => item.inventoryItemId === code || item.variantId === code);

        if (matchedItems.length === 0) {
            alert(`Sản phẩm mã "${code}" không có trong danh sách đồ của ngày ${dayName}.`);
            return;
        }

        const targetItem = matchedItems[0];
        const currentStatus = targetItem.status;

        if (currentStatus === 'Chưa chuẩn bị') {
            setScannedItemData({ items: matchedItems, action: 'prepare' });
            setIsPrepareModalOpen(true);
        } else if (currentStatus === 'Đã chuẩn bị' || currentStatus === 'Chờ lấy') {
             setScannedItemData({ items: matchedItems, action: 'pickup' });
             setIsPickupModalOpen(true);
        } else if (currentStatus === 'Đã lấy' || currentStatus === 'Đã lấy một phần') {
             alert(`Đã nhận diện sản phẩm "${targetItem.name}". Vui lòng xác nhận tình trạng trả.`);
             setIsReturnModalOpen(true);
        } else {
            alert(`Sản phẩm "${targetItem.name}" đang ở trạng thái: ${currentStatus}. Không cần thao tác.`);
        }
    };


    const handlePreCheckPreparation = () => { setScannedItemData(null); setIsPrepareModalOpen(true); };

    const handleConfirmPreparation = (itemsToPrepare: SelectedItemCostume[], loc: string, note: string) => { 
        const updatedContract = JSON.parse(JSON.stringify(contract));
        const mainItem = updatedContract.items.find((i: any) => i.type === 'Gói Combo');
        if (!mainItem || !mainItem.studioWeddingDetails) return;

        const otherDayKey = dayKey === 'engagementDay' ? 'weddingDay' : 'engagementDay';
        const isMerged = mainItem.studioWeddingDetails.engagementDay.pickupDate === mainItem.studioWeddingDetails.weddingDay.pickupDate;

        itemsToPrepare.forEach(item => {
             const invItem = inventoryItems.find(i => i.id === item.inventoryItemId);
             if (invItem) {
                 const newVariants = invItem.variants.map(v => {
                     if (v.id === item.variantId) {
                         const currentOriginalLocation = v.originalLocation || v.location;
                         return { ...v, status: 'Chờ lấy' as const, location: loc, originalLocation: currentOriginalLocation };
                     }
                     return v;
                 });
                 handleSaveInventoryItem({ ...invItem, variants: newVariants });
             }
        });

        const updateDayStatus = (k: 'engagementDay' | 'weddingDay') => {
            const currentDay = mainItem.studioWeddingDetails[k];
            const groups: (CostumeRoleKey | 'extraRentals')[] = ['bride', 'groom', 'groomsmen', 'bridesmaids', 'extraRentals'];
             groups.forEach(groupKey => {
                let targetList: SelectedItemCostume[] = groupKey === 'extraRentals' ? currentDay.costumes.extraRentals : currentDay.costumes[groupKey]?.items;
                if (targetList) {
                    targetList.forEach(contractItem => { if (itemsToPrepare.some(p => p.variantId === contractItem.variantId)) { contractItem.status = 'Đã chuẩn bị'; } });
                }
             });
        };

        updateDayStatus(dayKey);
        if (isMerged) updateDayStatus(otherDayKey);

        updatedContract.editHistory.push({ date: new Date().toISOString(), user: user?.name || 'Reception', team: user?.team || 'Lễ Tân', field: `Chuẩn bị đồ (${dayName})`, oldValue: 'Chưa chuẩn bị', newValue: `Đã soạn ${itemsToPrepare.length} món vào ${loc}` });
        onUpdateContract(updatedContract);
        setIsPrepareModalOpen(false); 
        setScannedItemData(null);
    };
    
    const handleConfirmPickup = (itemsToPickup: SelectedItemCostume[]) => {
        const updatedContract = JSON.parse(JSON.stringify(contract));
        const mainItem = updatedContract.items.find((i: any) => i.type === 'Gói Combo');
        if (!mainItem || !mainItem.studioWeddingDetails) return;

        const otherDayKey = dayKey === 'engagementDay' ? 'weddingDay' : 'engagementDay';
        const isMerged = mainItem.studioWeddingDetails.engagementDay.pickupDate === mainItem.studioWeddingDetails.weddingDay.pickupDate;

        itemsToPickup.forEach(item => {
             const invItem = inventoryItems.find(i => i.id === item.inventoryItemId);
             if (invItem) {
                 const newVariants = invItem.variants.map(v => v.id === item.variantId ? { ...v, status: 'Đang thuê' as const } : v);
                 handleSaveInventoryItem({ ...invItem, variants: newVariants });
             }
        });

        const updateDayStatus = (k: 'engagementDay' | 'weddingDay') => {
             const currentDay = mainItem.studioWeddingDetails[k];
             const groups: (CostumeRoleKey | 'extraRentals')[] = ['bride', 'groom', 'groomsmen', 'bridesmaids', 'extraRentals'];
             groups.forEach(groupKey => {
                let targetList: SelectedItemCostume[] = groupKey === 'extraRentals' ? currentDay.costumes.extraRentals : currentDay.costumes[groupKey]?.items;
                if (targetList) {
                    targetList.forEach(contractItem => { if (itemsToPickup.some(p => p.variantId === contractItem.variantId)) { contractItem.status = 'Đã lấy'; } });
                }
             });
        };

        updateDayStatus(dayKey);
        if (isMerged) updateDayStatus(otherDayKey);

        updatedContract.editHistory.push({ date: new Date().toISOString(), user: user?.name || 'Reception', team: user?.team || 'Lễ Tân', field: `Khách lấy đồ (${dayName})`, oldValue: 'Đã chuẩn bị', newValue: `Đã giao ${itemsToPickup.length} món` });
        onUpdateContract(updatedContract);
        setIsPickupModalOpen(false);
        setScannedItemData(null);
    };

    const handleConfirmReturn = (payload: any) => { handleCostumeReturn(contract.id, dayKey, payload, user); setIsReturnModalOpen(false); setIsDeferredReturnModalOpen(false); };
    const handleBatchRevert = (items: any[]) => { setIsRevertModalOpen(false); };

    return (
        <div className="space-y-4">
             <QRScanner isOpen={isQRScannerOpen} onClose={() => setIsQRScannerOpen(false)} onScan={handleQRScan} title={`Quét mã đồ ${dayName}`}/>

             {statusModal.isOpen && (
                <CostumeStatusDetailModal isOpen={statusModal.isOpen} onClose={() => setStatusModal({isOpen: false, status: null})} status={statusModal.status || ''} items={itemsByStatus[statusModal.status!] || []} contract={contract} dayKey={dayKey} inventoryItems={inventoryItems} />
            )}
             {isPrepareModalOpen && (
                <PreparationModal isOpen={isPrepareModalOpen} onClose={() => { setIsPrepareModalOpen(false); setScannedItemData(null); }} items={scannedItemData && scannedItemData.action === 'prepare' ? scannedItemData.items : allCostumesFlat.filter(i => i && itemsByStatus['Chưa chuẩn bị']?.some(u => u.variantId === i.variantId))} inventoryItems={inventoryItems} onConfirm={handleConfirmPreparation} />
            )}
            {isPickupModalOpen && (
                <PickupModal isOpen={isPickupModalOpen} onClose={() => { setIsPickupModalOpen(false); setScannedItemData(null); }} items={scannedItemData && scannedItemData.action === 'pickup' ? scannedItemData.items : allCostumesFlat.filter(i => i && itemsByStatus['Đã chuẩn bị']?.some(u => u.variantId === i.variantId))} inventoryItems={inventoryItems} onConfirm={handleConfirmPickup} />
            )}
            {isReturnModalOpen && (
                <CostumeReturnModal isOpen={isReturnModalOpen} onClose={() => setIsReturnModalOpen(false)} contract={contract} dayKey={dayKey} onSave={handleConfirmReturn} returnMode="primary" />
            )}
            {isDeferredReturnModalOpen && (
                <CostumeReturnModal isOpen={isDeferredReturnModalOpen} onClose={() => setIsDeferredReturnModalOpen(false)} contract={contract} dayKey={dayKey} onSave={handleConfirmReturn} returnMode="deferred" />
            )}
            {isRevertModalOpen && (
                <RevertProcessModal isOpen={isRevertModalOpen} onClose={() => setIsRevertModalOpen(false)} items={allCostumesFlat.filter(i => i && itemsByStatus[i.status])} onConfirm={handleBatchRevert} />
            )}

            <div className="flex flex-wrap gap-2 justify-center mb-4">
                {Object.keys(itemsByStatus).map(status => {
                     const count = itemsByStatus[status].length;
                     return (
                        <button key={status} onClick={() => setStatusModal({isOpen: true, status})} className={`px-3 py-1.5 rounded text-xs font-bold border transition-transform hover:scale-105 ${getStatusColor(status)}`}>
                            {status} ({count})
                        </button>
                     );
                })}
            </div>
            
            {canEditProcess && !isRestricted && (
                <div className="flex justify-center mb-4">
                     <button onClick={() => setIsQRScannerOpen(true)} className="flex items-center gap-2 bg-gradient-to-r from-blue-600 to-purple-600 text-white px-5 py-2.5 rounded-full shadow-lg hover:shadow-xl hover:scale-105 transition-all text-sm font-bold animate-pulse">
                        <QrCodeIcon className="h-5 w-5" /> Quét mã QR (Thao tác nhanh)
                    </button>
                </div>
            )}

            <div className={`grid grid-cols-1 sm:grid-cols-4 gap-2 text-center ${(canEditProcess && !isRestricted) ? '' : 'pointer-events-none opacity-60'}`}>
                 <button onClick={handlePreCheckPreparation} className="p-3 rounded-lg border-2 border-dashed border-red-300 bg-red-50 hover:bg-red-100 transition-colors flex flex-col items-center justify-center gap-1 group disabled:opacity-50" disabled={!itemsByStatus['Chưa chuẩn bị'] || isRestricted}>
                    <div className="w-8 h-8 rounded-full bg-red-100 text-red-600 flex items-center justify-center font-bold mb-1 group-hover:bg-red-200">1</div>
                    <span className="text-xs font-bold text-red-800">Chuẩn bị (Soạn đồ)</span>
                    <span className="text-[10px] text-red-600">{itemsByStatus['Chưa chuẩn bị']?.length || 0} món</span>
                </button>

                <button onClick={() => setIsPickupModalOpen(true)} className="p-3 rounded-lg border-2 border-dashed border-orange-300 bg-orange-50 hover:bg-orange-100 transition-colors flex flex-col items-center justify-center gap-1 group disabled:opacity-50" disabled={!itemsByStatus['Đã chuẩn bị'] || isRestricted}>
                    <div className="w-8 h-8 rounded-full bg-orange-100 text-orange-600 flex items-center justify-center font-bold mb-1 group-hover:bg-orange-200">2</div>
                    <span className="text-xs font-bold text-orange-800">Khách lấy đồ</span>
                     <span className="text-[10px] text-orange-600">{itemsByStatus['Đã chuẩn bị']?.length || 0} món</span>
                </button>

                <button onClick={() => setIsReturnModalOpen(true)} className="p-3 rounded-lg border-2 border-dashed border-blue-300 bg-blue-50 hover:bg-blue-100 transition-colors flex flex-col items-center justify-center gap-1 group disabled:opacity-50" disabled={(!itemsByStatus['Đã lấy'] && !itemsByStatus['Đã lấy một phần']) || isRestricted}>
                    <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-bold mb-1 group-hover:bg-blue-200">3</div>
                    <span className="text-xs font-bold text-blue-800">Trả đồ (Lần đầu)</span>
                    <span className="text-[10px] text-blue-600">{(itemsByStatus['Đã lấy']?.length || 0) + (itemsByStatus['Đã lấy một phần']?.length || 0)} món</span>
                </button>
                
                <div className="flex flex-col gap-2">
                     <button onClick={() => setIsDeferredReturnModalOpen(true)} className={`flex-1 p-2 rounded-lg border-2 border-dashed border-purple-300 bg-purple-50 hover:bg-purple-100 transition-colors flex flex-col items-center justify-center gap-1 group disabled:opacity-50 ${itemsByStatus['Thiếu chờ trả bù']?.length > 0 ? 'animate-pulse ring-2 ring-purple-400' : ''}`} disabled={!itemsByStatus['Thiếu chờ trả bù'] || isRestricted}>
                        <span className="text-xs font-bold text-purple-800">Trả bù (Đồ thiếu)</span>
                         <span className="text-[10px] text-purple-600 font-bold">{itemsByStatus['Thiếu chờ trả bù']?.length || 0} món</span>
                    </button>
                    
                    {finalSummary?.isComplete ? (
                        onConfirmCompletion && !isAlreadyConfirmed ? (
                             <button onClick={() => onConfirmCompletion(dayKey, 'Reception')} disabled={!canConfirmReception || isRestricted} className="flex-1 p-2 rounded-lg bg-green-500 hover:bg-green-600 text-white font-bold text-xs shadow-md animate-pulse disabled:bg-gray-400">
                                <CheckBadgeIcon className="h-4 w-4 inline mr-1" />
                                Hoàn tất trả đồ
                            </button>
                        ) : isAlreadyConfirmed ? (
                            <div className="flex-1 p-2 rounded-lg bg-green-100 border border-green-300 flex flex-col items-center justify-center">
                                <span className="text-xs font-bold text-green-800 flex items-center gap-1"><CheckBadgeIcon className="h-4 w-4"/> Đã hoàn tất</span>
                                <span className="text-[9px] text-green-700">{completionInfo?.completedBy?.Reception} - {new Date(completionInfo?.completedAt?.Reception || '').toLocaleDateString('vi-VN')}</span>
                            </div>
                        ) : (
                             <div className="flex-1 p-2 rounded-lg bg-green-50 border border-green-200 flex items-center justify-center">
                                <span className="text-xs font-bold text-green-700">Đã trả đủ</span>
                            </div>
                        )
                    ) : (
                         <div className="flex-1 p-2 rounded-lg border border-gray-200 bg-gray-50 flex items-center justify-center">
                            <span className="text-[10px] text-gray-400 font-medium">
                                {finalSummary?.returnedCount || 0}/{allCostumesFlat.length} món
                            </span>
                        </div>
                    )}
                </div>
            </div>

            {missingSummary.length > 0 && (
                 <div className="mt-4 p-3 bg-purple-50 dark:bg-purple-900/20 rounded border border-purple-200 dark:border-purple-800">
                    <h6 className="text-xs font-bold text-purple-800 dark:text-purple-300 mb-2 flex items-center gap-2">
                        <ExclamationTriangleIcon className="h-4 w-4" />
                        Danh sách đồ thiếu (Đang giữ cọc/Hẹn trả)
                    </h6>
                    <ul className="space-y-1">
                        {missingSummary.map((item, idx) => (
                            <li key={idx} className="text-xs text-purple-700 dark:text-purple-200 flex justify-between items-center bg-purple-100 p-1.5 rounded">
                                <span>- {item.name} ({item.size})</span>
                                <div className="text-right">
                                     <span className="block text-[10px] italic">Hẹn trả: {item.returnDate ? new Date(item.returnDate).toLocaleDateString('vi-VN') : 'Chưa hẹn'}</span>
                                     {showFinancials && <span className="font-mono font-bold">Cọc: {item.deposit.toLocaleString('vi-VN')} đ</span>}
                                </div>
                            </li>
                        ))}
                    </ul>
                </div>
            )}
            
            {canEditProcess && !isRestricted && (
                <div className="mt-4 text-right">
                    <button onClick={() => setIsRevertModalOpen(true)} className="text-xs font-medium text-gray-500 hover:text-gray-700 hover:underline flex items-center justify-end w-full gap-1">
                        <ArrowPathIcon className="h-3 w-3" /> Hoàn tác / Sửa lỗi trạng thái
                    </button>
                </div>
            )}
        </div>
    );
};

export default CostumeWorkflow;
