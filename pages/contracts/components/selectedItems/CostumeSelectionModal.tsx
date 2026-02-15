


import React, { useState, useMemo, useEffect } from 'react';
import { InventoryItem, SelectedItemCostume, InventoryItemVariant, UsageRecord, Contract, SelectedContractItem, ComboPackage, SelectedItemWithDates, BlockedItemDetail, CostumeGroupStatus, CostumeRoleKey } from '../../../../types';
import { useInventory, useContracts, useSettings } from '../../../../contexts/AppContext';
import { XMarkIcon, SearchIcon, CalendarDaysIcon, ExclamationTriangleIcon, ClockIcon, SparklesIcon } from '../shared/Icons';
import { ITEM_CATEGORIES, COSTUME_GROUPS, ACCESSORY_ITEMS } from '../../../../constants';
import SmartSearchSelect from '../../../../components/SmartSearchSelect';
import ImageDetailLightbox from '../../../../components/ImageDetailLightbox';

interface CostumeSelectionModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: (items: SelectedItemWithDates[]) => void;
    selectionMode: 'single' | 'multi-quantity';
    mode: 'selection' | 'rent-more'; // 'selection' for package items (inherit dates), 'rent-more' for rentals (need dates)
    alreadySelected: SelectedItemCostume[];
    // NEW PROP: Detailed blocked items
    blockedItems?: BlockedItemDetail[];
    // Legacy prop for compatibility (will be ignored if blockedItems provided)
    blockedVariantIds?: string[];
    initialFilters?: {
        category?: string;
        subCategory?: string;
        itemType?: string;
    };
    usageContext?: {
        contractId: string;
        startDate?: string;
        endDate?: string;
        eventDate?: string; // New: Event date for smart quick pick
        startTime?: string; // New: For Studio Shoots
        endTime?: string; // New: For Studio Shoots
    };
}

interface UsageDetail {
    type: 'dated' | 'undated';
    dateLabel: string;
    customerName: string;
    contractId: string;
    variantId: string;
    quantity: number; // Added to track quantity per contract
    purpose: string; // Added
    timeRange?: string; // Added
}

const getPurposeStyle = (purpose: string | undefined): string => {
    if (!purpose) return 'bg-gray-100 text-gray-800 border-gray-200';
    const p = purpose.toLowerCase(); // Normalized check
    if (p.includes('studio')) return 'bg-blue-100 text-blue-800 border-blue-200';
    if (p.includes('ăn hỏi')) return 'bg-pink-100 text-pink-800 border-pink-200';
    if (p.includes('cưới')) return 'bg-red-100 text-red-800 border-red-200';
    if (p.includes('thuê lẻ')) return 'bg-teal-100 text-teal-800 border-teal-200';
    if (p.includes('chụp mẫu')) return 'bg-purple-100 text-purple-800 border-purple-200';
    return 'bg-gray-100 text-gray-800 border-gray-200';
};

