
import React, { useRef, useEffect, useState, useMemo } from 'react';
import { StudioEventDayDetails, SelectedItemCostume, CostumeGroupStatus, CostumeRoleKey, SelectedItemWithDates } from '../../../../../types';
import { NoteEditor, GroupedCostumeDisplay } from './shared/EventDayDisplayComponents';
import CostumeWorkflow from '../../display/CostumeWorkflow';
import { TshirtIcon, PlusIcon, ExclamationTriangleIcon, SparklesIcon } from '../../shared/Icons';
import { useAuth } from '../../../../../contexts/AuthContext';
import { usePersonnel, useContracts } from '../../../../../contexts/AppContext';
import SmartSearchSelect from '../../../../../components/SmartSearchSelect';
import CostumeSelectionModal from '../../selectedItems/CostumeSelectionModal';

// --- Helper Functions ---
const ensureCostumes = (costumes: any) => {
    const newCostumes = JSON.parse(JSON.stringify(costumes || { extraRentals: [] }));
    if (!newCostumes.extraRentals) {
        newCostumes.extraRentals = [];
    }
    return newCostumes;
};

const ensureCostumeCategory = (costumes: any, key: string) => {
    if (key !== 'extraRentals' && !costumes[key]) {
        costumes[key] = { useService: false, items: [], notes: '', status: 'Chưa chuẩn bị' };
    }
    return costumes;
};

// --- NEW MODAL: Quick Pick From Shoot Day ---
const QuickPickFromShootModal: React.FC<{
    isOpen: boolean;
    onClose: () => void;
    onConfirm: (items: SelectedItemCostume[]) => void;
    shootItems: SelectedItemCostume[];
    roleLabel: string;
}> = ({ isOpen, onClose, onConfirm, shootItems, roleLabel }) => {
    const [selectedIndices, setSelectedIndices] = useState<number[]>([]);

    useEffect(() => {
        if (isOpen) setSelectedIndices([]);
    }, [isOpen]);

    if (!isOpen) return null;

    const toggleItem = (index: number) => {
        if (selectedIndices.includes(index)) {
            setSelectedIndices(prev => prev.filter(i => i !== index));
        } else {
            setSelectedIndices(prev => [...prev, index]);
        }
    };

    const handleConfirm = () => {
        const itemsToAdd = selectedIndices.map(i => shootItems[i]);
        onConfirm(itemsToAdd);
        onClose();
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 z-[90] flex justify-center items-center p-4" onClick={onClose}>
            <div className="bg-app-card rounded-lg shadow-xl w-full max-w-md flex flex-col max-h-[80vh]" onClick={e => e.stopPropagation()}>
                <div className="p-4 border-b border-app bg-purple-50 dark:bg-purple-900/20 rounded-t-lg">
                    <h3 className="text-lg font-bold text-purple-800 dark:text-purple-200 flex items-center gap-2">
                        <SparklesIcon className="h-5 w-5" />
                        Chọn nhanh từ Hôm chụp
                    </h3>
                    <p className="text-xs text-app-secondary mt-1">
                        Danh sách trang phục {roleLabel} đã mặc hôm Pre-wedding
                    </p>
                </div>

                <div className="p-4 overflow-y-auto flex-grow space-y-2">
                    {shootItems.length === 0 ? (
                        <p className="text-center text-sm text-gray-500 italic">Không tìm thấy trang phục nào.</p>
                    ) : (
                        shootItems.map((item, idx) => (
                            <div
                                key={idx}
                                onClick={() => toggleItem(idx)}
                                className={`p-3 rounded border cursor-pointer flex items-center gap-3 transition-colors ${selectedIndices.includes(idx)
                                        ? 'bg-purple-100 border-purple-300 dark:bg-purple-900/40 dark:border-purple-600'
                                        : 'bg-app-bg border-app hover:bg-gray-100 dark:hover:bg-gray-700'
                                    }`}
                            >
                                <div className={`w-5 h-5 rounded border flex items-center justify-center ${selectedIndices.includes(idx) ? 'bg-purple-600 border-purple-600 text-white' : 'bg-white border-gray-400'}`}>
                                    {selectedIndices.includes(idx) && <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>}
                                </div>
                                <div>
                                    <p className="text-sm font-bold text-app-primary">{item.name}</p>
                                    <p className="text-xs text-app-secondary">Size: {item.size || 'FS'}</p>
                                </div>
                            </div>
                        ))
                    )}
                </div>

                <div className="p-4 border-t border-app flex justify-end gap-3 bg-app-bg/50 rounded-b-lg">
                    <button onClick={onClose} className="px-4 py-2 rounded-md bg-gray-200 text-gray-700 text-sm font-medium hover:bg-gray-300">Hủy</button>
                    <button
                        onClick={handleConfirm}
                        disabled={selectedIndices.length === 0}
                        className="px-4 py-2 rounded-md bg-purple-600 text-white text-sm font-medium hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        Chọn ({selectedIndices.length})
                    </button>
                </div>
            </div>
        </div>
    );
};

