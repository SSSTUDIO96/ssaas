import React, { useMemo, useState, useEffect } from 'react';
import { getVietnamTimeLogString } from '../../../utils/dateUtils';
import { useInventory, useContracts, useSettings } from '../../../contexts/AppContext';
import { useAuth } from '../../../contexts/AuthContext';
import { Contract, InventoryItem, InventoryItemStatus, InventoryItemVariant, SelectedItemCostume, CostumeReturnPayload } from '../../../types';
import StaffActionPanel from './public/StaffActionPanel';
import UsageStatsSection from './public/UsageStatsSection';
import DiscardItemModal from './public/DiscardItemModal';
import PreparationModal from '../../contracts/components/display/PreparationModal';
import PickupModal from '../../contracts/components/display/PickupModal';
import CostumeReturnModal from '../../contracts/components/return/CostumeReturnModal';
import { XMarkIcon } from '../../contracts/components/shared/Icons';

interface VariantOperationsModalProps {
    isOpen: boolean;
    onClose: () => void;
    item: InventoryItem;
    variant: InventoryItemVariant;
    onNavigateToQR?: () => void;
}

const VariantOperationsModal: React.FC<VariantOperationsModalProps> = ({ isOpen, onClose, item, variant, onNavigateToQR }) => {
    const { inventoryItems, handleSaveInventoryItem } = useInventory();
    const { contracts, updateContract, handleCostumeReturn } = useContracts();
    const { user, checkPermission } = useAuth();

    // Local State
    const [isDiscardModalOpen, setIsDiscardModalOpen] = useState(false);
    const [isEditing, setIsEditing] = useState(false);
    const [editLocation, setEditLocation] = useState(variant.location);
    const [editStatus, setEditStatus] = useState(variant.status);
    const [editPrice, setEditPrice] = useState(String(item.rentalPrice));

    // Workflow States
    const [activeAction, setActiveAction] = useState<{
        type: 'prepare' | 'pickup' | 'return';
        contract: Contract;
        dayKey: 'engagementDay' | 'weddingDay' | 'shootDay';
        targetVariantId?: string;
    } | null>(null);

    const isDirector = checkPermission(undefined, ['Giám Đốc', 'Phó giám đốc', 'Leader']);

    // Reset edit state when variant changes
    useEffect(() => {
        setEditLocation(variant.location);
        setEditStatus(variant.status);
        setEditPrice(String(item.rentalPrice));
        setIsEditing(false);
    }, [variant, item]);

    // --- LOGIC: RELATED CONTRACTS (Copied from InventoryItemPublicView) ---
    const activeContractUsages = useMemo(() => {
        const allUsages: { contract: Contract, dayKey: 'engagementDay' | 'weddingDay' | 'shootDay', dayLabel: string, date: Date }[] = [];
        const checkActiveList = (list: any[]) => list?.some(i => i.inventoryItemId === item.id && i.variantId === variant.id && i.status !== 'Đã trả');

        contracts.forEach(c => {
            if (c.status === 'Đã hủy' || c.status === 'Hoàn thành') return;
            const mainItem = c.items.find(i => i.type === 'Gói Combo');
            if (!mainItem) return;

            // 1. Shoot Day
            if (mainItem.shootDayInfo?.concepts) {
                let hasInShoot = false;
                mainItem.shootDayInfo.concepts.forEach((concept: any) => {
                    if (concept.costumes) {
                        Object.values(concept.costumes).forEach((roleCostumes: any) => {
                            if (roleCostumes.items && checkActiveList(roleCostumes.items)) hasInShoot = true;
                        });
                    }
                });
                if (hasInShoot && mainItem.shootDayInfo.date) {
                    allUsages.push({ contract: c, dayKey: 'shootDay', dayLabel: 'Chụp Studio', date: new Date(mainItem.shootDayInfo.date) });
                }
            }

            // 2. Event Days
            if (mainItem.studioWeddingDetails) {
                const { engagementDay, weddingDay } = mainItem.studioWeddingDetails;
                if (engagementDay.date && (checkActiveList(engagementDay.costumes.bride?.items) || checkActiveList(engagementDay.costumes.groom?.items) || checkActiveList(engagementDay.costumes.bridesmaids?.items) || checkActiveList(engagementDay.costumes.groomsmen?.items) || checkActiveList(engagementDay.costumes.extraRentals))) {
                    allUsages.push({ contract: c, dayKey: 'engagementDay', dayLabel: 'Ngày Ăn Hỏi', date: new Date(engagementDay.date) });
                }
                if (weddingDay.date && (checkActiveList(weddingDay.costumes.bride?.items) || checkActiveList(weddingDay.costumes.groom?.items) || checkActiveList(weddingDay.costumes.bridesmaids?.items) || checkActiveList(weddingDay.costumes.groomsmen?.items) || checkActiveList(weddingDay.costumes.extraRentals))) {
                    allUsages.push({ contract: c, dayKey: 'weddingDay', dayLabel: 'Ngày Cưới', date: new Date(weddingDay.date) });
                }
            }
        });

        const now = new Date(); now.setHours(0, 0, 0, 0);
        allUsages.sort((a, b) => {
            const diffA = Math.abs(a.date.getTime() - now.getTime());
            const diffB = Math.abs(b.date.getTime() - now.getTime());
            return diffA - diffB;
        });
        return allUsages;
    }, [item, variant, contracts]);


    // --- HANDLERS ---
    const handleContractAction = (contract: Contract, dayKey: 'engagementDay' | 'weddingDay' | 'shootDay', action: 'prepare' | 'pickup' | 'return') => {
        setActiveAction({ type: action, contract, dayKey, targetVariantId: variant.id });
    };

    const handleConfirmPreparation = (itemsToPrepare: SelectedItemCostume[], loc: string, note: string) => {
        if (!activeAction) return;
        const { contract, dayKey } = activeAction;
        const updatedContract = JSON.parse(JSON.stringify(contract));
        const mainItem = updatedContract.items.find((i: any) => i.type === 'Gói Combo');

        itemsToPrepare.forEach(pItem => {
            const invItem = inventoryItems.find(i => i.id === pItem.inventoryItemId);
            if (invItem) {
                const newVariants = invItem.variants.map(v => v.id === pItem.variantId ? { ...v, status: 'Chờ lấy' as const, location: loc } : v);
                handleSaveInventoryItem({ ...invItem, variants: newVariants });
            }
        });

        const updateStatus = (list: any[]) => list?.forEach((ci: any) => { if (itemsToPrepare.some(p => p.variantId === ci.variantId)) ci.status = 'Đã chuẩn bị'; });

        if (dayKey === 'shootDay') {
            mainItem.shootDayInfo?.concepts.forEach((c: any) => Object.values(c.costumes || {}).forEach((g: any) => updateStatus(g.items)));
        } else {
            const d = mainItem.studioWeddingDetails[dayKey];
            ['bride', 'groom', 'bridesmaids', 'groomsmen'].forEach(k => updateStatus((d.costumes as any)[k]?.items));
            updateStatus(d.costumes.extraRentals);
        }

        updatedContract.editHistory.push({ date: getVietnamTimeLogString(), user: user?.name, team: user?.team, field: `Chuẩn bị đồ (Mgmt - ${dayKey})`, oldValue: '...', newValue: `Đã soạn ${itemsToPrepare.length} món vào ${loc}` });
        updateContract(updatedContract);
        setActiveAction(null);
        alert('Đã cập nhật trạng thái "Đã chuẩn bị"!');
    };

    const handleConfirmPickup = (itemsToPickup: SelectedItemCostume[]) => {
        if (!activeAction) return;
        const { contract, dayKey } = activeAction;
        const updatedContract = JSON.parse(JSON.stringify(contract));
        const mainItem = updatedContract.items.find((i: any) => i.type === 'Gói Combo');

        itemsToPickup.forEach(item => {
            const invItem = inventoryItems.find(i => i.id === item.inventoryItemId);
            if (invItem) {
                const newVariants = invItem.variants.map(v => v.id === item.variantId ? { ...v, status: 'Đang thuê' as const } : v);
                handleSaveInventoryItem({ ...invItem, variants: newVariants });
            }
        });

        const updateStatus = (list: any[]) => list?.forEach((ci: any) => { if (itemsToPickup.some(p => p.variantId === ci.variantId)) ci.status = 'Đã lấy'; });
        if (dayKey === 'shootDay') mainItem.shootDayInfo?.concepts.forEach((c: any) => Object.values(c.costumes || {}).forEach((g: any) => updateStatus(g.items)));
        else { const d = mainItem.studioWeddingDetails[dayKey];['bride', 'groom', 'bridesmaids', 'groomsmen'].forEach(k => updateStatus((d.costumes as any)[k]?.items)); updateStatus(d.costumes.extraRentals); }

        updatedContract.editHistory.push({ date: getVietnamTimeLogString(), user: user?.name, team: user?.team, field: `Khách lấy đồ (Mgmt - ${dayKey})`, oldValue: '...', newValue: `Đã giao ${itemsToPickup.length} món` });
        updateContract(updatedContract);
        setActiveAction(null);
        alert('Đã cập nhật trạng thái "Khách đã lấy"!');
    };

    const handleConfirmReturn = (payload: CostumeReturnPayload) => {
        if (!activeAction) return;
        if (activeAction.dayKey === 'shootDay') {
            const updatedContract = JSON.parse(JSON.stringify(activeAction.contract));
            const mainItem = updatedContract.items.find((i: any) => i.type === 'Gói Combo');
            payload.decisions.forEach(d => {
                mainItem.shootDayInfo?.concepts.forEach((c: any) => Object.values(c.costumes || {}).forEach((g: any) => g.items?.forEach((i: any) => {
                    if (i.variantId === d.variantId) {
                        i.status = 'Đã trả';
                        const invItem = inventoryItems.find(inv => inv.id === i.inventoryItemId);
                        if (invItem) {
                            const newLoc = d.decisionData.newLocation || invItem.variants.find(v => v.id === i.variantId)?.originalLocation || 'Kho Lễ Tân';
                            const newVars = invItem.variants.map(v => v.id === i.variantId ? { ...v, status: 'Sẵn sàng' as const, location: newLoc } : v);
                            handleSaveInventoryItem({ ...invItem, variants: newVars });
                        }
                    }
                })));
            });
            updatedContract.editHistory.push({ date: getVietnamTimeLogString(), user: user?.name, field: 'Thu đồ (Mgmt Shoot)', oldValue: '...', newValue: 'Đã thu đồ' });
            updateContract(updatedContract);
        } else {
            handleCostumeReturn(activeAction.contract.id, activeAction.dayKey as any, payload, user);
        }
        setActiveAction(null);
        alert('Đã xử lý trả đồ!');
    };

    const handleSaveInventoryChanges = () => {
        const newStatus = editStatus as InventoryItemStatus;
        const logEntry = { date: getVietnamTimeLogString(), user: user?.name, field: 'Cập nhật kho (Mgmt)', oldValue: `${variant.status} at ${variant.location}`, newValue: `${newStatus} at ${editLocation}` };
        const updatedVariants = item.variants.map(v => v.id === variant.id ? { ...v, location: editLocation, status: newStatus } : v);
        const updatedItem = { ...item, variants: updatedVariants, rentalPrice: isDirector ? Number(editPrice) : item.rentalPrice, editHistory: [...(item.editHistory || []), logEntry] };
        handleSaveInventoryItem(updatedItem);
        setIsEditing(false);
        alert('Cập nhật thành công!');
    };

    const handleReportIssue = (type: 'broken' | 'lost') => {
        const note = prompt(`Nhập ghi chú (${type === 'broken' ? 'Hỏng' : 'Mất'}):`);
        if (!note) return;
        const newStatus = type === 'broken' ? 'Bảo trì' : 'Loại bỏ';
        const updatedVariants = item.variants.map(v => v.id === variant.id ? { ...v, status: newStatus } : v);
        handleSaveInventoryItem({ ...item, variants: updatedVariants });
        alert(`Đã báo ${type === 'broken' ? 'Hỏng' : 'Mất'}!`);
    };

    const handleDiscardItem = () => setIsDiscardModalOpen(true);
    const handleConfirmDiscard = (reason: string) => {
        const updatedVariants = item.variants.map(v => v.id === variant.id ? { ...v, status: 'Loại bỏ' as const } : v);
        handleSaveInventoryItem({ ...item, variants: updatedVariants });
        setIsDiscardModalOpen(false);
        alert('Đã loại bỏ sản phẩm!');
        onClose();
    };

    // ITEM EXTRACTOR for Workflow Modals
    const getFilteredItems = (contract: Contract, dayKey: any) => {
        const mainItem = contract.items.find(i => i.type === 'Gói Combo');
        let allItems: any[] = [];
        if (dayKey === 'shootDay') {
            mainItem?.shootDayInfo?.concepts.forEach((c: any) => Object.values(c.costumes || {}).forEach((g: any) => { if (g.items) allItems.push(...g.items); }));
        } else {
            const d = mainItem?.studioWeddingDetails?.[dayKey];
            if (d) allItems = [...(d.costumes.bride?.items || []), ...(d.costumes.groom?.items || []), ...(d.costumes.bridesmaids?.items || []), ...(d.costumes.groomsmen?.items || []), ...(d.costumes.extraRentals || [])];
        }
        // Filter ONLY this variant to ensure modal focuses on what we clicked, OR allow all? 
        // "Identity with QR Scan" -> QR Scan usually shows ALL items for that contract to allow bulk action.
        // BUT we entered via ONE item.
        // If we filter only ONE, it's safer.
        return allItems.filter(i => i.variantId === variant.id);
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-70 z-[100] flex justify-center items-center p-4" onClick={onClose}>
            <div className="bg-app-card w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-xl shadow-2xl relative border border-app" onClick={e => e.stopPropagation()}>
                <div className="p-4 border-b border-app flex justify-between items-center sticky top-0 bg-app-card z-10">
                    <h3 className="text-xl font-bold flex items-center gap-2 text-app-primary">
                        <span>Thao tác sản phẩm:</span>
                        <span className="text-[var(--color-accent-600)] font-mono px-2 py-0.5 bg-blue-50 rounded border border-blue-200">{variant.id}</span>
                        {onNavigateToQR && (
                            <button
                                onClick={onNavigateToQR}
                                className="ml-4 text-xs bg-purple-600 text-white px-3 py-1 rounded hover:bg-purple-700 font-bold flex items-center gap-1 shadow-sm"
                            >
                                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 6H5.25A2.25 2.25 0 003 8.25v10.5A2.25 2.25 0 005.25 21h10.5A2.25 2.25 0 0018 18.75V10.5m-10.5 6L21 3m0 0h-5.25M21 3v5.25" />
                                </svg>
                                Mở giao diện QR
                            </button>
                        )}
                    </h3>
                    <button onClick={onClose}><XMarkIcon className="h-6 w-6 hover:text-red-500 transition-colors" /></button>
                </div>

                <div className="p-6 space-y-8">
                    <StaffActionPanel
                        isAuthenticated={true}
                        canManageInventory={true}
                        isDirector={isDirector}
                        activeContractUsages={activeContractUsages}
                        onAction={handleContractAction}
                        isEditing={isEditing}
                        onToggleEdit={() => setIsEditing(!isEditing)}
                        editData={{ location: editLocation, status: editStatus, price: editPrice }}
                        onEditDataChange={(f, v) => f === 'location' ? setEditLocation(v) : f === 'status' ? setEditStatus(v) : setEditPrice(v)}
                        onSaveEdit={handleSaveInventoryChanges}
                        onReportIssue={handleReportIssue}
                        onDiscard={handleDiscardItem}
                    />
                    <UsageStatsSection item={item} variantId={variant.id} />
                </div>

                {activeAction?.type === 'prepare' && (
                    <PreparationModal
                        isOpen={true}
                        onClose={() => setActiveAction(null)}
                        contract={activeAction.contract}
                        dayKey={activeAction.dayKey}
                        items={getFilteredItems(activeAction.contract, activeAction.dayKey)}
                        onConfirm={handleConfirmPreparation}
                    />
                )}
                {activeAction?.type === 'pickup' && (
                    <PickupModal
                        isOpen={true}
                        onClose={() => setActiveAction(null)}
                        contract={activeAction.contract}
                        dayKey={activeAction.dayKey}
                        items={getFilteredItems(activeAction.contract, activeAction.dayKey)}
                        onConfirm={handleConfirmPickup}
                    />
                )}
                {activeAction?.type === 'return' && activeAction.dayKey !== 'shootDay' && (
                    <CostumeReturnModal
                        isOpen={true}
                        onClose={() => setActiveAction(null)}
                        contract={activeAction.contract}
                        dayKey={activeAction.dayKey}
                        onConfirm={handleConfirmReturn}
                    />
                )}
                {isDiscardModalOpen && (
                    <DiscardItemModal
                        isOpen={isDiscardModalOpen}
                        onClose={() => setIsDiscardModalOpen(false)}
                        item={item}
                        variant={variant}
                        onConfirm={handleConfirmDiscard}
                    />
                )}
            </div>
        </div>
    );
};
export default VariantOperationsModal;