// ... (UnavailableDetailModal & ScheduleDetailModal remain the same) ...
// INCLUDING THEM TO ENSURE VALID FILE
const UnavailableDetailModal: React.FC<{ isOpen: boolean; onClose: () => void; item: InventoryItem; size: string; variants: InventoryItemVariant[]; usageContext?: { contractId: string; startDate?: string; endDate?: string; startTime?: string; endTime?: string }; blockedItemDetails?: BlockedItemDetail[]; }> = ({ isOpen, onClose, item, size, variants, usageContext, blockedItemDetails = [] }) => {
    const { setInventoryRedirect } = useInventory();
    if (!isOpen) return null;
    const reasons = variants.map(v => {
        let statusText = 'Không xác định'; let detailText = ''; let colorClass = 'text-gray-600'; let isLost = false;
        const blockingEntry = blockedItemDetails.find(b => b.variantId === v.id);
        if (blockingEntry) {
            if (usageContext?.startDate && usageContext?.endDate && blockingEntry.startDate && blockingEntry.endDate) {
                const reqStart = new Date(usageContext.startDate); const reqEnd = new Date(usageContext.endDate); const blockStart = new Date(blockingEntry.startDate); const blockEnd = new Date(blockingEntry.endDate); reqStart.setHours(0, 0, 0, 0); reqEnd.setHours(23, 59, 59, 999); blockStart.setHours(0, 0, 0, 0); blockEnd.setHours(23, 59, 59, 999);
                if (reqStart <= blockEnd && reqEnd >= blockStart) { return { isAvailable: false, reason: 'selected_in_current_session' }; }
            } else { return { isAvailable: false, reason: 'selected_in_current_session' }; }
        } else if (v.status === 'Loại bỏ') {
            statusText = 'Đã loại bỏ'; detailText = 'Sản phẩm đã bị hủy hoặc mất.'; colorClass = 'text-gray-400 font-medium'; isLost = true;
        } else if (v.status === 'Bảo trì') {
            statusText = 'Đang bảo trì'; detailText = 'Đang giặt ủi hoặc sửa chữa.'; colorClass = 'text-orange-600 font-bold';
        } else {
            if (usageContext?.startDate && usageContext?.endDate) {
                const reqStart = new Date(usageContext.startDate); const reqEnd = new Date(usageContext.endDate);
                if (!isNaN(reqStart.getTime()) && !isNaN(reqEnd.getTime())) {
                    reqStart.setHours(0, 0, 0, 0); reqEnd.setHours(23, 59, 59, 999);
                    const allUsage = [...item.usageHistory.future, ...item.usageHistory.past];
                    let conflict: UsageRecord | undefined; let tightSchedule: UsageRecord | undefined;
                    for (const u of allUsage) {
                        if (u.variantId !== v.id) continue; if (u.contractId === usageContext.contractId) continue;
                        if (!u.startDate || !u.endDate) continue; const uStart = new Date(u.startDate); const uEnd = new Date(u.endDate);
                        if (isNaN(uStart.getTime()) || isNaN(uEnd.getTime())) continue; uStart.setHours(0, 0, 0, 0); uEnd.setHours(23, 59, 59, 999);
                        if (reqStart <= uEnd && reqEnd >= uStart) { conflict = u; break; }
                        const gapBefore = reqStart.getTime() - uEnd.getTime(); const gapAfter = uStart.getTime() - reqEnd.getTime(); const twoDaysInMs = 2 * 24 * 60 * 60 * 1000;
                        if ((gapBefore > 0 && gapBefore < twoDaysInMs) || (gapAfter > 0 && gapAfter < twoDaysInMs)) { tightSchedule = u; }
                    }
                    if (conflict) {
                        statusText = 'Trùng lịch'; detailText = `HĐ ${conflict.contractId} - ${conflict.purpose} (${new Date(conflict.startDate).toLocaleDateString('vi-VN')} - ${new Date(conflict.endDate).toLocaleDateString('vi-VN')})`; colorClass = 'text-red-600 font-bold';
                    } else if (tightSchedule) {
                        statusText = 'Sát lịch (< 2 ngày)'; detailText = `Gần HĐ ${tightSchedule.contractId} (${new Date(tightSchedule.endDate).toLocaleDateString('vi-VN')})`; colorClass = 'text-yellow-600 font-bold';
                    } else if (v.status === 'Đang thuê') {
                        statusText = 'Đang cho thuê'; detailText = 'Khách chưa trả đồ (chưa hoàn tất quy trình)'; colorClass = 'text-blue-600 font-bold';
                    } else if (v.status === 'Chờ lấy') {
                        statusText = 'Đã giữ chỗ'; detailText = 'Đã soạn cho khách khác'; colorClass = 'text-yellow-600 font-bold';
                    } else { if (statusText === 'Không xác định') { statusText = 'Sẵn sàng'; colorClass = 'text-green-600 font-bold'; } }
                } else { statusText = v.status; }
            } else { statusText = v.status; }
        }
        return { id: v.id, location: v.location, statusText, detailText, colorClass, isLost };
    });
    const handleRedirectToLost = () => { setInventoryRedirect({ target: 'lost', itemCode: item.id }); };
    return (<div className="fixed inset-0 bg-black bg-opacity-60 z-[120] flex justify-center items-center p-4" onClick={onClose}><div className="bg-app-card rounded-lg shadow-xl w-full max-w-lg flex flex-col max-h-[80vh]" onClick={e => e.stopPropagation()}><div className="p-4 border-b border-app flex justify-between items-center bg-red-50 dark:bg-red-900/20 rounded-t-lg"><div><h3 className="text-lg font-bold text-red-800 dark:text-red-200">Chi tiết Tình trạng (Không khả dụng)</h3><p className="text-sm text-gray-600 dark:text-gray-300">{item.name} - Size {size}</p></div><button onClick={onClose}><XMarkIcon className="h-6 w-6 text-gray-500" /></button></div><div className="p-4 overflow-y-auto"><table className="w-full text-sm"><thead className="bg-gray-100 dark:bg-gray-800 text-gray-500"><tr><th className="p-2 text-left">Mã chi tiết</th><th className="p-2 text-left">Vị trí</th><th className="p-2 text-left">Nguyên nhân</th><th className="p-2 text-center">Thao tác</th></tr></thead><tbody className="divide-y divide-gray-200 dark:divide-gray-700">{reasons.map((r, idx) => (<tr key={idx}><td className="p-2 font-mono text-xs">{r.id.split('-').pop()}</td><td className="p-2 text-gray-500">{r.location || 'N/A'}</td><td className="p-2"><div className={r.colorClass}>{r.statusText}</div><div className="text-xs text-gray-500 mt-1">{r.detailText}</div></td><td className="p-2 text-center">{r.isLost && (<button onClick={handleRedirectToLost} className="text-[10px] bg-red-100 text-red-700 px-2 py-1 rounded hover:bg-red-200 font-medium whitespace-nowrap">Xem lý do</button>)}</td></tr>))}</tbody></table></div><div className="p-4 border-t border-app flex justify-end"><button onClick={onClose} className="px-4 py-2 bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 rounded-md text-sm font-medium">Đóng</button></div></div></div>);
};