interface CostumeFormSectionProps {
    dayKey: 'engagementDay' | 'weddingDay';
    dayDetails: StudioEventDayDetails;
    pkgEventDetails: any;
    onChange: (field: keyof StudioEventDayDetails, value: any) => void;
    onSelectCostume: (dayKey: 'engagementDay' | 'weddingDay', costumeKey: any, selMode: any, mode: any) => void;
    focusField?: string | null;
    readOnly?: boolean;
    canEditProcess?: boolean;
    contractId?: string;
}

const CostumeFormSection: React.FC<CostumeFormSectionProps> = ({ dayKey, dayDetails, pkgEventDetails, onChange, onSelectCostume, focusField, readOnly = false, canEditProcess, contractId }) => {
    const isEngagement = dayKey === 'engagementDay';
    const containerRef = useRef<HTMLDivElement>(null);
    const costumeStatuses: CostumeGroupStatus[] = ['Chưa chuẩn bị', 'Đã chuẩn bị', 'Đã lấy'];

    const { user, checkPermission } = useAuth();
    const { contracts } = useContracts();
    const { staffList } = usePersonnel();

    // Accessory Management State
    const [accessoryModal, setAccessoryModal] = useState<{
        isOpen: boolean;
        targetGroupKey: CostumeRoleKey | 'extraRentals' | null;
        targetVariantIds: string[] | null;
        currentAccessories: SelectedItemCostume[];
    }>({ isOpen: false, targetGroupKey: null, targetVariantIds: null, currentAccessories: [] });

    // Quick Pick Modal State
    const [quickPickData, setQuickPickData] = useState<{
        isOpen: boolean;
        targetKey: CostumeRoleKey | null;
        shootItems: SelectedItemCostume[];
    }>({ isOpen: false, targetKey: null, shootItems: [] });

    // Find reception staff list
    const receptionStaff = staffList.filter(s => s.team === 'Lễ Tân' || (s.secondaryTeams || []).includes('Lễ Tân'));

    // Permissions for assigning staff
    const isDirector = checkPermission(undefined, ['Giám Đốc', 'Phó giám đốc']);
    const isSale = user?.team === 'Sale';
    const isReceptionLeader = user?.team === 'Lễ Tân' && user?.title === 'Leader';
    const canAssignReception = isDirector || isSale || isReceptionLeader;

    const isReception = user?.team === 'Lễ Tân';
    const isSaleOrDirectorOrLeader = checkPermission(['Sale'], ['Giám Đốc', 'Phó giám đốc', 'Leader']);

    const assignedStaffId = dayDetails?.receptionStaffId;
    const isAssignedToMe = user?.id === assignedStaffId;

    const isRestricted = isReception && !isAssignedToMe && !isSaleOrDirectorOrLeader;

    const assignedStaffName = assignedStaffId ? receptionStaff.find(s => s.id === assignedStaffId)?.name : null;

    useEffect(() => {
        if (focusField && (focusField.includes('.costumes.') || focusField.includes('pickupDate') || focusField.includes('returnDate') || focusField.includes('receptionStaffId')) && containerRef.current) {
            const timer = setTimeout(() => {
                const element = containerRef.current?.querySelector<HTMLElement>(`[data-focus-id="${focusField}"]`);
                if (element) {
                    element.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    if (['INPUT', 'SELECT', 'TEXTAREA', 'BUTTON'].includes(element.tagName)) {
                        element.focus();
                    } else {
                        const focusableChild = element.querySelector<HTMLElement>('input, select, button, textarea');
                        focusableChild?.focus();
                    }
                }
            }, 100);
            return () => clearTimeout(timer);
        }
    }, [focusField]);

    // --- Helper to get Shoot Day Items for Quick Pick ---
    const getShootDayItems = (roleKey: CostumeRoleKey): SelectedItemCostume[] => {
        if (!contractId) return [];
        const contract = contracts.find(c => c.id === contractId);
        const mainItem = contract?.items.find(i => i.type === 'Gói Combo');
        if (!mainItem?.shootDayInfo?.concepts) return [];

        const items: SelectedItemCostume[] = [];
        mainItem.shootDayInfo.concepts.forEach(concept => {
            // Map role keys to Shoot Day member IDs
            // Engagement/Wedding keys: 'bride', 'groom'
            // Shoot Day keys: 'bride', 'groom' (usually matching)

            if (concept.costumes && concept.costumes[roleKey]) {
                const selection = concept.costumes[roleKey];
                if (selection.type === 'studio' && selection.items) {
                    items.push(...selection.items);
                }
            }
        });

        // Remove duplicates if any (based on variantId)
        const uniqueItems = new Map<string, SelectedItemCostume>();
        items.forEach(i => uniqueItems.set(i.variantId, i));

        return Array.from(uniqueItems.values());
    };

    const handleOpenQuickPick = (key: CostumeRoleKey) => {
        const items = getShootDayItems(key);
        if (items.length > 0) {
            setQuickPickData({
                isOpen: true,
                targetKey: key,
                shootItems: items
            });
        } else {
            alert('Không tìm thấy trang phục nào được chọn trong ngày chụp cho vai trò này.');
        }
    };

    const handleConfirmQuickPick = (itemsToAdd: SelectedItemCostume[]) => {
        const { targetKey } = quickPickData;
        if (!targetKey) return;

        // Add items to the current list
        let newCostumes = ensureCostumes(dayDetails.costumes);
        newCostumes = ensureCostumeCategory(newCostumes, targetKey);

        // Logic similar to selecting from modal: Append
        // We need to clone to avoid reference issues
        const clones = itemsToAdd.map(i => ({
            ...i,
            status: 'Chưa chuẩn bị' as CostumeGroupStatus,
            returnLog: [], // Reset return logs
            source: targetKey // Set source
        }));

        newCostumes[targetKey].items = [...(newCostumes[targetKey].items || []), ...clones];

        onChange('costumes', newCostumes);
    };

    const handleNoteChange = (costumeKey: CostumeRoleKey | 'extraRentals', newNote: string) => {
        if (readOnly || isRestricted) return;
        let newCostumes = ensureCostumes(dayDetails.costumes);
        if (costumeKey !== 'extraRentals') {
            newCostumes = ensureCostumeCategory(newCostumes, costumeKey);
            newCostumes[costumeKey]!.notes = newNote;
        } else {
            newCostumes.extraRentalsNotes = newNote;
        }
        onChange('costumes', newCostumes);
    };

    const handleStatusChange = (costumeKey: CostumeRoleKey, newStatus: CostumeGroupStatus) => {
        if (readOnly || isRestricted) return;
        let newCostumes = ensureCostumes(dayDetails.costumes);
        newCostumes = ensureCostumeCategory(newCostumes, costumeKey);
        newCostumes[costumeKey]!.status = newStatus;
        onChange('costumes', newCostumes);
    };

    // Handle update for specific items (accepts array of IDs)
    const handleCostumeItemUpdate = (costumeKey: CostumeRoleKey | 'extraRentals', variantIds: string | string[], updates: Partial<SelectedItemCostume>) => {
        if (readOnly || isRestricted) return;
        const idsToUpdate = Array.isArray(variantIds) ? variantIds : [variantIds];

        let newCostumes = ensureCostumes(dayDetails.costumes);

        if (costumeKey === 'extraRentals') {
            newCostumes.extraRentals = newCostumes.extraRentals.map((item: SelectedItemCostume) =>
                idsToUpdate.includes(item.variantId) ? { ...item, ...updates } : item
            );
        } else {
            newCostumes = ensureCostumeCategory(newCostumes, costumeKey);
            if (newCostumes[costumeKey]?.items) {
                newCostumes[costumeKey].items = newCostumes[costumeKey].items.map((item: SelectedItemCostume) =>
                    idsToUpdate.includes(item.variantId) ? { ...item, ...updates } : item
                );
            }
        }
        onChange('costumes', newCostumes);
    };

    // Handle remove specific items (accepts array of IDs)
    const handleRemoveCostumeItem = (costumeKey: CostumeRoleKey | 'extraRentals', variantIds: string | string[]) => {
        if (readOnly || isRestricted) return;
        if (!window.confirm("Bạn có chắc chắn muốn xóa sản phẩm này khỏi danh sách?")) return;

        const idsToRemove = Array.isArray(variantIds) ? variantIds : [variantIds];
        let newCostumes = ensureCostumes(dayDetails.costumes);

        if (costumeKey === 'extraRentals') {
            newCostumes.extraRentals = newCostumes.extraRentals.filter((item: SelectedItemCostume) => !idsToRemove.includes(item.variantId));
        } else {
            newCostumes = ensureCostumeCategory(newCostumes, costumeKey);
            if (newCostumes[costumeKey]?.items) {
                newCostumes[costumeKey].items = newCostumes[costumeKey].items.filter((item: SelectedItemCostume) => !idsToRemove.includes(item.variantId));
            }
        }
        onChange('costumes', newCostumes);
    };

    // Handle Staff Change
    const handleStaffChange = (staffId: number | undefined) => {
        if (!canAssignReception) {
            alert("Chỉ Leader Lễ Tân, Sale hoặc Ban Giám Đốc mới có quyền phân công nhân sự.");
            return;
        }
        onChange('receptionStaffId', staffId);
    };

    // --- ACCESSORY MANAGEMENT LOGIC ---
    const handleManageAccessories = (costumeKey: CostumeRoleKey | 'extraRentals', variantIds: string[]) => {
        let targetItems: SelectedItemCostume[] = [];
        const costumes = dayDetails.costumes || { extraRentals: [] };

        if (costumeKey === 'extraRentals') {
            targetItems = (costumes.extraRentals || []).filter((item: SelectedItemCostume) => variantIds.includes(item.variantId));
        } else {
            targetItems = (costumes[costumeKey]?.items || []).filter((item: SelectedItemCostume) => variantIds.includes(item.variantId));
        }

        const currentAccs = targetItems.length > 0 ? (targetItems[0].accessories || []) : [];

        setAccessoryModal({
            isOpen: true,
            targetGroupKey: costumeKey,
            targetVariantIds: variantIds,
            currentAccessories: currentAccs
        });
    };

    const handleSaveAccessories = (selectedAccessories: SelectedItemWithDates[]) => {
        const { targetGroupKey, targetVariantIds } = accessoryModal;
        if (!targetGroupKey || !targetVariantIds) return;

        let newCostumes = ensureCostumes(dayDetails.costumes);

        const updateItems = (items: SelectedItemCostume[]) => {
            return items.map(item => {
                if (targetVariantIds.includes(item.variantId)) {
                    return { ...item, accessories: selectedAccessories };
                }
                return item;
            });
        };

        if (targetGroupKey === 'extraRentals') {
            newCostumes.extraRentals = updateItems(newCostumes.extraRentals);
        } else {
            newCostumes = ensureCostumeCategory(newCostumes, targetGroupKey);
            if (newCostumes[targetGroupKey]?.items) {
                newCostumes[targetGroupKey].items = updateItems(newCostumes[targetGroupKey].items);
            }
        }

        onChange('costumes', newCostumes);
        setAccessoryModal({ isOpen: false, targetGroupKey: null, targetVariantIds: null, currentAccessories: [] });
    };

    const renderCostumeSection = (title: string, costumeKey: CostumeRoleKey, pkgCostumeCount: number, selMode: 'single' | 'multi-quantity', iconColorClass: string) => {
        const costumes = dayDetails.costumes || { extraRentals: [] };
        const costumeData = costumes[costumeKey];
        const isServiceIncludedInPkg = !!pkgEventDetails && pkgCostumeCount > 0;

        const displayItems = costumeData?.items || [];
        const useService = isServiceIncludedInPkg ? costumeData?.useService : (costumeData?.useService || displayItems.length > 0);

        const totalSelected = displayItems.reduce((sum: number, item: any) => sum + item.quantity, 0);
        const requiredCount = isServiceIncludedInPkg ? pkgCostumeCount : 0;
        const isMissing = isServiceIncludedInPkg && totalSelected < requiredCount;

        // Logic to show "Quick Pick" button
        // Only for Bride and Groom
        const showQuickPick = (costumeKey === 'bride' || costumeKey === 'groom') && !readOnly && !isRestricted;
        // Check if there are actually shoot items to pick from? We can just show button and alert if empty

        const handleToggle = () => {
            if (readOnly || isRestricted) return;
            let newCostumes = ensureCostumes(costumes);
            newCostumes = ensureCostumeCategory(newCostumes, costumeKey);

            if (isServiceIncludedInPkg) {
                const currentUse = newCostumes[costumeKey]?.useService || false;
                newCostumes[costumeKey].useService = !currentUse;
                if (!newCostumes[costumeKey].useService) {
                    newCostumes[costumeKey].status = 'Chưa chuẩn bị';
                }
            } else {
                const currentUse = newCostumes[costumeKey]?.useService || false;
                newCostumes[costumeKey].useService = !currentUse;
            }
            onChange('costumes', newCostumes);
        };

        return (
            <div className="p-3 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm">
                <div className="flex justify-between items-center mb-2">
                    <label className="flex items-center space-x-2 cursor-pointer">
                        <div className={`p-1.5 rounded-full ${useService ? iconColorClass : 'bg-gray-100 text-gray-400'}`}>
                            <TshirtIcon className="h-4 w-4" />
                        </div>
                        <input type="checkbox" checked={!!useService} onChange={handleToggle} className="h-4 w-4 rounded border-gray-400 text-[var(--color-accent-600)] focus:ring-[var(--color-accent-500)]" data-focus-id={`${dayKey}.costumes.${costumeKey}.useService`} disabled={readOnly || isRestricted} />
                        <div>
                            <span className="text-sm font-bold text-app-primary block">{title}</span>
                            {isServiceIncludedInPkg ? (
                                <span className={`text-[10px] ${isMissing && useService ? 'text-red-500 font-bold' : 'text-green-600'}`}>
                                    (Gói: {requiredCount} bộ - Đã chọn: {totalSelected})
                                </span>
                            ) : (
                                <span className="text-xs text-app-secondary">(Ngoài gói)</span>
                            )}
                        </div>
                    </label>

                    {useService && (
                        <div className="flex items-center gap-2">
                            {(!readOnly) && (
                                <div className="flex gap-1">
                                    {showQuickPick && (
                                        <button
                                            type="button"
                                            onClick={() => handleOpenQuickPick(costumeKey)}
                                            className="text-xs font-bold px-2 py-1.5 rounded-md flex items-center gap-1 transition-colors bg-purple-50 text-purple-600 hover:bg-purple-100 border border-purple-200"
                                            title="Chọn lại trang phục đã mặc hôm chụp Studio"
                                            disabled={isRestricted}
                                        >
                                            <SparklesIcon className="h-3 w-3" /> Chọn từ hôm chụp
                                        </button>
                                    )}
                                    <button
                                        type="button"
                                        onClick={() => onSelectCostume(dayKey, costumeKey, selMode, isServiceIncludedInPkg ? 'selection' : 'rent-more')}
                                        className={`text-xs font-bold px-3 py-1.5 rounded-md flex items-center gap-1 transition-colors ${isMissing ? 'bg-red-100 text-red-600 hover:bg-red-200 animate-pulse' : 'bg-blue-50 text-blue-600 hover:bg-blue-100 border border-blue-200'} ${isRestricted ? 'opacity-50 cursor-not-allowed' : ''}`}
                                        data-focus-id={`${dayKey}.costumes.${costumeKey}.button`}
                                        disabled={isRestricted}
                                    >
                                        {displayItems.length > 0 ? 'Đổi / Sửa' : 'Chọn đồ'}
                                    </button>
                                </div>
                            )}
                            <select
                                value={costumeData?.status || 'Chưa chuẩn bị'}
                                onChange={(e) => handleStatusChange(costumeKey, e.target.value as CostumeGroupStatus)}
                                className={`text-xs p-1.5 border rounded-md bg-app-card font-medium ${costumeData?.status === 'Đã lấy' ? 'text-green-600 border-green-200' : 'text-gray-600'}`}
                                data-focus-id={`${dayKey}.costumes.${costumeKey}.status`}
                                disabled={readOnly || isRestricted}
                            >
                                {costumeStatuses.map(s => <option key={s} value={s}>{s}</option>)}
                            </select>
                        </div>
                    )}
                </div>

                {useService && (
                    <div className="pl-9">
                        {displayItems && displayItems.length > 0 ? (
                            <GroupedCostumeDisplay
                                items={displayItems}
                                isRental={!isServiceIncludedInPkg}
                                onUpdateItem={(ids, updates) => handleCostumeItemUpdate(costumeKey, ids, updates)}
                                onRemoveItem={(ids) => handleRemoveCostumeItem(costumeKey, ids)}
                                onAddMore={!isServiceIncludedInPkg ? () => onSelectCostume(dayKey, costumeKey, selMode, 'rent-more') : undefined}
                                readOnly={readOnly || isRestricted}
                                onManageAccessories={(ids) => handleManageAccessories(costumeKey, ids)}
                            />
                        ) : (
                            <p className="text-xs text-gray-400 italic border-l-2 border-gray-200 pl-2 py-1">Chưa chọn sản phẩm nào trong kho.</p>
                        )}

                        {(!readOnly && !isRestricted) ? (
                            <NoteEditor
                                note={costumeData?.notes}
                                onChange={(newNote) => handleNoteChange(costumeKey, newNote)}
                                focusId={`${dayKey}.costumes.${costumeKey}.notes`}
                                placeholder="+ Ghi chú chung cho mục này..."
                                className="mt-2"
                            />
                        ) : (
                            costumeData?.notes && <p className="text-xs italic text-gray-500 mt-2 border-t border-dashed pt-1">Ghi chú: {costumeData.notes}</p>
                        )}
                    </div>
                )}
            </div>
        );
    };

    const inputClass = "block w-full text-sm p-2 border rounded-md bg-app-card border-app disabled:bg-gray-200 dark:disabled:bg-gray-700";
    const smartSelectClass = "block w-full text-sm p-2 border rounded-md bg-app-card border-app text-app-primary disabled:bg-gray-200 dark:disabled:bg-gray-700";

    return (
        <div className="space-y-6" ref={containerRef}>
            {quickPickData.isOpen && (
                <QuickPickFromShootModal
                    isOpen={quickPickData.isOpen}
                    onClose={() => setQuickPickData({ ...quickPickData, isOpen: false })}
                    onConfirm={handleConfirmQuickPick}
                    shootItems={quickPickData.shootItems}
                    roleLabel={quickPickData.targetKey === 'bride' ? 'Cô dâu' : 'Chú rể'}
                />
            )}

            {/* Warning Alert if Restricted */}
            {isRestricted && (
                <div className="p-3 mb-2 bg-orange-50 border border-orange-200 rounded-md flex items-start gap-3">
                    <ExclamationTriangleIcon className="h-5 w-5 text-orange-500 shrink-0 mt-0.5" />
                    <div>
                        <h6 className="text-sm font-bold text-orange-700">Quyền truy cập bị hạn chế</h6>
                        <p className="text-xs text-orange-600 mt-1">
                            {assignedStaffId
                                ? `Bạn không phải là người phụ trách ngày này (Phụ trách: ${assignedStaffName}).`
                                : `Chưa có nhân viên phụ trách. Vui lòng liên hệ Leader/Quản lý để được phân công và cấp quyền thao tác.`
                            }
                        </p>
                    </div>
                </div>
            )}

            {/* Accessory Selection Modal */}
            {accessoryModal.isOpen && (
                <CostumeSelectionModal
                    isOpen={accessoryModal.isOpen}
                    onClose={() => setAccessoryModal({ ...accessoryModal, isOpen: false })}
                    onSave={handleSaveAccessories}
                    selectionMode="multi-quantity"
                    mode="selection"
                    alreadySelected={accessoryModal.currentAccessories}
                    initialFilters={{ category: 'Phụ kiện' }}
                    usageContext={{
                        contractId: 'temp',
                        startDate: dayDetails.pickupDate || '',
                        endDate: dayDetails.returnDate || ''
                    }}
                />
            )}

            <div className="bg-app-bg p-3 rounded-md border border-app/50 space-y-3">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label className="text-xs font-medium text-gray-500 uppercase">Ngày lấy đồ</label>
                        <input data-focus-id={`${dayKey}.pickupDate`} type="date" value={dayDetails.pickupDate || ''} onChange={e => onChange('pickupDate', e.target.value)} className={inputClass} disabled={readOnly || isRestricted} />
                    </div>
                    <div>
                        <label className="text-xs font-medium text-gray-500 uppercase">Ngày trả đồ</label>
                        <input data-focus-id={`${dayKey}.returnDate`} type="date" value={dayDetails.returnDate || ''} onChange={e => onChange('returnDate', e.target.value)} className={inputClass} disabled={readOnly || isRestricted} />
                    </div>
                </div>

                {/* Reception Staff Assignment */}
                <div>
                    <label className="text-xs font-bold text-gray-500 uppercase block mb-1">Nhân viên Lễ tân phụ trách (Ngày này)</label>
                    <div className="max-w-md" data-focus-id={`${dayKey}.receptionStaffId`}>
                        <SmartSearchSelect
                            value={String(dayDetails.receptionStaffId || '')}
                            onChange={(id) => handleStaffChange(id ? Number(id) : undefined)}
                            options={receptionStaff.map(s => ({ value: String(s.id), label: s.name }))}
                            placeholder="-- Chọn NV Lễ Tân --"
                            className={smartSelectClass}
                            disabled={readOnly || !canAssignReception}
                        />
                    </div>
                    {!dayDetails.receptionStaffId && (
                        <p className="text-[10px] text-orange-500 mt-1 italic">* Chưa gán nhân viên. Lương sẽ không được tính nếu để trống.</p>
                    )}
                </div>
            </div>

            <div className="space-y-4">
                <h6 className="text-sm font-bold text-[var(--color-accent-600)] uppercase border-b border-[var(--color-accent-200)] pb-1">
                    Trang phục Nhà Trai
                </h6>
                <div className="grid grid-cols-1 gap-4">
                    {renderCostumeSection(isEngagement ? 'Áo dài Chú rể' : 'Vest Chú rể', 'groom', isEngagement ? pkgEventDetails?.groomAoDai : pkgEventDetails?.groomSuit, 'single', 'bg-blue-100 text-blue-600')}
                    {isEngagement && renderCostumeSection('Áo dài Bê lễ Nam', 'groomsmen', pkgEventDetails?.groomsmenAoDai, 'multi-quantity', 'bg-cyan-100 text-cyan-600')}
                </div>

                <h6 className="text-sm font-bold text-[var(--color-accent-600)] uppercase border-b border-[var(--color-accent-200)] pb-1 mt-6">
                    Trang phục Nhà Gái
                </h6>
                <div className="grid grid-cols-1 gap-4">
                    {renderCostumeSection(isEngagement ? 'Áo dài Cô dâu' : 'Váy Cưới', 'bride', isEngagement ? pkgEventDetails?.brideAoDai : pkgEventDetails?.brideDress, 'single', 'bg-rose-100 text-rose-600')}
                    {isEngagement && renderCostumeSection('Áo dài Bê lễ Nữ', 'bridesmaids', pkgEventDetails?.bridesmaidsAoDai, 'multi-quantity', 'bg-pink-100 text-pink-600')}
                </div>
            </div>

            {/* Extra Rentals Section */}
            <div className="mt-6 pt-4 border-t border-app">
                <div className="flex justify-between items-center mb-3">
                    <h6 className="text-sm font-bold text-gray-600 dark:text-gray-400 uppercase">Thuê thêm (Ngoài gói)</h6>
                    {(!readOnly && !dayDetails.costumes.extraRentals?.length) && (
                        <div className="flex gap-2">
                            {(!dayDetails.costumes.extraRentals?.length) && (
                                <button
                                    type="button"
                                    onClick={() => onSelectCostume(dayKey, 'extraRentals', 'multi-quantity', 'rent-more')}
                                    className={`text-xs font-bold text-white bg-violet-600 hover:bg-violet-700 px-3 py-1.5 rounded-full shadow-sm flex items-center gap-1 transition-colors disabled:opacity-50`}
                                    disabled={isRestricted}
                                >
                                    <PlusIcon className="h-3 w-3" /> Thêm đồ thuê
                                </button>
                            )}
                        </div>
                    )}
                </div>

                {dayDetails.costumes.extraRentals && dayDetails.costumes.extraRentals.filter(i => i.source === 'extraRentals').length > 0 ? (
                    <div className="p-4 bg-violet-50/50 dark:bg-violet-900/20 rounded-lg border border-violet-200 dark:border-violet-800">
                        <GroupedCostumeDisplay
                            items={dayDetails.costumes.extraRentals.filter(i => i.source === 'extraRentals')}
                            isRental={true}
                            onUpdateItem={(ids, updates) => handleCostumeItemUpdate('extraRentals', ids, updates)}
                            onRemoveItem={(ids) => handleRemoveCostumeItem('extraRentals', ids)}
                            onAddMore={() => onSelectCostume(dayKey, 'extraRentals', 'multi-quantity', 'rent-more')}
                            readOnly={readOnly || isRestricted}
                            onManageAccessories={(ids) => handleManageAccessories('extraRentals', ids)}
                        />
                        {(!readOnly && !isRestricted) ? (
                            <NoteEditor
                                note={dayDetails.costumes.extraRentalsNotes}
                                onChange={(newNote) => handleNoteChange('extraRentals', newNote)}
                                focusId={`${dayKey}.costumes.extraRentals.notes`}
                                placeholder="+ Ghi chú chung cho mục thuê thêm..."
                                className="mt-3"
                            />
                        ) : (
                            dayDetails.costumes.extraRentalsNotes && <p className="text-xs italic text-gray-500 mt-2 pl-6">Ghi chú: {dayDetails.costumes.extraRentalsNotes}</p>
                        )}
                    </div>
                ) : (
                    <p className="text-xs text-gray-400 italic text-center py-2 border border-dashed border-app rounded-md">Chưa có sản phẩm thuê thêm.</p>
                )}
            </div>
        </div>
    );
};

export default CostumeFormSection;
