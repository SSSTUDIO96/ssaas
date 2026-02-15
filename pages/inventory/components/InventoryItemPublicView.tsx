
import React, { useMemo, useState, useEffect, useRef } from 'react';
import { useInventory, useContracts, useSettings } from '../../../contexts/AppContext';
import { ArchiveBoxIcon, LinkIcon, XMarkIcon, ChevronDownIcon, ChevronUpIcon, UserGroupIcon, PlusIcon, ClockIcon, TrashIcon, ExclamationTriangleIcon } from '../../contracts/components/shared/Icons';
import { getVietnamTimeLogString } from '../../../utils/dateUtils';
import { useAuth } from '../../../contexts/AuthContext';
import ImageDetailLightbox from '../../../components/ImageDetailLightbox';
import { Contract, InventoryItem, InventoryItemStatus, UsageRecord, CostumeReturnPayload, SelectedItemCostume, CostumeGroupStatus, InventoryItemVariant } from '../../../types';
import Login from '../../auth/Login';
import { UsageDetailListModal } from './UsageDetailListModal';
import { getContractSuffix, formatContractDisplayId } from '../../../utils/textUtils';
import { calculateContractTotals } from '../../../utils/financialUtils';

// --- IMPORTED SUB-COMPONENTS ---
import AddToContractModal from './public/AddToContractModal';
import StaffActionPanel from './public/StaffActionPanel';
import UsageStatsSection from './public/UsageStatsSection';
import DiscardItemModal from './public/DiscardItemModal'; // NEW IMPORT

// --- IMPORT WORKFLOW MODALS ---
import PreparationModal from '../../contracts/components/display/PreparationModal';
import PickupModal from '../../contracts/components/display/PickupModal';
import CostumeReturnModal from '../../contracts/components/return/CostumeReturnModal';

interface InventoryItemPublicViewProps {
    itemCode: string;
    onBack?: () => void;
}

// --- NEW COMPONENT: Discarded Item Alert ---
const DiscardedItemAlert: React.FC<{
    item: InventoryItem;
    variant: InventoryItemVariant;
    usageCount: number;
    onBack: () => void;
}> = ({ item, variant, usageCount, onBack }) => {
    return (
        <div className="min-h-screen flex items-center justify-center p-6 bg-red-50 dark:bg-red-900/10">
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl max-w-md w-full border-2 border-red-500 overflow-hidden relative">
                <div className="bg-red-500 p-4 text-white text-center">
                    <TrashIcon className="w-16 h-16 mx-auto mb-2 opacity-80" />
                    <h2 className="text-2xl font-black uppercase tracking-wider">Sản phẩm đã Hủy Bỏ</h2>
                    <p className="text-sm opacity-90 font-medium">Ngừng cung cấp dịch vụ</p>
                </div>

                <div className="p-6 space-y-6">
                    <div className="text-center">
                        <h3 className="text-xl font-bold text-gray-800 dark:text-white mb-1">{item.name}</h3>
                        <p className="text-sm text-gray-500 font-mono">{variant.id}</p>
                        <span className="inline-block mt-2 px-3 py-1 bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 font-bold rounded text-xs">
                            Size: {variant.size || 'FS'}
                        </span>
                    </div>

                    <div className="bg-red-50 dark:bg-red-900/20 p-4 rounded-lg border border-red-100 dark:border-red-800/50">
                        <div className="flex items-center gap-3 mb-2">
                            <ExclamationTriangleIcon className="h-6 w-6 text-red-600" />
                            <span className="font-bold text-red-700 dark:text-red-300 uppercase text-xs">Lý do loại bỏ</span>
                        </div>
                        <p className="text-sm text-gray-700 dark:text-gray-300 italic">
                            {variant.status.includes(':') ? variant.status.split(':')[1] : (variant.status === 'Loại bỏ' ? 'Đã thanh lý hoặc hư hỏng nặng' : variant.status)}
                        </p>
                    </div>

                    <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                        <span className="text-sm font-medium text-gray-500">Tổng lượt đã sử dụng</span>
                        <span className="text-2xl font-black text-gray-800 dark:text-white">{usageCount}</span>
                    </div>
                </div>

                <div className="p-4 border-t border-gray-100 dark:border-gray-700 text-center">
                    <button
                        onClick={onBack}
                        className="w-full py-3 bg-gray-800 hover:bg-gray-900 text-white font-bold rounded-lg transition-transform active:scale-95"
                    >
                        Quay lại
                    </button>
                </div>
            </div>
        </div>
    );
};

import { API_BASE_URL } from '../../../services/api';