const ScheduleDetailModal: React.FC<{ isOpen: boolean; onClose: () => void; title: string; itemName: string; usages: UsageDetail[]; }> = ({ isOpen, onClose, title, itemName, usages }) => {
    if (!isOpen) return null;
    return (<div className="fixed inset-0 bg-black bg-opacity-60 z-[110] flex justify-center items-center p-4" onClick={onClose}><div className="bg-app-card rounded-lg shadow-xl w-full max-w-lg flex flex-col max-h-[80vh]" onClick={e => e.stopPropagation()}><div className="p-4 border-b border-app flex justify-between items-center"><div><h3 className="text-lg font-bold text-app-primary">{title}</h3><p className="text-sm text-app-secondary">{itemName}</p></div><button onClick={onClose}><XMarkIcon className="h-6 w-6 text-app-secondary" /></button></div><div className="p-4 overflow-y-auto flex-grow">{usages.length === 0 ? (<p className="text-center text-app-secondary italic">Không có lịch sử dụng sắp tới.</p>) : (<div className="space-y-2">{usages.map((u, idx) => (<div key={idx} className={`p-3 rounded-md border border-app ${u.type === 'undated' ? 'bg-yellow-50 dark:bg-yellow-900/20' : 'bg-app-bg'}`}><div className="flex justify-between items-start"><div className="flex items-center gap-2">{u.type === 'undated' ? (<ExclamationTriangleIcon className="h-4 w-4 text-yellow-600" />) : (<CalendarDaysIcon className="h-4 w-4 text-blue-600" />)}<span className="font-bold text-sm text-app-primary">{u.dateLabel}</span></div><div className="text-right"><span className="text-xs font-mono text-app-secondary block">{u.contractId}</span><span className="inline-block bg-gray-200 dark:bg-gray-700 px-1.5 py-0.5 rounded text-[10px] font-bold text-app-primary mt-1">SL: {u.quantity}</span></div></div><div className="mt-2 flex items-center flex-wrap gap-2"><span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase border ${getPurposeStyle(u.purpose)}`}>{u.purpose || 'Mục đích khác'}</span>{u.timeRange && (<div className="flex items-center gap-1 text-xs font-mono text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded border border-blue-100"><ClockIcon className="h-3 w-3" />{u.timeRange}</div>)}</div><div className="mt-2 pl-1 text-sm text-app-secondary border-t border-dashed border-app pt-1">Khách: <span className="font-medium text-app-primary">{u.customerName}</span></div>{u.type === 'undated' && (<div className="mt-1 pl-1 text-xs text-yellow-700 italic">⚠️ Hợp đồng chưa chốt ngày cụ thể.</div>)}</div>))}</div>)}</div><div className="p-4 border-t border-app flex justify-end"><button onClick={onClose} className="px-4 py-2 bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 rounded-md text-sm font-medium">Đóng</button></div></div></div>);
};

const CostumeSelectionModal: React.FC<CostumeSelectionModalProps> = ({
    isOpen, onClose, onSave, selectionMode, mode, alreadySelected,
    blockedItems = [], blockedVariantIds = [], initialFilters, usageContext
}) => {
    const { inventoryItems } = useInventory();
    const { contracts } = useContracts();
    const settings = useSettings();

    // Normalize blocked items (Combine legacy and new structure)
    const effectiveBlockedItems: BlockedItemDetail[] = useMemo(() => {
        if (blockedItems.length > 0) return blockedItems;
        return blockedVariantIds.map(id => ({
            variantId: id,
            startDate: '',
            endDate: '',
            contextLabel: 'Mục khác (đang chọn)'
        }));
    }, [blockedItems, blockedVariantIds]);

    // -- Step State --
    const [step, setStep] = useState<1 | 2>(1);
    const [selectedItems, setSelectedItems] = useState<Map<string, SelectedItemCostume>>(new Map());
    const [searchTerm, setSearchTerm] = useState('');
    const [category, setCategory] = useState(initialFilters?.category || 'Trang phục');
    const [subCategory, setSubCategory] = useState(initialFilters?.subCategory || '');
    const [itemType, setItemType] = useState(initialFilters?.itemType || '');

    // -- Date Config State (Step 2) --
    const [dateMode, setDateMode] = useState<'common' | 'individual'>('common');
    const [commonDates, setCommonDates] = useState<{ pickupDate: string; usageDate: string; returnDate: string }>({
        pickupDate: usageContext?.startDate || '',
        usageDate: usageContext?.eventDate || usageContext?.startDate || '',
        returnDate: usageContext?.endDate || ''
    });
    const [individualDates, setIndividualDates] = useState<Record<string, { pickupDate: string, usageDate: string, returnDate: string }>>({});

    const [scheduleModalData, setScheduleModalData] = useState<{ isOpen: boolean; title: string; itemName: string; usages: UsageDetail[]; }>({ isOpen: false, title: '', itemName: '', usages: [] });
    const [unavailableModalData, setUnavailableModalData] = useState<{ isOpen: boolean; item: InventoryItem | null; size: string; variants: InventoryItemVariant[]; }>({ isOpen: false, item: null, size: '', variants: [] });
    const [lightboxItem, setLightboxItem] = useState<InventoryItem | null>(null);

    // Initialize selection from props
    useEffect(() => {
        if (isOpen) {
            const map = new Map<string, SelectedItemCostume>();
            alreadySelected.forEach(item => {
                map.set(item.variantId, item);
            });
            setSelectedItems(map);
            setStep(1);
            if (initialFilters) {
                setCategory(initialFilters.category || 'Trang phục');
                setSubCategory(initialFilters.subCategory || '');
                setItemType(initialFilters.itemType || '');
            }
        }
    }, [isOpen, alreadySelected, initialFilters]);

    // ... (Undated Usage Calculation Logic remains the same) ...
    const undatedUsageMap = useMemo(() => {
        const map = new Map<string, UsageDetail[]>();
        if (!isOpen) return map;

        const addUsage = (variantId: string, detail: UsageDetail) => {
            if (!map.has(variantId)) map.set(variantId, []);
            map.get(variantId)!.push(detail);
        };

        contracts.forEach(contract => {
            if (contract.status === 'Đã hủy' || contract.status === 'Hoàn thành') return;
            if (contract.id === usageContext?.contractId) return;

            contract.items.forEach(item => {
                if (item.type === 'Gói Combo') {
                    const pkgItem = item as SelectedContractItem;

                    if (!pkgItem.shootDayInfo?.date && pkgItem.shootDayInfo?.concepts) {
                        pkgItem.shootDayInfo.concepts.forEach(concept => {
                            if (concept.costumes) {
                                Object.values(concept.costumes).forEach(selection => {
                                    if (selection.type === 'studio' && selection.items) {
                                        selection.items.forEach(ci => {
                                            addUsage(ci.variantId, {
                                                type: 'undated',
                                                dateLabel: 'Chưa chốt ngày chụp',
                                                customerName: contract.customerInfo.name,
                                                contractId: contract.id,
                                                variantId: ci.variantId,
                                                quantity: 1,
                                                purpose: 'Chụp tại Studio'
                                            });
                                        });
                                    }
                                });
                            }
                        });
                    }

                    if (pkgItem.studioWeddingDetails) {
                        const checkDay = (dayDetails: any, label: string) => {
                            // Safe check for dayDetails existence
                            if (dayDetails && !dayDetails.date && dayDetails.costumes) {
                                const extract = (items: any[]) => {
                                    if (!items) return;
                                    items.forEach(ci => {
                                        addUsage(ci.variantId, {
                                            type: 'undated',
                                            dateLabel: `Chưa chốt ${label}`,
                                            customerName: contract.customerInfo.name,
                                            contractId: contract.id,
                                            variantId: ci.variantId,
                                            quantity: 1,
                                            purpose: label === 'Ngày Ăn Hỏi' ? 'Ngày Ăn Hỏi' : 'Ngày Cưới'
                                        });
                                    });
                                };
                                extract(dayDetails.costumes.bride?.items);
                                extract(dayDetails.costumes.groom?.items);
                                extract(dayDetails.costumes.groomsmen?.items);
                                extract(dayDetails.costumes.bridesmaids?.items);
                                extract(dayDetails.costumes.extraRentals);
                            }
                        };
                        checkDay(pkgItem.studioWeddingDetails.engagementDay, 'Ngày Ăn Hỏi');
                        checkDay(pkgItem.studioWeddingDetails.weddingDay, 'Ngày Cưới');
                    }
                }
            });
        });
        return map;
    }, [contracts, isOpen, usageContext?.contractId]);


    // ... (getVariantAvailability logic remains the same) ...
    const getVariantAvailability = (item: InventoryItem, variant: InventoryItemVariant): { isAvailable: boolean, reason?: string } => {
        const blockingEntry = effectiveBlockedItems.find(b => b.variantId === variant.id);
        if (blockingEntry) {
            if (usageContext?.startDate && usageContext?.endDate && blockingEntry.startDate && blockingEntry.endDate) {
                const reqStart = new Date(usageContext.startDate);
                const reqEnd = new Date(usageContext.endDate);
                const blockStart = new Date(blockingEntry.startDate);
                const blockEnd = new Date(blockingEntry.endDate);
                reqStart.setHours(0, 0, 0, 0); reqEnd.setHours(23, 59, 59, 999);
                blockStart.setHours(0, 0, 0, 0); blockEnd.setHours(23, 59, 59, 999);
                if (reqStart <= blockEnd && reqEnd >= blockStart) { return { isAvailable: false, reason: 'selected_in_current_session' }; }
            } else { return { isAvailable: false, reason: 'selected_in_current_session' }; }
        }
        if (variant.status === 'Loại bỏ') return { isAvailable: false, reason: 'lost' };
        if (variant.status === 'Bảo trì') return { isAvailable: false, reason: 'maintenance' };

        if (usageContext?.startDate && usageContext?.endDate) {
            const reqStart = new Date(usageContext.startDate);
            const reqEnd = new Date(usageContext.endDate);
            if (!isNaN(reqStart.getTime()) && !isNaN(reqEnd.getTime())) {
                reqStart.setHours(0, 0, 0, 0); reqEnd.setHours(23, 59, 59, 999);
                const reqHasTime = !!(usageContext.startTime && usageContext.endTime && usageContext.startDate === usageContext.endDate);
                let reqStartMins = 0; let reqEndMins = 0;
                if (reqHasTime) { const [rSh, rSm] = usageContext.startTime!.split(':').map(Number); const [rEh, rEm] = usageContext.endTime!.split(':').map(Number); reqStartMins = rSh * 60 + rSm; reqEndMins = rEh * 60 + rEm; }
                const allUsage = [...item.usageHistory.future, ...item.usageHistory.past];
                let conflictFound = false; let tightScheduleFound = false;
                for (const usage of allUsage) {
                    if (usage.variantId !== variant.id) continue; if (usage.contractId === usageContext.contractId) continue;
                    if (!usage.startDate || !usage.endDate) continue;
                    const uStart = new Date(usage.startDate); const uEnd = new Date(usage.endDate);
                    if (isNaN(uStart.getTime()) || isNaN(uEnd.getTime())) continue;
                    uStart.setHours(0, 0, 0, 0); uEnd.setHours(23, 59, 59, 999);
                    let isDirectConflict = false;
                    if (reqStart <= uEnd && reqEnd >= uStart) {
                        if (usage.startDate === usage.endDate && usage.startDate === usageContext.startDate) {
                            const useHasTime = !!(usage.focusContext?.startTime && usage.focusContext?.endTime);
                            if (reqHasTime && useHasTime) {
                                const [uSh, uSm] = usage.focusContext!.startTime!.split(':').map(Number);
                                const [uEh, uEm] = usage.focusContext!.endTime!.split(':').map(Number);
                                const useStartMins = uSh * 60 + uSm; const useEndMins = uEh * 60 + uEm;
                                if (reqStartMins < useEndMins && reqEndMins > useStartMins) { isDirectConflict = true; }
                            } else { isDirectConflict = true; }
                        } else { isDirectConflict = true; }
                    }
                    if (isDirectConflict) { conflictFound = true; break; }
                    const gapBefore = reqStart.getTime() - uEnd.getTime(); const gapAfter = uStart.getTime() - reqEnd.getTime(); const twoDaysInMs = 2 * 24 * 60 * 60 * 1000;
                    if ((gapBefore > 0 && gapBefore < twoDaysInMs) || (gapAfter > 0 && gapAfter < twoDaysInMs)) { tightScheduleFound = true; }
                }
                if (conflictFound) return { isAvailable: false, reason: 'conflict' };
                if (tightScheduleFound) return { isAvailable: true, reason: 'tight' };
            }
        }
        return { isAvailable: true };
    };

    const filteredItems = useMemo(() => {
        return inventoryItems.filter(item => {
            const matchCategory = !category || item.category === category;

            // Case-insensitive flexible matching for subCategory
            // Match if item.subCategory contains the filter value OR vice versa
            const matchSub = !subCategory ||
                item.subCategory?.toLowerCase().includes(subCategory.toLowerCase()) ||
                subCategory.toLowerCase().includes(item.subCategory?.toLowerCase() || '');

            // Case-insensitive flexible matching for itemType
            // Also check subCategory for itemType match (data might store costume type in either field)
            const itemTypeLower = itemType?.toLowerCase() || '';
            const matchType = !itemType ||
                item.itemType?.toLowerCase() === itemTypeLower ||
                item.subCategory?.toLowerCase() === itemTypeLower ||
                item.itemType?.toLowerCase().includes(itemTypeLower) ||
                item.subCategory?.toLowerCase().includes(itemTypeLower);

            const matchSearch = !searchTerm || item.name.toLowerCase().includes(searchTerm.toLowerCase()) || item.id.toLowerCase().includes(searchTerm.toLowerCase());
            return matchCategory && matchSub && matchType && matchSearch;
        });
    }, [inventoryItems, category, subCategory, itemType, searchTerm]);

    const getItemSizeGroups = (item: InventoryItem) => {
        const groups: any = {};
        item.variants.forEach(v => {
            const size = v.size || 'Free';
            if (!groups[size]) { groups[size] = { size, totalCount: 0, availableCount: 0, availableVariants: [], allVariants: [], selectedCount: 0, usages: [], hasTightSchedule: false, hasBlocked: false }; }
            if (v.status !== 'Loại bỏ') { groups[size].totalCount++; groups[size].allVariants.push(v); } else { groups[size].allVariants.push(v); }
            if (selectedItems.has(v.id)) { groups[size].selectedCount++; }
            const availability = getVariantAvailability(item, v);
            if (availability.isAvailable) { groups[size].availableCount++; groups[size].availableVariants.push(v); if (availability.reason === 'tight') { groups[size].hasTightSchedule = true; } } else if (availability.reason === 'selected_in_current_session') { groups[size].hasBlocked = true; }
            item.usageHistory.future.filter(u => u.variantId === v.id).forEach(u => {
                let startStr = 'N/A'; let endStr = 'N/A'; try { if (u.startDate) startStr = new Date(u.startDate).toLocaleDateString('vi-VN'); if (u.endDate) endStr = new Date(u.endDate).toLocaleDateString('vi-VN'); } catch (e) { console.warn("Invalid date in usage history", u); }
                const dateLabel = `${startStr} - ${endStr}`;
                const existingGroup = groups[size].usages.find((ex: any) => ex.contractId === u.contractId && ex.dateLabel === dateLabel && ex.type === 'dated' && ex.purpose === u.purpose);
                if (existingGroup) { existingGroup.quantity += 1; } else { let timeRange = undefined; if (u.purpose && u.purpose.includes('Studio') && u.focusContext?.startTime && u.focusContext?.endTime) { timeRange = `${u.focusContext.startTime} - ${u.focusContext.endTime}`; } groups[size].usages.push({ type: 'dated', dateLabel: dateLabel, customerName: u.customerName || 'Khách', contractId: u.contractId, variantId: v.id, quantity: 1, purpose: u.purpose || 'Khác', timeRange: timeRange }); }
            });
            const undatedForVariant = undatedUsageMap.get(v.id) || [];
            undatedForVariant.forEach(u => { const existingGroup = groups[size].usages.find((ex: any) => ex.contractId === u.contractId && ex.dateLabel === u.dateLabel && ex.type === 'undated' && ex.purpose === u.purpose); if (existingGroup) { existingGroup.quantity += 1; } else { groups[size].usages.push({ type: 'undated', dateLabel: u.dateLabel, customerName: u.customerName, contractId: u.contractId, variantId: v.id, quantity: 1, purpose: u.purpose }); } });
        });
        return Object.values(groups).sort((a: any, b: any) => { const order = ['XXS', 'XS', 'S', 'M', 'L', 'XL', 'XXL', '2XL', 'Free']; const idxA = order.indexOf(a.size); const idxB = order.indexOf(b.size); if (idxA !== -1 && idxB !== -1) return idxA - idxB; return a.size.localeCompare(b.size); });
    };

    const handleIncrement = (item: InventoryItem, group: any) => {
        let variantToSelect = group.availableVariants.find((v: any) => !selectedItems.has(v.id) && getVariantAvailability(item, v).reason !== 'tight');
        if (!variantToSelect) { variantToSelect = group.availableVariants.find((v: any) => !selectedItems.has(v.id) && getVariantAvailability(item, v).reason === 'tight'); }
        if (!variantToSelect) { alert(`Không còn sản phẩm Size ${group.size} khả dụng trong khoảng thời gian này.`); return; }
        const newMap = new Map(selectedItems);
        if (selectionMode === 'single') { newMap.clear(); }
        newMap.set(variantToSelect.id, {
            inventoryItemId: item.id,
            variantId: variantToSelect.id,
            name: item.name,
            size: variantToSelect.size,
            quantity: 1,
            rentalPrice: item.rentalPrice, // CAPTURE CURRENT PRICE HERE
            status: 'Chưa chuẩn bị',
            source: 'extraRentals' // Default or passed context, ensure strict compliance
        });
        setSelectedItems(newMap);
    };

    const handleDecrement = (group: any) => {
        let variantIdToRemove: string | null = null;
        for (const [key, val] of selectedItems.entries()) { if (val.size === group.size && group.availableVariants.some((v: any) => v.id === key)) { variantIdToRemove = key; break; } if (val.size === group.size) { variantIdToRemove = key; } }
        if (variantIdToRemove) { const newMap = new Map(selectedItems); newMap.delete(variantIdToRemove); setSelectedItems(newMap); }
    };

    const handleNextStep = () => { if (selectedItems.size === 0) { alert('Vui lòng chọn ít nhất một sản phẩm.'); return; } if (mode === 'rent-more') { const initDates: Record<string, { pickupDate: string; usageDate: string; returnDate: string }> = {}; selectedItems.forEach((_, key) => { initDates[key] = { ...commonDates }; }); setIndividualDates(initDates); setStep(2); } else { handleFinish(); } };

    const handleFinish = () => {
        const result: SelectedItemWithDates[] = [];
        selectedItems.forEach((item, key) => {
            const dates = dateMode === 'common' ? commonDates : individualDates[key];
            // IMPORTANT: item.rentalPrice is already set during selection
            // Ensure `source` is set correctly. If it was defaulted in handleIncrement, we might need to override based on context, but typically handleIncrement sets it.
            // But let's be safe and allow caller to handle strict source assignment if needed, or default here.
            // We'll trust `item.source` is set by `handleIncrement` or initial load.
            const newItem: SelectedItemWithDates = {
                ...item,
                source: item.source || 'extraRentals', // Fallback
                rentalDates: mode === 'rent-more' ? dates : undefined
            };
            result.push(newItem);
        });
        onSave(result);
        onClose();
    };

    const handleIndividualDateChange = (variantId: string, field: string, value: string) => { setIndividualDates(prev => { const currentDates = prev[variantId] || { pickupDate: '', usageDate: '', returnDate: '' }; return { ...prev, [variantId]: { ...currentDates, [field]: value } }; }); };
    const handleQuickApplyEventDate = () => {
        if (usageContext?.eventDate) {
            // Get settings (with defaults)
            const scheduleDefaults = settings?.scheduleDefaults || {
                costumePickupDaysBefore: 2,
                costumeReturnDaysAfter: 2,
            };

            const formatDate = (date: Date): string => {
                const yyyy = date.getFullYear();
                const mm = String(date.getMonth() + 1).padStart(2, '0');
                const dd = String(date.getDate()).padStart(2, '0');
                return `${yyyy}-${mm}-${dd}`;
            };

            const eventDateObj = new Date(usageContext.eventDate);
            if (!isNaN(eventDateObj.getTime())) {
                const pickupDateObj = new Date(eventDateObj);
                pickupDateObj.setDate(eventDateObj.getDate() - scheduleDefaults.costumePickupDaysBefore);
                const returnDateObj = new Date(eventDateObj);
                returnDateObj.setDate(eventDateObj.getDate() + scheduleDefaults.costumeReturnDaysAfter);
                setCommonDates({
                    pickupDate: formatDate(pickupDateObj),
                    usageDate: usageContext.eventDate,
                    returnDate: formatDate(returnDateObj)
                });
            }
        }
    };
    const subCategoryOptions = useMemo(() => { if (category === 'Trang phục') return Object.keys(COSTUME_GROUPS); if (category === 'Phụ kiện') return ACCESSORY_ITEMS; return []; }, [category]);
    const itemTypeOptions = useMemo(() => { if (category === 'Trang phục' && subCategory && COSTUME_GROUPS[subCategory]) { return COSTUME_GROUPS[subCategory]; } return []; }, [category, subCategory]);
    const inputClass = "block w-full rounded-md border-app bg-app-card shadow-sm focus:border-[var(--color-accent-500)] focus:ring-[var(--color-accent-500)] sm:text-sm p-2 text-app-primary";

    if (!isOpen) return null;

    return (<div className="fixed inset-0 bg-black bg-opacity-60 z-[80] flex justify-center items-center p-4" onClick={onClose}>{lightboxItem && (<ImageDetailLightbox isOpen={!!lightboxItem} onClose={() => setLightboxItem(null)} imageUrl={lightboxItem.imageUrl} title={lightboxItem.name} subtitle={`Mã: ${lightboxItem.id}`} details={[{ label: 'Màu', value: lightboxItem.details.color || 'N/A' }, { label: 'Chất liệu', value: lightboxItem.details.material || 'N/A' }, { label: 'Giá thuê', value: `${lightboxItem.rentalPrice.toLocaleString('vi-VN')} đ` }]} variant="gallery" />)}<ScheduleDetailModal isOpen={scheduleModalData.isOpen} onClose={() => setScheduleModalData(prev => ({ ...prev, isOpen: false }))} title={scheduleModalData.title} itemName={scheduleModalData.itemName} usages={scheduleModalData.usages} />{unavailableModalData.isOpen && unavailableModalData.item && (<UnavailableDetailModal isOpen={unavailableModalData.isOpen} onClose={() => setUnavailableModalData({ ...unavailableModalData, isOpen: false })} item={unavailableModalData.item} size={unavailableModalData.size} variants={unavailableModalData.variants} usageContext={usageContext} blockedItemDetails={effectiveBlockedItems} />)}<div className="bg-app-card rounded-lg shadow-xl w-full max-w-6xl flex flex-col h-[90vh]" onClick={e => e.stopPropagation()}><div className="p-4 border-b border-app flex justify-between items-center"><div><h3 className="text-xl font-bold text-app-primary">{step === 1 ? 'Chọn Trang phục / Phụ kiện' : 'Cấu hình thời gian thuê'}</h3><div className="flex items-center gap-2 text-sm text-app-secondary">{usageContext?.startDate && (<span className="bg-blue-100 text-blue-800 px-2 py-0.5 rounded text-xs font-medium">Lịch: {new Date(usageContext.startDate).toLocaleDateString('vi-VN')}{usageContext.startTime && ` (${usageContext.startTime} - ${usageContext.endTime})`}{usageContext.endDate && usageContext.startDate !== usageContext.endDate && ` - ${new Date(usageContext.endDate).toLocaleDateString('vi-VN')}`}</span>)}<span>• Đã chọn: <strong>{selectedItems.size}</strong> món</span></div></div><button onClick={onClose}><XMarkIcon className="h-6 w-6 text-app-secondary" /></button></div><div className="flex-grow overflow-hidden flex flex-col">{step === 1 ? (<div className="flex flex-col h-full"><div className="p-4 border-b border-app bg-app-bg/50 grid grid-cols-1 md:grid-cols-4 gap-4"><div className="md:col-span-1 relative"><input type="text" placeholder="Tìm theo tên/mã..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} className={inputClass + " pl-8"} /><SearchIcon className="h-4 w-4 text-gray-400 absolute top-3 left-2.5" /></div><SmartSearchSelect options={[{ value: "", label: "-- Tất cả Loại --" }, ...ITEM_CATEGORIES.map(c => ({ value: c, label: c }))]} value={category} onChange={(val) => { setCategory(val); setSubCategory(''); setItemType(''); }} className={inputClass} /><SmartSearchSelect options={[{ value: "", label: "-- Tất cả Nhóm --" }, ...subCategoryOptions.map(s => ({ value: s, label: s }))]} value={subCategory} onChange={(val) => { setSubCategory(val); setItemType(''); }} className={inputClass} disabled={subCategoryOptions.length === 0} /><SmartSearchSelect options={[{ value: "", label: "-- Chi tiết --" }, ...itemTypeOptions.map(t => ({ value: t, label: t }))]} value={itemType} onChange={setItemType} className={inputClass} disabled={itemTypeOptions.length === 0} /></div><div className="flex-grow overflow-y-auto p-4 bg-gray-50 dark:bg-gray-900"><div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">{filteredItems.map(item => { const sizeGroups: any[] = getItemSizeGroups(item); return (<div key={item.id} className="bg-app-card border border-app rounded-lg overflow-hidden flex flex-col shadow-sm hover:shadow-md transition-shadow"><div className="flex flex-row sm:flex-col h-32 sm:h-auto group cursor-pointer" onClick={() => setLightboxItem(item)}><div className="w-1/3 sm:w-full relative h-full sm:h-40 bg-gray-200"><img src={item.imageUrl} alt={item.name} className="w-full h-full object-cover" /><div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors flex items-center justify-center"><span className="opacity-0 group-hover:opacity-100 text-white bg-black/50 px-2 py-1 rounded text-xs font-bold transition-opacity">Xem chi tiết</span></div><div className="absolute bottom-0 left-0 right-0 bg-black/50 p-1 text-white text-xs truncate px-2 hidden sm:block">{item.name}</div></div><div className="p-3 w-2/3 sm:w-full flex flex-col justify-between"><div><div className="font-bold text-sm text-app-primary line-clamp-2 sm:hidden">{item.name}</div><div className="flex justify-between items-center mb-2 mt-1"><span className="text-xs font-mono text-gray-500">{item.id}</span><span className="text-xs font-bold text-green-600">{item.rentalPrice.toLocaleString()}đ</span></div></div></div></div><div className="p-3 border-t border-app bg-app-bg/30 flex-grow"><div className="space-y-2">{sizeGroups.map(group => { const isFullySelected = group.selectedCount >= group.availableCount; const isNoneAvailable = group.availableCount === 0; const canAdd = !isFullySelected && !isNoneAvailable; const canRemove = group.selectedCount > 0; const hasFutureUsage = group.usages.length > 0; const showDetailButton = group.availableCount < group.totalCount || group.totalCount === 0; const isTight = group.hasTightSchedule; const isBlocked = group.hasBlocked; return (<div key={group.size} className={`bg-white dark:bg-gray-800 p-1.5 rounded border border-gray-200 dark:border-gray-700 ${isTight ? 'ring-1 ring-yellow-400' : ''} ${isBlocked ? 'opacity-80 bg-purple-50 dark:bg-purple-900/10' : ''}`}><div className="flex items-center justify-between mb-1"><div className="flex flex-col"><span className="font-bold text-sm text-gray-700 dark:text-gray-300">Size {group.size}</span><div className="flex items-center gap-1"><span className={`text-[10px] ${isNoneAvailable ? 'text-red-500' : (isTight ? 'text-yellow-600 font-bold' : 'text-green-600')}`}>{isTight ? 'Sát lịch: ' : 'Sẵn: '}{group.availableCount - group.selectedCount}/{group.totalCount}</span>{showDetailButton && (<button onClick={(e) => { e.stopPropagation(); setUnavailableModalData({ isOpen: true, item: item, size: group.size, variants: group.allVariants }); }} className="text-[10px] text-blue-500 underline ml-1 hover:text-blue-700" title="Xem lý do">(Chi tiết)</button>)}</div>{isBlocked && <span className="text-[9px] text-purple-600 font-bold block mt-0.5">Đã chọn ở mục khác</span>}</div><div className="flex items-center border rounded-md overflow-hidden"><button onClick={(e) => { e.stopPropagation(); handleDecrement(group); }} className={`px-2 py-1 bg-gray-100 hover:bg-gray-200 text-gray-600 transition-colors ${!canRemove ? 'opacity-30 cursor-default' : ''}`} disabled={!canRemove}>-</button><div className="px-2 py-1 text-sm font-bold min-w-[24px] text-center bg-white dark:bg-gray-700">{group.selectedCount}</div><button onClick={(e) => { e.stopPropagation(); handleIncrement(item, group); }} className={`px-2 py-1 bg-gray-100 hover:bg-gray-200 text-gray-600 transition-colors ${!canAdd ? 'opacity-30 cursor-default' : ''}`} disabled={!canAdd}>+</button></div></div>{hasFutureUsage && (<div className="mt-1 pt-1 border-t border-dashed border-gray-200"><button onClick={(e) => { e.stopPropagation(); setScheduleModalData({ isOpen: true, title: `Lịch sử dụng - Size ${group.size}`, itemName: item.name, usages: group.usages }); }} className="text-[10px] font-medium text-blue-600 hover:underline flex items-center gap-1">📅 Sắp tới: {group.usages.length} lượt</button></div>)}</div>) })} {sizeGroups.length === 0 && <p className="text-xs text-center text-gray-400 italic">Không có sẵn size nào.</p>}</div></div></div>); })}{filteredItems.length === 0 && <div className="col-span-full text-center py-10 text-gray-500">Không tìm thấy sản phẩm phù hợp.</div>}</div></div></div>) : (<div className="p-6 overflow-y-auto flex-grow"><div className="flex space-x-6 mb-6 border-b border-app pb-4"><label className="flex items-center space-x-2 cursor-pointer"><input type="radio" checked={dateMode === 'common'} onChange={() => setDateMode('common')} className="h-4 w-4 text-[var(--color-accent-600)]" /><span className="font-medium text-app-primary">Áp dụng lịch chung (Nhanh)</span></label><label className="flex items-center space-x-2 cursor-pointer"><input type="radio" checked={dateMode === 'individual'} onChange={() => setDateMode('individual')} className="h-4 w-4 text-[var(--color-accent-600)]" /><span className="font-medium text-app-primary">Nhập lịch riêng từng món</span></label></div>{dateMode === 'common' ? (<div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-md border border-blue-200 dark:border-blue-800 grid grid-cols-1 md:grid-cols-3 gap-6 relative">{usageContext?.eventDate && (<button type="button" onClick={handleQuickApplyEventDate} className="absolute top-2 right-2 text-xs font-bold text-blue-600 bg-white border border-blue-300 hover:bg-blue-100 px-3 py-1 rounded shadow-sm flex items-center gap-1" title="Tự động điền ngày lấy/trả theo lịch chung"><CalendarDaysIcon className="h-3 w-3" /> Áp dụng lịch Ngày tổ chức ({new Date(usageContext.eventDate).toLocaleDateString('vi-VN')})</button>)}<div><label className="block text-sm font-medium text-app-secondary mb-1">Ngày lấy đồ</label><input type="date" value={commonDates.pickupDate} onChange={e => setCommonDates({ ...commonDates, pickupDate: e.target.value })} className={inputClass} /></div><div><label className="block text-sm font-medium text-app-secondary mb-1">Ngày sử dụng</label><input type="date" value={commonDates.usageDate} onChange={e => setCommonDates({ ...commonDates, usageDate: e.target.value })} className={inputClass} /></div><div><label className="block text-sm font-medium text-app-secondary mb-1">Ngày trả đồ</label><input type="date" value={commonDates.returnDate} onChange={e => setCommonDates({ ...commonDates, returnDate: e.target.value })} className={inputClass} /></div><div className="md:col-span-3 text-xs text-gray-500 italic">* Lịch này sẽ áp dụng cho tất cả {selectedItems.size} sản phẩm đã chọn.</div></div>) : (<div className="space-y-4">{Array.from(selectedItems.values()).map((item: SelectedItemCostume) => { const dates = individualDates[item.variantId] || { pickupDate: '', usageDate: '', returnDate: '' }; return (<div key={item.variantId} className="p-3 bg-app-bg rounded-md border border-app"><div className="mb-2 font-semibold text-sm flex justify-between text-app-primary"><span>{item.name} (Size: {item.size})</span><span className="text-xs text-app-secondary">SL: {item.quantity}</span></div><div className="grid grid-cols-1 sm:grid-cols-3 gap-3"><div><label className="block text-xs text-gray-500">Lấy</label><input type="date" value={dates.pickupDate} onChange={e => handleIndividualDateChange(item.variantId, 'pickupDate', e.target.value)} className={inputClass} /></div><div><label className="block text-xs text-gray-500">Dùng</label><input type="date" value={dates.usageDate} onChange={e => handleIndividualDateChange(item.variantId, 'usageDate', e.target.value)} className={inputClass} /></div><div><label className="block text-xs text-gray-500">Trả</label><input type="date" value={dates.returnDate} onChange={e => handleIndividualDateChange(item.variantId, 'returnDate', e.target.value)} className={inputClass} /></div></div></div>); })}</div>)}</div>)}</div><div className="p-4 border-t border-app flex justify-between items-center bg-app-bg/50"><div className="text-sm">{step === 2 && <button onClick={() => setStep(1)} className="text-blue-600 hover:underline">&larr; Quay lại chọn đồ</button>}</div><div className="flex gap-3"><button onClick={onClose} className="px-6 py-2 rounded-lg text-sm font-medium bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600">Hủy</button>{step === 1 ? (<button onClick={handleNextStep} className="px-6 py-2 rounded-lg text-sm font-medium text-white bg-[var(--color-accent-600)] hover:bg-[var(--color-accent-700)]">{mode === 'rent-more' ? 'Tiếp tục (Chọn ngày)' : 'Xác nhận chọn'}</button>) : (<button onClick={handleFinish} className="px-6 py-2 rounded-lg text-sm font-medium text-white bg-green-600 hover:bg-green-700">Hoàn tất</button>)}</div></div></div></div>);
};

export default CostumeSelectionModal;