const InventoryItemPublicView: React.FC<InventoryItemPublicViewProps> = ({ itemCode, onBack }) => {
    const { inventoryItems, handleSaveInventoryItem, isLoading: inventoryLoading } = useInventory();
    const { contracts, updateContract, handleCostumeReturn } = useContracts();
    const { surchargeRates } = useSettings();
    const { user, isAuthenticated, checkPermission } = useAuth();

    // Direct-fetch state: loads single item instantly via public API (no auth needed)
    const [directItem, setDirectItem] = useState<InventoryItem | null>(null);
    const [directLoading, setDirectLoading] = useState(true);

    // Hydrate Prisma record: { id, data: {...} } → { id, ...data }
    const hydrateRecord = (record: any): InventoryItem | null => {
        if (!record) return null;
        if (record.data && typeof record.data === 'object' && !Array.isArray(record.data)) {
            const { data, tenantId, ...rest } = record;
            return { ...data, ...rest } as InventoryItem;
        }
        return record as InventoryItem;
    };

    // Fetch single item directly on mount — instant, no auth required
    useEffect(() => {
        if (!itemCode) { setDirectLoading(false); return; }
        const token = localStorage.getItem('auth_token');
        // For authenticated users, context will load — skip direct fetch
        if (token) { setDirectLoading(false); return; }

        fetch(`${API_BASE_URL}/public/inventory/${encodeURIComponent(itemCode)}`)
            .then(res => res.ok ? res.json() : null)
            .then(data => {
                if (data) setDirectItem(hydrateRecord(data));
            })
            .catch(() => { })
            .finally(() => setDirectLoading(false));
    }, [itemCode]);

    // States
    const [isLightboxOpen, setIsLightboxOpen] = useState(false);
    const [isAddToContractOpen, setIsAddToContractOpen] = useState(false);
    const [isDetailsExpanded, setIsDetailsExpanded] = useState(true);
    const [showLoginModal, setShowLoginModal] = useState(false);
    const [showUsageModal, setShowUsageModal] = useState(false);
    const [isDiscardModalOpen, setIsDiscardModalOpen] = useState(false); // NEW STATE

    // Edit States
    const [isEditing, setIsEditing] = useState(false);
    const [editLocation, setEditLocation] = useState('');
    const [editStatus, setEditStatus] = useState('Sẵn sàng');
    const [editPrice, setEditPrice] = useState('');
    const [targetVariantId, setTargetVariantId] = useState('');

    // --- WORKFLOW MODAL STATES ---
    const [activeAction, setActiveAction] = useState<{
        type: 'prepare' | 'pickup' | 'return';
        contract: Contract;
        dayKey: 'engagementDay' | 'weddingDay' | 'shootDay';
        targetVariantId?: string;
    } | null>(null);

    const isDirector = checkPermission(undefined, ['Giám Đốc', 'Phó giám đốc', 'Leader']);

    // --- PERMISSION CHECK ---
    const canManageInventory = useMemo(() => {
        if (!isAuthenticated || !user) return false;
        return isDirector || user.team === 'Lễ Tân' || user.team === 'Sale';
    }, [isAuthenticated, user, isDirector]);

    const item = useMemo(() => {
        // Priority 1: Direct-fetched item (instant, for guest users)
        if (directItem) return directItem;

        // Priority 2: Context items (for authenticated users)
        // 1. Check Item ID
        let found = inventoryItems.find(i => i.id === itemCode);
        if (found) return found;

        // 2. Check Variant ID
        found = inventoryItems.find(i => i.variants.some(v => v.id === itemCode));
        if (found) return found;

        // 3. Check Piece ID (New!)
        found = inventoryItems.find(i => i.variants.some(v => v.pieces?.some(p => p.id === itemCode)));
        return found;
    }, [directItem, inventoryItems, itemCode]);

    const specificVariant = useMemo(() => {
        if (!item) return null;
        if (item.id === itemCode) return item.variants[0];

        // 1. Exact Variant Match
        let variant = item.variants.find(v => v.id === itemCode);
        if (variant) return variant;

        // 2. Piece Match
        for (const v of item.variants) {
            const piece = v.pieces?.find(p => p.id === itemCode);
            if (piece) {
                // Return a combined object that looks like a variant but has piece specific data
                // Cast to any to avoid strict type checks if InventoryItemVariant structure is rigid, 
                // but generally it fits if we keep all variant props.
                return {
                    ...v,
                    id: piece.id,       // Use Piece ID
                    status: piece.status, // Use Piece Status
                    location: piece.location, // Use Piece Location
                    originalVariantId: v.id // Optional: keep track of parent variant ID if needed
                } as InventoryItemVariant;
            }
        }

        return item.variants.find(v => v.id === itemCode) || item.variants[0];
    }, [item, itemCode]);

    // Find last update info
    const lastUpdateInfo = useMemo(() => {
        if (!item || !item.editHistory || item.editHistory.length === 0) return null;
        const relevantEdits = item.editHistory.filter(h =>
            h.field === 'Cập nhật kho (QR)' || h.field === 'Vị trí' || h.field === 'Trạng thái' ||
            h.field.includes('Chuẩn bị') || h.field.includes('Khách lấy') || h.field.includes('Trả đồ') || h.field.includes('Thu đồ') || h.field === 'Nhập kho' || h.field.includes('Báo Mất')
        );
        if (relevantEdits.length === 0) return null;
        const lastEdit = relevantEdits.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())[0];
        return {
            user: lastEdit.user,
            time: new Date(lastEdit.date).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' })
        };
    }, [item]);

    // Sync edit state
    useEffect(() => {
        if (specificVariant) {
            setEditLocation(specificVariant.location);
            setEditStatus(specificVariant.status);
            setTargetVariantId(specificVariant.id);
        }
        if (item) {
            setEditPrice(String(item.rentalPrice));
        }
    }, [specificVariant, item]);

    useEffect(() => {
        if (isAuthenticated) {
            setShowLoginModal(false);
        }
    }, [isAuthenticated]);

    // --- RELATED CONTRACTS (NEAREST & ACTIVE) ---
    const activeContractUsages = useMemo(() => {
        if (!item || !isAuthenticated) return [];
        const allUsages: {
            contract: Contract,
            dayKey: 'engagementDay' | 'weddingDay' | 'shootDay',
            dayLabel: string,
            date: Date
        }[] = [];

        contracts.forEach(c => {
            if (c.status === 'Đã hủy' || c.status === 'Hoàn thành') return;
            const mainItem = c.items.find(i => i.type === 'Gói Combo');
            if (!mainItem) return;

            // Helper to check if item is in list AND NOT RETURNED
            const checkActiveList = (list: any[]) => list?.some(i => i.inventoryItemId === item.id && i.status !== 'Đã trả');

            // 1. Check Studio Shoot
            if (mainItem.shootDayInfo?.concepts) {
                let hasInShoot = false;
                mainItem.shootDayInfo.concepts.forEach(concept => {
                    if (concept.costumes) {
                        Object.values(concept.costumes).forEach((roleCostumes: any) => {
                            if (roleCostumes.items && checkActiveList(roleCostumes.items)) {
                                hasInShoot = true;
                            }
                        });
                    }
                });

                if (hasInShoot && mainItem.shootDayInfo.date) {
                    allUsages.push({
                        contract: c,
                        dayKey: 'shootDay',
                        dayLabel: 'Chụp Studio',
                        date: new Date(mainItem.shootDayInfo.date)
                    });
                }
            }

            // 2. Check Event Days
            if (mainItem.studioWeddingDetails) {
                const { engagementDay, weddingDay } = mainItem.studioWeddingDetails;

                // Engagement
                if (engagementDay.date && (
                    checkActiveList(engagementDay.costumes.bride?.items) ||
                    checkActiveList(engagementDay.costumes.groom?.items) ||
                    checkActiveList(engagementDay.costumes.bridesmaids?.items) ||
                    checkActiveList(engagementDay.costumes.groomsmen?.items) ||
                    checkActiveList(engagementDay.costumes.extraRentals)
                )) {
                    allUsages.push({
                        contract: c,
                        dayKey: 'engagementDay',
                        dayLabel: 'Ngày Ăn Hỏi',
                        date: new Date(engagementDay.date)
                    });
                }

                // Wedding
                if (weddingDay.date && (
                    checkActiveList(weddingDay.costumes.bride?.items) ||
                    checkActiveList(weddingDay.costumes.groom?.items) ||
                    checkActiveList(weddingDay.costumes.bridesmaids?.items) ||
                    checkActiveList(weddingDay.costumes.groomsmen?.items) ||
                    checkActiveList(weddingDay.costumes.extraRentals)
                )) {
                    allUsages.push({
                        contract: c,
                        dayKey: 'weddingDay',
                        dayLabel: 'Ngày Cưới',
                        date: new Date(weddingDay.date)
                    });
                }
            }
        });

        // SORT & FILTER: Get the ONE nearest schedule
        if (allUsages.length === 0) return [];

        const now = new Date();
        now.setHours(0, 0, 0, 0);

        // Sort by absolute difference from now
        allUsages.sort((a, b) => {
            const diffA = Math.abs(a.date.getTime() - now.getTime());
            const diffB = Math.abs(b.date.getTime() - now.getTime());
            return diffA - diffB;
        });

        // Return only the nearest ONE
        return [allUsages[0]];

    }, [item, isAuthenticated, contracts]);


    // --- WORKFLOW HANDLERS ---
    const handleContractAction = (contract: Contract, dayKey: 'engagementDay' | 'weddingDay' | 'shootDay', action: 'prepare' | 'pickup' | 'return') => {
        if (!canManageInventory) return;
        setActiveAction({ type: action, contract, dayKey, targetVariantId: specificVariant?.id });
    };

    const handleCloseWorkflowModal = () => { setActiveAction(null); };

    const getFilteredContractDayItems = (contract: Contract, dayKey: 'engagementDay' | 'weddingDay' | 'shootDay', targetVariantId?: string) => {
        const mainItem = contract.items.find(i => i.type === 'Gói Combo');
        let allItems: any[] = [];

        if (dayKey === 'shootDay') {
            // Flatten items from all concepts/roles in Shoot Day
            mainItem?.shootDayInfo?.concepts.forEach(concept => {
                if (concept.costumes) {
                    Object.values(concept.costumes).forEach((roleGroup: any) => {
                        if (roleGroup.items) allItems.push(...roleGroup.items);
                    });
                }
            });
        } else {
            const day = mainItem?.studioWeddingDetails?.[dayKey];
            if (day) {
                allItems = [
                    ...(day.costumes.bride?.items || []),
                    ...(day.costumes.groom?.items || []),
                    ...(day.costumes.bridesmaids?.items || []),
                    ...(day.costumes.groomsmen?.items || []),
                    ...(day.costumes.extraRentals || [])
                ];
            }
        }

        if (targetVariantId) return allItems.filter(i => i.variantId === targetVariantId);
        return allItems.filter(i => i.inventoryItemId === item?.id);
    };

    // --- WORKFLOW ACTIONS (Simplified wrapper to call hooks) ---
    const handleConfirmPreparation = (itemsToPrepare: SelectedItemCostume[], loc: string, note: string) => {
        if (!activeAction) return;
        const { contract, dayKey } = activeAction;
        const updatedContract = JSON.parse(JSON.stringify(contract));
        const mainItem = updatedContract.items.find((i: any) => i.type === 'Gói Combo');

        itemsToPrepare.forEach(item => {
            const invItem = inventoryItems.find(i => i.id === item.inventoryItemId);
            if (invItem) {
                const newVariants = invItem.variants.map(v => {
                    if (v.id === item.variantId) {
                        return { ...v, status: 'Chờ lấy' as const, location: loc };
                    }
                    return v;
                });
                handleSaveInventoryItem({ ...invItem, variants: newVariants });
            }
        });

        if (dayKey === 'shootDay') {
            mainItem.shootDayInfo?.concepts.forEach((concept: any) => {
                if (concept.costumes) {
                    Object.values(concept.costumes).forEach((group: any) => {
                        group.items?.forEach((contractItem: any) => {
                            if (itemsToPrepare.some(p => p.variantId === contractItem.variantId)) {
                                contractItem.status = 'Đã chuẩn bị';
                            }
                        });
                    });
                }
            });
        } else {
            const currentDay = mainItem.studioWeddingDetails[dayKey];
            const groups = ['bride', 'groom', 'groomsmen', 'bridesmaids', 'extraRentals'];
            groups.forEach(groupKey => {
                let targetList = groupKey === 'extraRentals' ? currentDay.costumes.extraRentals : (currentDay.costumes as any)[groupKey]?.items;
                if (targetList) {
                    targetList.forEach((contractItem: any) => {
                        if (itemsToPrepare.some(p => p.variantId === contractItem.variantId)) { contractItem.status = 'Đã chuẩn bị'; }
                    });
                }
            });
        }

        updatedContract.editHistory.push({ date: getVietnamTimeLogString(), user: user?.name || 'Staff', team: user?.team || 'System', field: `Chuẩn bị đồ (QR - ${dayKey})`, oldValue: '...', newValue: `Đã soạn ${itemsToPrepare.length} món vào ${loc}` });
        updateContract(updatedContract);
        handleCloseWorkflowModal();
        alert('Đã cập nhật trạng thái "Đã chuẩn bị" và vị trí mới!');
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

        if (dayKey === 'shootDay') {
            mainItem.shootDayInfo?.concepts.forEach((concept: any) => {
                if (concept.costumes) {
                    Object.values(concept.costumes).forEach((group: any) => {
                        group.items?.forEach((contractItem: any) => {
                            if (itemsToPickup.some(p => p.variantId === contractItem.variantId)) {
                                contractItem.status = 'Đã lấy';
                            }
                        });
                    });
                }
            });
        } else {
            const currentDay = mainItem.studioWeddingDetails[dayKey];
            const groups = ['bride', 'groom', 'groomsmen', 'bridesmaids', 'extraRentals'];
            groups.forEach(groupKey => {
                let targetList = groupKey === 'extraRentals' ? currentDay.costumes.extraRentals : (currentDay.costumes as any)[groupKey]?.items;
                if (targetList) {
                    targetList.forEach((contractItem: any) => { if (itemsToPickup.some(p => p.variantId === contractItem.variantId)) { contractItem.status = 'Đã lấy'; } });
                }
            });
        }

        updatedContract.editHistory.push({ date: getVietnamTimeLogString(), user: user?.name || 'Staff', team: user?.team || 'System', field: `Khách lấy đồ (QR - ${dayKey})`, oldValue: '...', newValue: `Đã giao ${itemsToPickup.length} món` });
        updateContract(updatedContract);
        handleCloseWorkflowModal();
        alert('Đã cập nhật trạng thái "Khách đã lấy"!');
    };

    const handleConfirmReturn = (payload: CostumeReturnPayload) => {
        if (!activeAction) return;

        // --- STUDIO SHOOT SPECIAL LOGIC ---
        if (activeAction.dayKey === 'shootDay') {
            const updatedContract = JSON.parse(JSON.stringify(activeAction.contract));
            const mainItem = updatedContract.items.find((i: any) => i.type === 'Gói Combo');
            const now = getVietnamTimeLogString();

            // 1. Mark items as 'Đã trả'
            let allItemsCount = 0;
            let returnedItemsCount = 0;
            let thisBatchCount = 0;

            payload.decisions.forEach(d => {
                thisBatchCount++;
                mainItem.shootDayInfo?.concepts.forEach((concept: any) => {
                    if (concept.costumes) {
                        Object.values(concept.costumes).forEach((group: any) => {
                            group.items?.forEach((item: any) => {
                                if (item.variantId === d.variantId) {
                                    item.status = 'Đã trả';

                                    // Also update inventory status back to 'Sẵn sàng'
                                    const invItem = inventoryItems.find(i => i.id === item.inventoryItemId);
                                    if (invItem) {
                                        const newLocation = d.decisionData.newLocation || invItem.variants.find(v => v.id === item.variantId)?.originalLocation || 'Kho Xử Lý';
                                        const newVariants = invItem.variants.map(v => v.id === item.variantId ? { ...v, status: 'Sẵn sàng' as const, location: newLocation } : v);
                                        handleSaveInventoryItem({ ...invItem, variants: newVariants });
                                    }
                                }
                            });
                        });
                    }
                });
            });

            // 2. Check if ALL items in Shoot Day are returned
            mainItem.shootDayInfo?.concepts.forEach((concept: any) => {
                if (concept.costumes) {
                    Object.values(concept.costumes).forEach((group: any) => {
                        group.items?.forEach((item: any) => {
                            allItemsCount++;
                            if (item.status === 'Đã trả') returnedItemsCount++;
                        });
                    });
                }
            });

            // 3. Auto-complete Reception task if all done
            if (allItemsCount > 0 && returnedItemsCount === allItemsCount) {
                if (!mainItem.shootDayInfo.completionStatus) mainItem.shootDayInfo.completionStatus = {};
                mainItem.shootDayInfo.completionStatus.Reception = true;
                if (!mainItem.shootDayInfo.completionStatus.completedAt) mainItem.shootDayInfo.completionStatus.completedAt = {};
                if (!mainItem.shootDayInfo.completionStatus.completedBy) mainItem.shootDayInfo.completionStatus.completedBy = {};

                mainItem.shootDayInfo.completionStatus.completedAt['Reception'] = now;
                mainItem.shootDayInfo.completionStatus.completedBy['Reception'] = 'Auto (Thu đồ)';

                updatedContract.editHistory.push({
                    date: now, user: 'System', team: 'System',
                    field: 'Tự động hoàn thành',
                    oldValue: 'Reception: Pending',
                    newValue: 'Reception: Done (Đã thu đủ đồ)'
                });
            }

            updatedContract.editHistory.push({ date: now, user: user?.name, team: user?.team, field: 'Thu đồ (Shoot)', oldValue: '...', newValue: `Đã thu ${thisBatchCount} món` });
            updateContract(updatedContract);
            alert(allItemsCount > 0 && returnedItemsCount === allItemsCount ? 'Đã thu đồ xong! Buổi chụp đã hoàn tất phần Lễ tân.' : 'Đã cập nhật trạng thái "Đã trả"!');

        } else {
            // Event Days
            const updatedContract = handleCostumeReturn(activeAction.contract.id, activeAction.dayKey as any, payload, user);
            if (updatedContract) alert('Đã xử lý trả đồ thành công!');
        }
        handleCloseWorkflowModal();
    };

    // --- MANUAL EDIT HANDLERS ---
    const handleSaveInventoryChanges = () => {
        if (!item || !specificVariant) return;
        const newStatus = editStatus as InventoryItemStatus;
        const logEntry = { date: new Date().toISOString(), user: user?.name || 'Staff', team: user?.team || 'System', field: 'Cập nhật kho (QR)', oldValue: `${specificVariant.status} at ${specificVariant.location}`, newValue: `${newStatus} at ${editLocation}` };
        const updatedVariants = item.variants.map(v => { if (v.id === targetVariantId) { return { ...v, location: editLocation, status: newStatus }; } return v; });
        const updatedItem = { ...item, variants: updatedVariants, rentalPrice: isDirector ? Number(editPrice) : item.rentalPrice, editHistory: [...(item.editHistory || []), logEntry] };
        handleSaveInventoryItem(updatedItem); setIsEditing(false); alert('Cập nhật thông tin thành công!');
    };

    const handleReportIssue = (type: 'broken' | 'lost') => {
        if (!item || !specificVariant) return;
        const note = prompt(`Nhập ghi chú (VD: ${type === 'broken' ? 'Rách gấu, Cần giặt...' : 'Khách làm mất, không tìm thấy...'}):`);
        if (note === null) return;

        const newStatus: InventoryItemStatus = type === 'broken' ? 'Bảo trì' : 'Loại bỏ';
        const logEntry = { date: new Date().toISOString(), user: user?.name || 'Staff', team: user?.team || 'System', field: `Báo ${type === 'broken' ? 'Hỏng' : 'Mất'} (QR)`, oldValue: specificVariant.status, newValue: `${newStatus}: ${note}` };
        const updatedVariants = item.variants.map(v => v.id === specificVariant.id ? { ...v, status: newStatus } : v);
        const updatedItem = { ...item, variants: updatedVariants, editHistory: [...(item.editHistory || []), logEntry] };
        handleSaveInventoryItem(updatedItem);
        alert(`Đã báo ${type === 'broken' ? 'Hỏng' : 'Mất'} thành công.`);
    };

    // --- NEW: HANDLE DISCARD (DELETE/REMOVE TO LOST LIST) ---
    const handleDiscardItem = () => {
        if (!item || !specificVariant) return;
        setIsDiscardModalOpen(true);
    };

    const handleConfirmDiscard = (reason: string, note: string) => {
        if (!item || !specificVariant) return;

        const logEntry = {
            date: new Date().toISOString(),
            user: user?.name || 'Staff',
            team: user?.team || 'System',
            field: 'Báo Mất/Hủy (QR - Loại bỏ)',
            oldValue: specificVariant.status,
            newValue: `Loại bỏ: ${reason}`
        };

        const updatedVariants = item.variants.map(v =>
            v.id === specificVariant.id ? { ...v, status: 'Loại bỏ' as const } : v
        );

        const updatedItem = {
            ...item,
            variants: updatedVariants,
            editHistory: [...(item.editHistory || []), logEntry]
        };

        handleSaveInventoryItem(updatedItem);
        setIsDiscardModalOpen(false);
        alert(`Đã chuyển sản phẩm sang danh sách "Loại bỏ/Mất".\nNguyên nhân: ${reason}`);
    };

    // --- HANDLE CANCEL BOOKING (Remove costume from contract) ---
    const handleCancelBooking = (contract: Contract, dayKey: 'engagementDay' | 'weddingDay' | 'shootDay') => {
        if (!item || !specificVariant) return;

        if (!confirm(`Bạn có chắc chắn muốn HỦY đặt trang phục "${item.name}" (${specificVariant.size || 'FS'}) khỏi hợp đồng ${formatContractDisplayId(contract, contract.id)}?\n\nThao tác này sẽ:\n- Xóa trang phục này khỏi ngày ${dayKey === 'engagementDay' ? 'Ăn hỏi' : 'Cưới'}\n- Cập nhật lại tài chính hợp đồng\n- Trạng thái sản phẩm sẽ về "Sẵn sàng"`)) {
            return;
        }

        const updatedContract = JSON.parse(JSON.stringify(contract));
        const mainItem = updatedContract.items.find((i: any) => i.type === 'Gói Combo');
        if (!mainItem?.studioWeddingDetails?.[dayKey]) return;

        const targetDay = mainItem.studioWeddingDetails[dayKey];
        const costumeGroups = ['bride', 'groom', 'bridesmaids', 'groomsmen'];
        let removed = false;

        // Remove from costume groups
        for (const group of costumeGroups) {
            if (targetDay.costumes[group]?.items) {
                const idx = targetDay.costumes[group].items.findIndex((c: SelectedItemCostume) =>
                    c.variantId === specificVariant.id || c.inventoryItemId === item.id
                );
                if (idx !== -1) {
                    targetDay.costumes[group].items.splice(idx, 1);
                    removed = true;
                    break;
                }
            }
        }

        // Remove from extraRentals
        if (!removed && targetDay.costumes.extraRentals) {
            const idx = targetDay.costumes.extraRentals.findIndex((c: SelectedItemCostume) =>
                c.variantId === specificVariant.id || c.inventoryItemId === item.id
            );
            if (idx !== -1) {
                targetDay.costumes.extraRentals.splice(idx, 1);
                removed = true;
            }
        }

        if (!removed) {
            alert('Không tìm thấy trang phục này trong hợp đồng.');
            return;
        }

        // Remove from usage history
        const updatedItem = JSON.parse(JSON.stringify(item));
        updatedItem.usageHistory.future = updatedItem.usageHistory.future.filter(
            (u: UsageRecord) => !(u.contractId === contract.id && u.variantId === specificVariant.id)
        );

        // Update variant status to 'Sẵn sàng'
        updatedItem.variants = updatedItem.variants.map((v: InventoryItemVariant) =>
            v.id === specificVariant.id ? { ...v, status: 'Sẵn sàng' as InventoryItemStatus } : v
        );

        // Add edit history
        updatedItem.editHistory = updatedItem.editHistory || [];
        updatedItem.editHistory.push({
            date: new Date().toISOString(),
            user: user?.name || 'Staff',
            team: user?.team || 'System',
            field: 'Hủy đặt (QR)',
            oldValue: `Hợp đồng ${formatContractDisplayId(contract, contract.id)}`,
            newValue: 'Sẵn sàng'
        });

        // Recalculate contract financials
        const { totalAmount, totalDiscount, finalAmount } = calculateContractTotals(updatedContract.items, surchargeRates);
        updatedContract.totalAmount = totalAmount;
        updatedContract.totalDiscount = totalDiscount;
        updatedContract.finalAmount = finalAmount;

        // Add contract edit history
        updatedContract.editHistory = updatedContract.editHistory || [];
        updatedContract.editHistory.push({
            date: new Date().toISOString(),
            user: user?.name || 'Staff',
            team: user?.team || 'System',
            field: `Hủy trang phục (${dayKey === 'engagementDay' ? 'Ăn hỏi' : 'Cưới'})`,
            oldValue: `${item.name} - ${specificVariant.size || 'FS'}`,
            newValue: 'Đã hủy'
        });

        updateContract(updatedContract);
        handleSaveInventoryItem(updatedItem);
        alert(`Đã HỦY đặt trang phục "${item.name}" thành công.\nTrạng thái sản phẩm: Sẵn sàng`);
    };

    // --- HANDLE REPLACE ITEM (Replace with another costume) ---
    const handleReplaceItem = (contract: Contract, dayKey: 'engagementDay' | 'weddingDay' | 'shootDay') => {
        if (!item || !specificVariant) return;

        const newCode = prompt(`Đổi "${item.name}" (${specificVariant.size || 'FS'}) sang sản phẩm khác.\n\nNhập MÃ SẢN PHẨM mới (VD: VC-001-S):`);
        if (!newCode || newCode.trim() === '') return;

        // Find new item
        let newItem: InventoryItem | undefined;
        let newVariant: InventoryItemVariant | undefined;

        // Search by item ID
        newItem = inventoryItems.find(i => i.id === newCode.trim());
        if (newItem) {
            newVariant = newItem.variants[0];
        } else {
            // Search by variant ID
            for (const inv of inventoryItems) {
                const v = inv.variants.find(v => v.id === newCode.trim());
                if (v) {
                    newItem = inv;
                    newVariant = v;
                    break;
                }
            }
        }

        if (!newItem || !newVariant) {
            alert(`Không tìm thấy sản phẩm với mã "${newCode.trim()}".`);
            return;
        }

        if (newVariant.status !== 'Sẵn sàng') {
            alert(`Sản phẩm "${newItem.name}" (${newVariant.size || 'FS'}) hiện đang ${newVariant.status}. Không thể đổi.`);
            return;
        }

        const priceDiff = (newItem.rentalPrice || 0) - (item.rentalPrice || 0);
        const priceDiffText = priceDiff > 0 ? `+${priceDiff.toLocaleString('vi-VN')}đ (Khách bù)` :
            priceDiff < 0 ? `${priceDiff.toLocaleString('vi-VN')}đ (Giảm giá)` :
                'Không có chênh lệch';

        if (!confirm(`ĐỔI TRANG PHỤC\n\nTừ: ${item.name} (${specificVariant.size || 'FS'}) - ${(item.rentalPrice || 0).toLocaleString('vi-VN')}đ\nSang: ${newItem.name} (${newVariant.size || 'FS'}) - ${(newItem.rentalPrice || 0).toLocaleString('vi-VN')}đ\n\nChênh lệch: ${priceDiffText}\n\nXác nhận đổi?`)) {
            return;
        }

        const updatedContract = JSON.parse(JSON.stringify(contract));
        const mainItem = updatedContract.items.find((i: any) => i.type === 'Gói Combo');
        if (!mainItem?.studioWeddingDetails?.[dayKey]) return;

        const targetDay = mainItem.studioWeddingDetails[dayKey];
        const costumeGroups = ['bride', 'groom', 'bridesmaids', 'groomsmen'];
        let replaced = false;

        // Find and replace in costume groups
        for (const group of costumeGroups) {
            if (targetDay.costumes[group]?.items) {
                const idx = targetDay.costumes[group].items.findIndex((c: SelectedItemCostume) =>
                    c.variantId === specificVariant.id || c.inventoryItemId === item.id
                );
                if (idx !== -1) {
                    const oldCostume = targetDay.costumes[group].items[idx];
                    targetDay.costumes[group].items[idx] = {
                        ...oldCostume,
                        inventoryItemId: newItem.id,
                        variantId: newVariant.id,
                        name: newItem.name,
                        size: newVariant.size,
                        rentalPrice: newItem.rentalPrice || 0,
                        status: 'Chưa chuẩn bị' as CostumeGroupStatus
                    };
                    replaced = true;
                    break;
                }
            }
        }

        // Find and replace in extraRentals
        if (!replaced && targetDay.costumes.extraRentals) {
            const idx = targetDay.costumes.extraRentals.findIndex((c: SelectedItemCostume) =>
                c.variantId === specificVariant.id || c.inventoryItemId === item.id
            );
            if (idx !== -1) {
                const oldCostume = targetDay.costumes.extraRentals[idx];
                targetDay.costumes.extraRentals[idx] = {
                    ...oldCostume,
                    inventoryItemId: newItem.id,
                    variantId: newVariant.id,
                    name: newItem.name,
                    size: newVariant.size,
                    rentalPrice: newItem.rentalPrice || 0,
                    status: 'Chưa chuẩn bị' as CostumeGroupStatus
                };
                replaced = true;
            }
        }

        if (!replaced) {
            alert('Không tìm thấy trang phục này trong hợp đồng.');
            return;
        }

        // Update OLD item - remove from usage, set to 'Sẵn sàng'
        const updatedOldItem = JSON.parse(JSON.stringify(item));
        updatedOldItem.usageHistory.future = updatedOldItem.usageHistory.future.filter(
            (u: UsageRecord) => !(u.contractId === contract.id && u.variantId === specificVariant.id)
        );
        updatedOldItem.variants = updatedOldItem.variants.map((v: InventoryItemVariant) =>
            v.id === specificVariant.id ? { ...v, status: 'Sẵn sàng' as InventoryItemStatus } : v
        );
        updatedOldItem.editHistory = updatedOldItem.editHistory || [];
        updatedOldItem.editHistory.push({
            date: new Date().toISOString(),
            user: user?.name || 'Staff',
            team: user?.team || 'System',
            field: 'Đổi đồ - Hủy (QR)',
            oldValue: `Hợp đồng ${formatContractDisplayId(contract, contract.id)}`,
            newValue: `Sẵn sàng - Đổi sang ${newItem.name}`
        });

        // Update NEW item - add usage, set to 'Chờ lấy'
        const updatedNewItem = JSON.parse(JSON.stringify(newItem));
        updatedNewItem.usageHistory.future.push({
            contractId: contract.id,
            variantId: newVariant.id,
            startDate: targetDay.pickupDate || targetDay.date || new Date().toISOString(),
            endDate: targetDay.returnDate || targetDay.date || new Date().toISOString(),
            customerName: contract.customerInfo.name,
            purpose: dayKey === 'engagementDay' ? 'Ngày Ăn hỏi' : 'Ngày Cưới'
        });
        updatedNewItem.variants = updatedNewItem.variants.map((v: InventoryItemVariant) =>
            v.id === newVariant.id ? { ...v, status: 'Chờ lấy' as InventoryItemStatus } : v
        );
        updatedNewItem.editHistory = updatedNewItem.editHistory || [];
        updatedNewItem.editHistory.push({
            date: new Date().toISOString(),
            user: user?.name || 'Staff',
            team: user?.team || 'System',
            field: 'Đổi đồ - Thêm (QR)',
            oldValue: 'Sẵn sàng',
            newValue: `Chờ lấy - Đổi từ ${item.name}`
        });

        // Recalculate contract financials
        const { totalAmount, totalDiscount, finalAmount } = calculateContractTotals(updatedContract.items, surchargeRates);
        updatedContract.totalAmount = totalAmount;
        updatedContract.totalDiscount = totalDiscount;
        updatedContract.finalAmount = finalAmount;

        // Add contract edit history
        updatedContract.editHistory = updatedContract.editHistory || [];
        updatedContract.editHistory.push({
            date: new Date().toISOString(),
            user: user?.name || 'Staff',
            team: user?.team || 'System',
            field: `Đổi trang phục (${dayKey === 'engagementDay' ? 'Ăn hỏi' : 'Cưới'})`,
            oldValue: `${item.name} - ${specificVariant.size || 'FS'}`,
            newValue: `${newItem.name} - ${newVariant.size || 'FS'} (${priceDiffText})`
        });

        updateContract(updatedContract);
        handleSaveInventoryItem(updatedOldItem);
        handleSaveInventoryItem(updatedNewItem);

        alert(`Đã ĐỔI trang phục thành công!\n\nTừ: ${item.name}\nSang: ${newItem.name}\nChênh lệch: ${priceDiffText}`);

        // Redirect to new item page
        window.location.href = `/inventory/${newVariant.id}`;
    };

    // --- ADD TO CONTRACT HANDLER (From Modal) ---
    const handleAddToContract = (contractId: string, dayKey: 'engagementDay' | 'weddingDay' | 'shootDay', variantId: string, mode: 'package' | 'extra', details: any) => {
        const contract = contracts.find(c => c.id === contractId); if (!contract) return;
        const updatedContract = JSON.parse(JSON.stringify(contract));
        const mainItem = updatedContract.items.find((i: any) => i.type === 'Gói Combo');
        if (!mainItem) return;

        const now = new Date();

        // --- 1. DETERMINE TIME & STATUS ---
        let targetDateStr = '';
        let pickupTimeISO = now.toISOString();
        let returnTimeISO = now.toISOString();
        let eventEndTime = '';

        if (dayKey === 'shootDay') {
            targetDateStr = mainItem.shootDayInfo?.date || '';
            // Use exact times from details if available (passed from Modal)
            const startTime = details.timeRange?.startTime || mainItem.shootDayInfo?.startTime || '09:00';
            const endTime = details.timeRange?.endTime || mainItem.shootDayInfo?.endTime || '12:00';
            eventEndTime = endTime;

            if (targetDateStr) {
                pickupTimeISO = `${targetDateStr}T${startTime}:00`;
                returnTimeISO = `${targetDateStr}T${endTime}:00`;
            }
        } else if (mainItem.studioWeddingDetails) {
            const targetDay = mainItem.studioWeddingDetails[dayKey];
            targetDateStr = targetDay?.date || '';
            const pDate = targetDay.pickupDate || targetDateStr;
            const rDate = targetDay.returnDate || targetDateStr;

            if (pDate) pickupTimeISO = `${pDate}T09:00:00`;
            if (rDate) returnTimeISO = `${rDate}T18:00:00`;

            if (targetDateStr) {
                const eDate = new Date(targetDateStr);
                eDate.setHours(23, 59, 59, 999);
                if (!targetDay.returnDate) returnTimeISO = eDate.toISOString();
            }
        }

        // --- 2. COMPARE FOR PAST STATUS ---
        let isPastEvent = false;
        if (targetDateStr) {
            // Compare Date Objects correctly
            const targetDate = new Date(targetDateStr);
            const today = new Date();

            // Check if strict past DATE (not just time)
            // Use setHours to compare just the date part for 'date-only' checks
            const targetDayStart = new Date(targetDate); targetDayStart.setHours(0, 0, 0, 0);
            const todayStart = new Date(today); todayStart.setHours(0, 0, 0, 0);

            if (targetDayStart < todayStart) {
                isPastEvent = true;
            } else if (dayKey === 'shootDay' && eventEndTime && targetDayStart.getTime() === todayStart.getTime()) {
                // If same day, check end time
                const [endH, endM] = eventEndTime.split(':').map(Number);
                const shootEnd = new Date(targetDateStr);
                shootEnd.setHours(endH, endM, 0, 0);
                if (shootEnd < now) isPastEvent = true;
            }
        }

        // --- NEW: Use Actual Status from Modal for Past Events ---
        const initialStatus = isPastEvent ? (details.actualStatus || 'Đã trả') : 'Chưa chuẩn bị';
        const pastNote = isPastEvent ? ' (Bổ sung sau khi đã sử dụng)' : '';

        // --- 3. CREATE ITEM ENTRY ---
        const variant = item?.variants.find(v => v.id === variantId);
        const newItemEntry: SelectedItemCostume = {
            inventoryItemId: item!.id,
            variantId: variantId,
            name: item!.name,
            size: variant?.size,
            quantity: 1,
            status: initialStatus as any,
            rentalPrice: item!.rentalPrice,
            source: mode === 'package' ? details.role : 'extraRentals',
            discountType: details.discountType,
            discountValue: details.discountValue,
            groupNote: isPastEvent ? 'Đã sử dụng (Bổ sung sau)' : ''
        };

        if (dayKey === 'shootDay') {
            if (!mainItem.shootDayInfo) mainItem.shootDayInfo = { personnel: {}, concepts: [], completionStatus: {} };
            let targetIndex = details.conceptIndex !== undefined ? details.conceptIndex : 0;
            let adjustmentNote = '';

            if (details.conceptMode && details.conceptMode !== 'existing') {
                const newConcept = { id: `concept-${Date.now()}`, conceptId: 'custom', customConceptDescription: 'Concept bổ sung (QR)', costumes: {}, makeupAssignments: {}, notes: '' };
                mainItem.shootDayInfo.concepts.push(newConcept);
                targetIndex = mainItem.shootDayInfo.concepts.length - 1;

                if (details.conceptMode === 'new_charge') {
                    const costumeFee = Math.round(item!.rentalPrice * 0.3);
                    if (costumeFee > 0) { if (!mainItem.priceAdjustments) mainItem.priceAdjustments = []; mainItem.priceAdjustments.push({ amount: costumeFee, reason: `Phụ phí trang phục (Concept phát sinh): ${item!.name}` }); }
                    if (details.conceptFee > 0) { if (!mainItem.priceAdjustments) mainItem.priceAdjustments = []; mainItem.priceAdjustments.push({ amount: details.conceptFee, reason: `Phí dịch vụ Concept phát sinh` }); }
                    if (details.extraPhotos > 0) { if (!mainItem.productHandoverInfo) mainItem.productHandoverInfo = { editedPhotoInfo: { extraEditedCount: 0 }, printedProductInfo: {} }; mainItem.productHandoverInfo.editedPhotoInfo.extraEditedCount = (mainItem.productHandoverInfo.editedPhotoInfo.extraEditedCount || 0) + details.extraPhotos; }
                    adjustmentNote = ` (Tính phí)`;
                }
            }

            const concept = mainItem.shootDayInfo.concepts[targetIndex];
            if (!concept.costumes) concept.costumes = {};
            const roleKey = details.role === 'groom' ? 'groom' : 'bride';
            if (!concept.costumes[roleKey]) concept.costumes[roleKey] = { type: 'studio', items: [] };
            concept.costumes[roleKey].type = 'studio';
            concept.costumes[roleKey].items.push(newItemEntry);

            updatedContract.editHistory.push({ date: new Date().toISOString(), user: user?.name || 'Staff', team: user?.team || 'System', field: 'Thêm đồ (QR - ShootDay)', oldValue: '', newValue: `Thêm ${item!.name} vào Concept ${targetIndex + 1}${adjustmentNote}${pastNote}` });
        } else {
            // Event Days
            if (mainItem.studioWeddingDetails) {
                const targetDay = mainItem.studioWeddingDetails[dayKey];
                if (mode === 'package' && details.role) {
                    if (!targetDay.costumes[details.role]) targetDay.costumes[details.role] = { useService: true, items: [], notes: '', status: 'Chưa chuẩn bị' };
                    targetDay.costumes[details.role].items.push(newItemEntry);
                    if (details.upgradeFee > 0) {
                        if (!mainItem.priceAdjustments) mainItem.priceAdjustments = [];
                        mainItem.priceAdjustments.push({ amount: Math.max(0, details.upgradeFee - (details.discountValue || 0)), reason: `Nâng cấp váy: ${item!.name} (QR)` });
                    }
                } else {
                    if (!targetDay.costumes.extraRentals) targetDay.costumes.extraRentals = [];
                    targetDay.costumes.extraRentals.push(newItemEntry);
                }
                updatedContract.editHistory.push({ date: new Date().toISOString(), user: user?.name || 'Staff', team: user?.team || 'System', field: 'Thêm đồ (QR)', oldValue: '', newValue: `Thêm ${item!.name}${pastNote}` });
            }
        }

        const { totalAmount, totalDiscount, finalAmount } = calculateContractTotals(updatedContract.items, surchargeRates);
        updatedContract.totalAmount = totalAmount; updatedContract.totalDiscount = totalDiscount; updatedContract.finalAmount = finalAmount;

        // Update Inventory History AND Actual Status if Past Event
        if (item) {
            const newUsageRecord: UsageRecord = {
                contractId: contract.id,
                variantId: variantId,
                startDate: pickupTimeISO,
                endDate: returnTimeISO,
                customerName: contract.customerInfo.name,
                purpose: dayKey === 'engagementDay' ? 'Ngày Ăn hỏi' : (dayKey === 'weddingDay' ? 'Ngày Cưới' : 'Chụp Studio'),
                focusContext: {
                    type: dayKey === 'shootDay' ? 'shootDay' : 'eventDay',
                    dayKey: dayKey === 'shootDay' ? undefined : dayKey,
                    costumeKey: mode === 'package' ? details.role : 'extraRentals',
                    conceptIndex: dayKey === 'shootDay' ? (details.conceptIndex ?? 0) : undefined,
                    startTime: details.timeRange?.startTime,
                    endTime: details.timeRange?.endTime
                }
            };

            const updatedUsageHistory = { ...item.usageHistory };

            if (isPastEvent) {
                // 1. Add to PAST history
                updatedUsageHistory.past = [...updatedUsageHistory.past, newUsageRecord].sort((a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime());

                // 2. Update Inventory Status immediately if details provided
                if (details.actualStatus) {
                    const variantIndex = item.variants.findIndex(v => v.id === variantId);
                    if (variantIndex > -1) {
                        const newVariants = [...item.variants];
                        newVariants[variantIndex] = {
                            ...newVariants[variantIndex],
                            status: details.actualStatus!,
                            location: details.actualLocation || newVariants[variantIndex].location
                        };
                        handleSaveInventoryItem({ ...item, variants: newVariants, usageHistory: updatedUsageHistory });
                    } else {
                        handleSaveInventoryItem({ ...item, usageHistory: updatedUsageHistory });
                    }
                } else {
                    handleSaveInventoryItem({ ...item, usageHistory: updatedUsageHistory });
                }

            } else {
                updatedUsageHistory.future = [...updatedUsageHistory.future, newUsageRecord].sort((a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime());
                handleSaveInventoryItem({ ...item, usageHistory: updatedUsageHistory });
            }
        }

        updateContract(updatedContract); setIsAddToContractOpen(false);

        if (isPastEvent) {
            alert(`Đã thêm vào hợp đồng (Đã hoàn tất do ngày chụp đã qua).\n- Trạng thái hợp đồng: ${initialStatus}\n- Trạng thái kho: Đã cập nhật theo thực tế.`);
        } else {
            alert("Đã thêm vào hợp đồng & Cập nhật lịch!");
        }
    };

    // --- DETERMINE CURRENT STATUS DETAILS FOR DISPLAY ---
    const currentUsageDetails = useMemo(() => {
        if (!specificVariant || !item) return null;
        const status = specificVariant.status;
        let targetUsage: UsageRecord | undefined;
        let displayStatus: string = status;

        if (status === 'Chờ lấy') {
            const upcoming = item.usageHistory.future.filter(u => u.variantId === specificVariant.id).sort((a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime());
            if (upcoming.length > 0) targetUsage = upcoming[0];
        } else if (status === 'Đang thuê') {
            displayStatus = 'Khách đang sử dụng';
            const allUsage = [...item.usageHistory.future, ...item.usageHistory.past];
            const active = allUsage.find(u => { const s = new Date(u.startDate); s.setHours(0, 0, 0, 0); const e = new Date(u.endDate); e.setHours(23, 59, 59, 999); return u.variantId === specificVariant.id && s <= new Date() && e >= new Date(); });
            if (active) targetUsage = active;
        }

        if (targetUsage) {
            const contract = contracts.find(c => c.id === targetUsage!.contractId);
            const displaySuffix = contract ? `(${contract.zaloGroup?.name?.replace(contract.id, '').trim() || contract.customerInfo.name})` : `(${targetUsage.customerName})`;
            return { statusText: displayStatus, contractId: targetUsage.contractId, suffix: displaySuffix, purpose: targetUsage.purpose || 'Sự kiện', dateRange: `${new Date(targetUsage.startDate).toLocaleDateString('vi-VN')} - ${new Date(targetUsage.endDate).toLocaleDateString('vi-VN')}` };
        }
        return { statusText: displayStatus, contractId: '', suffix: '', purpose: '', dateRange: '' };
    }, [specificVariant, item, contracts]);

    // --- PREPARE LIGHTBOX DETAILS ---
    const lightboxDetails = useMemo(() => {
        if (!item) return [];
        const details: { label: string; value: string | React.ReactNode }[] = [{ label: 'Tên sản phẩm', value: item.name }, { label: 'Mã SKU', value: itemCode }, { label: 'Giá thuê', value: `${item.rentalPrice.toLocaleString()} đ` }];
        if (specificVariant) {
            details.push({ label: 'Size đang xem', value: specificVariant.size || 'FS' });
            details.push({ label: 'Vị trí', value: specificVariant.location });

            // CUSTOM DISPLAY FOR DISCARDED ITEM
            if (specificVariant.status.startsWith('Loại bỏ') || specificVariant.status.startsWith('Mất')) {
                details.push({
                    label: 'Trạng thái',
                    value: <span className="text-red-500 font-bold uppercase">{specificVariant.status}</span>
                });
            } else {
                details.push({ label: 'Trạng thái', value: specificVariant.status });
            }

            if (currentUsageDetails && specificVariant.status !== 'Sẵn sàng' && specificVariant.status !== 'Bảo trì' && !specificVariant.status.startsWith('Loại bỏ')) {
                details.push({ label: 'Chi tiết sử dụng', value: (<div className="text-xs"><p className="font-bold">{currentUsageDetails.statusText}</p><p>{currentUsageDetails.purpose} - {currentUsageDetails.contractId}</p><p>{currentUsageDetails.dateRange}</p></div>) });
            }
        }
        if (item.details?.color) details.push({ label: 'Màu sắc', value: item.details.color });
        if (item.details?.material) details.push({ label: 'Chất liệu', value: item.details.material });
        return details;
    }, [item, specificVariant, currentUsageDetails, itemCode]);


    // --- MINIMIZE LOGIC ---
    const [isMinimized, setIsMinimized] = useState(false);

    // --- DRAG TO REVEAL LOGIC ---
    const contentRef = useRef<HTMLDivElement>(null);
    const startY = useRef<number>(0);
    const currentTranslateY = useRef<number>(0);
    const isDragging = useRef<boolean>(false);

    const handleTouchStart = (e: React.TouchEvent | React.MouseEvent) => {
        if (window.scrollY > 0) return; // Only allow if at top
        const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
        startY.current = clientY;
        isDragging.current = true;

        if (contentRef.current) {
            contentRef.current.style.transition = 'none';
        }
    };

    const handleTouchMove = (e: React.TouchEvent | React.MouseEvent) => {
        if (!isDragging.current) return;
        if (window.scrollY > 0) {
            isDragging.current = false;
            return;
        }

        const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
        const delta = clientY - startY.current;

        if (delta > 0) {
            // Dragging down
            if (e.cancelable && 'touches' in e) e.preventDefault(); // Prevent pull-to-refresh on mobile
            currentTranslateY.current = delta;
            if (contentRef.current) {
                // Add resistance effect (logarithmic or square root)
                const resistance = delta * 0.6;
                contentRef.current.style.transform = `translateY(${resistance}px)`;
            }
        }
    };

    const handleTouchEnd = () => {
        isDragging.current = false;
        if (contentRef.current) {
            contentRef.current.style.transition = 'transform 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275)'; // Springy snap back
            contentRef.current.style.transform = 'translateY(0)';
        }
        currentTranslateY.current = 0;
    };


    // Show loading while data is being fetched (directLoading for guests, inventoryLoading for auth users)
    const isStillLoading = directLoading || (!isAuthenticated ? false : inventoryLoading);
    if (!item && isStillLoading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-900">
                <div className="flex flex-col items-center gap-4">
                    <div className="w-12 h-12 border-4 border-white/20 border-t-white rounded-full animate-spin"></div>
                    <p className="text-white/60 text-sm">Đang tải...</p>
                </div>
            </div>
        );
    }

    if (!item) { return <div className="min-h-screen flex items-center justify-center p-6 bg-gray-900"><p className="text-white/60">Không tìm thấy sản phẩm {itemCode}</p></div>; }

    // Check if current variant is discarded
    const isDiscarded = specificVariant?.status.startsWith('Loại bỏ') || specificVariant?.status.startsWith('Mất');
    const pastUsageCount = item.usageHistory.past.length;

    // --- RENDER DISCARDED ALERT (BLOCK EVERYTHING ELSE) ---
    if (isDiscarded && specificVariant) {
        return (
            <DiscardedItemAlert
                item={item}
                variant={specificVariant}
                usageCount={pastUsageCount}
                onBack={onBack || (() => { })}
            />
        );
    }

    const activeVariants = item.variants.filter(v => v.status !== 'Loại bỏ');
    const sizeInfo = activeVariants.reduce((acc, v) => { const size = v.size || 'FS'; if (!acc[size]) acc[size] = 0; acc[size] += v.quantity; return acc; }, {} as Record<string, number>);
    const sortedHistory = [...(item.editHistory || [])].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    // Determine Origin Display
    const originLabel = item.details?.origin === 'foreign' ? 'Nhập khẩu (Nước ngoài)' : 'Việt Nam (Trong nước)';

    return (
        <div className="min-h-screen bg-black font-sans relative overflow-x-hidden">
            {/* Modals are conditionally rendered */}
            <AddToContractModal isOpen={isAddToContractOpen} onClose={() => setIsAddToContractOpen(false)} item={item} itemCode={item.id} itemName={item.name} itemPrice={item.rentalPrice} variants={activeVariants} contracts={contracts} onConfirm={handleAddToContract} />
            {isDiscardModalOpen && specificVariant && (
                <DiscardItemModal
                    isOpen={isDiscardModalOpen}
                    onClose={() => setIsDiscardModalOpen(false)}
                    item={item}
                    variant={specificVariant}
                    onConfirm={handleConfirmDiscard}
                />
            )}
            {isAuthenticated && <ImageDetailLightbox
                isOpen={isLightboxOpen}
                onClose={() => setIsLightboxOpen(false)}
                imageUrl={item.imageUrl}
                title={item.name}
                subtitle={item.id}
                details={lightboxDetails}
                hideWatermark={true}
                variant="gallery"
            />}
            {isAuthenticated && showUsageModal && <UsageDetailListModal isOpen={showUsageModal} onClose={() => setShowUsageModal(false)} type="past" item={item} />}
            {showLoginModal && <div className="fixed inset-0 z-[300] flex justify-center items-center p-4"><Login onBack={() => setShowLoginModal(false)} /></div>}

            {/* Workflow Modals */}
            {activeAction?.type === 'prepare' && <PreparationModal isOpen={true} onClose={handleCloseWorkflowModal} items={getFilteredContractDayItems(activeAction.contract, activeAction.dayKey, activeAction.targetVariantId)} inventoryItems={inventoryItems} onConfirm={handleConfirmPreparation} />}
            {activeAction?.type === 'pickup' && <PickupModal isOpen={true} onClose={handleCloseWorkflowModal} items={getFilteredContractDayItems(activeAction.contract, activeAction.dayKey, activeAction.targetVariantId)} inventoryItems={inventoryItems} onConfirm={handleConfirmPickup} />}
            {activeAction?.type === 'return' && <CostumeReturnModal isOpen={true} onClose={handleCloseWorkflowModal} contract={activeAction.contract} dayKey={activeAction.dayKey as 'engagementDay' | 'weddingDay'} onSave={handleConfirmReturn} returnMode="primary" />}

            {/* FIXED BACKGROUND HERO IMAGE */}
            <div className={`fixed inset-0 w-full h-full z-0 group ${isAuthenticated ? 'cursor-pointer' : ''}`} onClick={() => isAuthenticated && setIsLightboxOpen(true)}>
                <img src={item.imageUrl} alt={item.name} className="w-full h-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/20 pointer-events-none"></div>

                {/* Close Button for Customers (Red X — top right) */}
                {onBack && !isAuthenticated && (
                    <button onClick={(e) => { e.stopPropagation(); onBack(); }} className="absolute top-4 right-4 w-11 h-11 bg-red-600/90 backdrop-blur-md rounded-full flex items-center justify-center text-white hover:bg-red-700 z-20 transition-colors shadow-lg border border-red-400/30">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                )}

                {/* LOGIN BUTTON (Bottom left — subtle) */}
                {!isAuthenticated && (
                    <button onClick={(e) => { e.stopPropagation(); setShowLoginModal(true); }} className="absolute bottom-4 left-4 px-3 py-1.5 bg-white/15 backdrop-blur-md text-white/70 font-medium text-[10px] rounded-full hover:bg-white/25 hover:text-white transition-colors z-20 flex items-center gap-1.5 border border-white/20">
                        <UserGroupIcon className="h-3 w-3" /> Đăng nhập NV
                    </button>
                )}

                {/* RETURN TO DASHBOARD BUTTON (Fixed) */}
                {isAuthenticated && (
                    <button
                        onClick={(e) => { e.stopPropagation(); if (onBack) onBack(); }}
                        className="absolute top-4 right-4 px-5 py-2.5 bg-blue-600/90 backdrop-blur-md text-white font-bold text-xs rounded-full hover:bg-blue-700 transition-colors z-30 flex items-center gap-2 border border-white/20 shadow-xl"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                        </svg>
                        Về trang Quản lý
                    </button>
                )}
            </div>

            {/* SHOW/HIDE INFO TOGGLE — Fixed center of image */}
            <div className="fixed bottom-10 left-1/2 transform -translate-x-1/2 z-50 animate-bounce">
                <button
                    onClick={() => setIsMinimized(!isMinimized)}
                    className="flex items-center justify-center gap-2 bg-white/90 backdrop-blur text-gray-800 font-bold py-3 px-6 rounded-full shadow-2xl border border-white/40 min-w-[180px]"
                >
                    {isMinimized ? (
                        <>
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                            </svg>
                            Hiện thông tin
                        </>
                    ) : (
                        <>
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.878 9.878L6.59 6.59m7.532 7.532l3.29 3.29M3 3l18 18" />
                            </svg>
                            Ẩn thông tin
                        </>
                    )}
                </button>
            </div>

            {/* DRAGGABLE CONTENT CONTAINER */}
            {!isMinimized && (
                <div
                    ref={contentRef}
                    className="relative z-10 mt-[45vh] min-h-[55vh] flex flex-col transition-transform will-change-transform animate-fade-in-up"
                    onTouchStart={handleTouchStart}
                    onTouchMove={handleTouchMove}
                    onTouchEnd={handleTouchEnd}
                    onMouseDown={handleTouchStart}
                    onMouseMove={handleTouchMove}
                    onMouseUp={handleTouchEnd}
                    onMouseLeave={handleTouchEnd}
                >
                    {/* Title & Info Block (Moves with sheet) */}
                    <div className="px-6 pb-6 text-white text-shadow-md select-none relative group">
                        <div className="flex flex-col gap-2">
                            <div className="flex items-center gap-2 justify-center relative">
                                {/* Drag Handle Indicator */}
                                <div className="w-12 h-1.5 bg-white/50 rounded-full mb-2 animate-pulse" />
                            </div>



                            <div className="flex items-center gap-2">
                                <span className="bg-blue-600/90 backdrop-blur text-white text-[10px] font-bold px-2 py-0.5 rounded uppercase tracking-wider inline-block shadow-sm border border-white/10">{item.category}</span>
                                {item.details?.mediaUrl && (<a href={item.details.mediaUrl} target="_blank" rel="noopener noreferrer" className="bg-pink-600/90 hover:bg-pink-700 backdrop-blur text-white text-[10px] font-bold px-2 py-0.5 rounded uppercase tracking-wider inline-flex items-center gap-1 shadow-sm border border-white/10" onClick={(e) => e.stopPropagation()}><LinkIcon className="h-3 w-3" /> Xem Video/BST</a>)}
                            </div>
                            <h1 className="text-4xl font-black leading-none tracking-tight pr-10" style={{ textShadow: '0 2px 8px rgba(0,0,0,0.7), 0 4px 16px rgba(0,0,0,0.5)' }}>{item.name}</h1>
                            <p className="text-white font-mono text-lg font-black tracking-wide" style={{ textShadow: '0 2px 8px rgba(0,0,0,0.7), 0 4px 16px rgba(0,0,0,0.5)' }}>Mã: {item.id}</p>
                            <p className="text-white text-sm font-bold" style={{ textShadow: '0 2px 6px rgba(0,0,0,0.7), 0 3px 12px rgba(0,0,0,0.4)' }}>Size đang xem: {specificVariant?.size || 'FS'}</p>
                        </div>
                    </div>

                    {/* White Content Sheet */}
                    <div className="flex-1 bg-white rounded-t-3xl shadow-[0_-10px_40px_rgba(0,0,0,0.3)] px-6 py-8 relative">
                        {/* --- INTERNAL STAFF ACTION PANEL (Refactored) --- */}
                        <StaffActionPanel
                            isAuthenticated={isAuthenticated}
                            canManageInventory={canManageInventory}
                            activeContractUsages={activeContractUsages}
                            onAction={handleContractAction}
                            isEditing={isEditing}
                            onToggleEdit={() => setIsEditing(!isEditing)}
                            editData={{ location: editLocation, status: editStatus, price: editPrice }}
                            onEditDataChange={(field, value) => {
                                if (field === 'location') setEditLocation(value);
                                if (field === 'status') setEditStatus(value);
                                if (field === 'price') setEditPrice(value);
                            }}
                            onSaveEdit={handleSaveInventoryChanges}
                            onReportIssue={handleReportIssue}
                            onDiscard={handleDiscardItem}
                            onCancelBooking={handleCancelBooking}
                            onReplaceItem={handleReplaceItem}
                            currentVariantId={specificVariant?.id}
                            isDirector={isDirector}
                        />

                        {/* --- STATS SECTION (Refactored) --- */}
                        <UsageStatsSection
                            item={item}
                            isAuthenticated={isAuthenticated}
                            userRole={user?.team}
                            onViewHistory={() => setShowUsageModal(true)}
                            contracts={contracts}
                        />

                        {/* Details Section */}
                        <div className="space-y-8 mt-6">
                            <div>
                                <button onClick={() => setIsDetailsExpanded(!isDetailsExpanded)} className="w-full flex justify-between items-center text-lg font-bold text-gray-800 mb-3 bg-white hover:bg-gray-50 p-2 rounded transition-colors">
                                    <span className="flex items-center gap-2"><ArchiveBoxIcon className="h-5 w-5 text-gray-500" /> Thông tin chi tiết</span>
                                    {isDetailsExpanded ? <ChevronUpIcon className="h-5 w-5" /> : <ChevronDownIcon className="h-5 w-5" />}
                                </button>

                                {isDetailsExpanded && (
                                    <div className="bg-gray-50 rounded-lg p-4 space-y-3 text-sm text-gray-600 border border-gray-100 animate-fade-in">
                                        <div className="grid grid-cols-[140px_1fr] gap-2 items-start">
                                            <span>Phân loại:</span>
                                            <span className="font-semibold text-gray-900">{item.itemType || item.subCategory || 'Chung'}</span>
                                        </div>
                                        <div className="grid grid-cols-[140px_1fr] gap-2 items-start border-t border-dashed border-gray-200 pt-2">
                                            <span>Nguồn gốc / NCC:</span>
                                            <span className="font-semibold text-gray-900">{originLabel}</span>
                                        </div>
                                        <div className="grid grid-cols-[140px_1fr] gap-2 items-start border-t border-dashed border-gray-200 pt-2">
                                            <span>Size sẵn có:</span>
                                            <span className="font-semibold text-gray-900">{Object.entries(sizeInfo).map(([size, qty]) => `${size} (${qty})`).join(', ')}</span>
                                        </div>
                                        <div className="grid grid-cols-[140px_1fr] gap-2 items-start border-t border-dashed border-gray-200 pt-2">
                                            <span>Màu sắc:</span>
                                            <span className="font-semibold text-gray-900">{item.details.color || '---'}</span>
                                        </div>
                                        <div className="grid grid-cols-[140px_1fr] gap-2 items-start border-t border-dashed border-gray-200 pt-2">
                                            <span>Chất liệu:</span>
                                            <span className="font-semibold text-gray-900">{item.details.material || '---'}</span>
                                        </div>
                                        <div className="grid grid-cols-[140px_1fr] gap-2 items-start border-t border-dashed border-gray-200 pt-2">
                                            <span>Phong cách:</span>
                                            <span className="font-semibold text-gray-900">{item.details.style || '---'}</span>
                                        </div>
                                        <div className="grid grid-cols-[140px_1fr] gap-2 items-start border-t border-dashed border-gray-200 pt-2">
                                            <span>Thiết kế:</span>
                                            <span className="font-semibold text-gray-900">{item.details.design || '---'}</span>
                                        </div>
                                        <div className="grid grid-cols-[140px_1fr] gap-2 items-start border-t border-dashed border-gray-200 pt-2">
                                            <span>Chiều cao gợi ý:</span>
                                            <span className="font-semibold text-gray-900">{specificVariant?.suggestedHeight || '---'}</span>
                                        </div>
                                        <div className="grid grid-cols-[140px_1fr] gap-2 items-start border-t border-dashed border-gray-200 pt-2">
                                            <span>Cân nặng gợi ý:</span>
                                            <span className="font-semibold text-gray-900">{specificVariant?.suggestedWeight || '---'}</span>
                                        </div>

                                        {isAuthenticated && (
                                            <div className="border-t border-dashed border-gray-200 pt-2 space-y-2">
                                                <div className="grid grid-cols-[140px_1fr] gap-2 items-start">
                                                    <span className="text-blue-600">Vị trí kho:</span>
                                                    <span className="font-bold">{specificVariant?.location || '---'}</span>
                                                </div>
                                                <div className="grid grid-cols-[140px_1fr] gap-2 items-start">
                                                    <span className="text-gray-500">Trạng thái thực tế:</span>
                                                    <div>
                                                        {currentUsageDetails ? (
                                                            <>
                                                                <span className={`font-bold ${specificVariant?.status === 'Đang thuê' ? 'text-red-600' : 'text-yellow-600'}`}>{currentUsageDetails.statusText}</span>
                                                                <div className="text-xs text-gray-500 mt-1">
                                                                    {currentUsageDetails.purpose && <span className="font-semibold block">{currentUsageDetails.purpose}</span>}
                                                                    {currentUsageDetails.contractId && <span>HĐ: {currentUsageDetails.contractId} {currentUsageDetails.suffix}</span>}
                                                                    {currentUsageDetails.dateRange && <span className="block italic">{currentUsageDetails.dateRange}</span>}
                                                                </div>
                                                            </>
                                                        ) : (
                                                            <span className={`font-bold ${specificVariant?.status === 'Sẵn sàng' ? 'text-green-600' : 'text-gray-600'}`}>{specificVariant?.status}</span>
                                                        )}
                                                        {lastUpdateInfo && (<div className="text-[10px] text-gray-400 mt-1 italic">(Cập nhật: {lastUpdateInfo.user} - {lastUpdateInfo.time})</div>)}
                                                    </div>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>

                            {/* HISTORY LOG SECTION (Only Staff) */}
                            {isAuthenticated && sortedHistory.length > 0 && (
                                <div>
                                    <h3 className="text-lg font-bold text-gray-800 mb-3 flex items-center gap-2">
                                        <ClockIcon className="h-5 w-5 text-orange-500" />
                                        Lịch sử thao tác (Log)
                                    </h3>
                                    <div className="bg-white rounded-lg border border-gray-200 max-h-60 overflow-y-auto">
                                        <table className="w-full text-xs text-left">
                                            <thead className="bg-gray-50 text-gray-500 sticky top-0">
                                                <tr><th className="p-2 border-b">Thời gian</th><th className="p-2 border-b">Người dùng</th><th className="p-2 border-b">Thao tác</th><th className="p-2 border-b text-right">Chi tiết</th></tr>
                                            </thead>
                                            <tbody className="divide-y divide-gray-100">
                                                {sortedHistory.map((log, idx) => (
                                                    <tr key={idx} className="hover:bg-gray-50">
                                                        <td className="p-2 text-gray-500 font-mono">{new Date(log.date).toLocaleString('vi-VN')}</td>
                                                        <td className="p-2 font-semibold text-gray-700">{log.user}</td>
                                                        <td className="p-2 text-blue-600">{log.field}</td>
                                                        <td className="p-2 text-right"><span className="text-gray-400 line-through mr-1">{log.oldValue}</span><span className="font-bold text-green-600">&rarr; {log.newValue}</span></td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* Floating Action Button for Staff (Restricted) */}
            {isAuthenticated && canManageInventory && !isMinimized && (
                <div className="fixed bottom-6 right-6 z-40">
                    <button onClick={() => setIsAddToContractOpen(true)} className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-6 rounded-full shadow-lg flex items-center gap-2 transition-transform hover:scale-105 active:scale-95">
                        <PlusIcon className="h-6 w-6" /> Thêm vào HĐ
                    </button>
                </div>
            )}
        </div>
    );
};

export default InventoryItemPublicView;
