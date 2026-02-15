
import React, { useState, useEffect, useMemo } from 'react';
import ReactDOM from 'react-dom';
import { Contract, CustomerInfo, SelectedContractItem, ComboPackage, CostumeReturnPayload, EditHistoryRecord, Team, DayCompletionStatus, ProductHandoverInfo, StudioEventDayDetails, MakeupServiceSelection, PhotographyServiceSelection, CostumeServiceSelection, ReturnStatus, CostumeRoleKey, ExtraMakeupServiceAssignment, Staff, SelectedItemCostume, StudioWeddingDetails, ContractServiceItemType, SingleService, PrintProduct, SelectedItemWithDates } from '../../../types';
import { calculateContractTotals, generatePaymentSchedule } from '../../../utils/financialUtils';
import { getVietnamToday } from '../../../utils/dateUtils';
import { loadPackages } from '../../../data/pricing/comboPackages';
import { initialPrintProducts } from '../../../data/pricing/printProducts';
import { formatContractDisplayId, getContractSuffix, generateZaloGroupNameCore } from '../../../utils/textUtils';
import { useSettings, useContracts, usePersonnel, useInventory } from '../../../contexts/AppContext';
import { useAuth } from '../../../contexts/AuthContext';
import { useNotification } from '../../../contexts/NotificationContext';
import { generateContractEditHistory } from '../../../utils/contractHistoryUtils';
import { initialSingleServices } from '../../../data/pricing/singleServices';

// Import Refactored Components
import ContractHeader from './detail/ContractHeader';
import ContractSidebar from './detail/ContractSidebar';
import ContractBody from './detail/ContractBody';

import PrintableContract from './print/PrintableContract';
import html2canvas from 'html2canvas';
import { googleDriveService } from '../../../services/googleDriveService'; // Import Service

// Modals & Shared
import PaymentManagementModal from './PaymentManagementModal';
import PrintPreviewModal from './print/PrintPreviewModal';
import HandoverPreviewModal from './print/HandoverPreviewModal';
import FeedbackModal from './FeedbackModal';
import CostumeReturnModal from './return/CostumeReturnModal';
import SelectItemModal from './SelectItemModal';
import CostumeSelectionModal from './selectedItems/CostumeSelectionModal';

import CurrencyInput from '../../../components/CurrencyInput';

interface ContractDetailModalProps {
    contract: Contract;
    onClose: () => void;
    onUpdateContract: (contract: Contract) => void;
    initialFocusField?: string | null;
}

const CancelContractModal: React.FC<{ isOpen: boolean; onClose: () => void; onConfirm: (reason: string, refundAmount: number, compensationAmount: number, isFullRefund: boolean) => void; totalPaid: number }> = ({ isOpen, onClose, onConfirm, totalPaid }) => {
    const [reason, setReason] = useState(''); const [refundAmount, setRefundAmount] = useState<string>(''); const [compensationAmount, setCompensationAmount] = useState<string>(''); const [isFullRefund, setIsFullRefund] = useState(false);
    if (!isOpen) return null;
    const handleSubmit = (e: React.FormEvent) => { e.preventDefault(); if (!reason.trim()) { alert('Vui lòng nhập lý do hủy.'); return; } onConfirm(reason, Number(refundAmount), Number(compensationAmount), isFullRefund); };
    return (<div className="fixed inset-0 bg-black bg-opacity-70 z-[100] flex justify-center items-center p-4"><div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-lg p-6" onClick={e => e.stopPropagation()}><h3 className="text-xl font-bold text-red-600 mb-4">Hủy Hợp đồng</h3><div className="mb-4 text-sm text-gray-600 dark:text-gray-400 p-3 bg-red-50 dark:bg-red-900/20 rounded border border-red-100 dark:border-red-900"><strong>Lưu ý quan trọng:</strong><ul className="list-disc list-inside mt-1 space-y-1"><li>Hành động này sẽ chuyển trạng thái HĐ sang "Đã hủy".</li><li>Tất cả trang phục đang được giữ/thuê cho HĐ này sẽ được <strong>tự động trả về kho (Sẵn sàng)</strong>.</li><li>Doanh thu sẽ được tính lại dựa trên số tiền thực tế (đã trừ hoàn tiền).</li><li>Toàn bộ thông tin sẽ chuyển sang chế độ <strong>Chỉ xem</strong>.</li></ul></div><form onSubmit={handleSubmit} className="space-y-4"><div><label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Lý do hủy *</label><textarea value={reason} onChange={e => setReason(e.target.value)} className="w-full p-2 border rounded-md dark:bg-gray-700 dark:border-gray-600" rows={3} required placeholder="Khách đổi ý, v.v..." /></div><div className="p-4 bg-gray-50 dark:bg-gray-900 rounded-md border border-gray-200 dark:border-gray-700 space-y-4"><div className="flex items-center justify-between"><span className="text-sm font-semibold text-gray-600 dark:text-gray-400">Đã thanh toán:</span><span className="font-mono font-bold text-blue-600">{totalPaid.toLocaleString('vi-VN')} đ</span></div><div><label className="flex items-center space-x-2 cursor-pointer mb-2"><input type="checkbox" checked={isFullRefund} onChange={e => { setIsFullRefund(e.target.checked); if (e.target.checked) setRefundAmount(String(totalPaid)); }} className="h-4 w-4 rounded text-red-600 focus:ring-red-500" /><span className="text-sm font-bold text-gray-800 dark:text-white">Hoàn tiền 100% (Sale không nhận hoa hồng)</span></label><label className="block text-xs font-medium text-gray-500 mb-1">Số tiền hoàn trả khách</label><CurrencyInput value={refundAmount} onChange={setRefundAmount} className="w-full p-2 border rounded-md bg-white dark:bg-gray-800 text-sm" placeholder="0" /></div><div><label className="block text-xs font-medium text-gray-500 mb-1">Số tiền bồi thường (Khách/Studio đền)</label><CurrencyInput value={compensationAmount} onChange={setCompensationAmount} className="w-full p-2 border rounded-md bg-white dark:bg-gray-800 text-sm" placeholder="0" /></div></div><div className="flex justify-end gap-3 pt-4"><button type="button" onClick={onClose} className="px-4 py-2 bg-gray-200 hover:bg-gray-300 rounded text-sm font-medium text-gray-800">Hủy bỏ</button><button type="submit" className="px-4 py-2 bg-red-600 hover:bg-red-700 rounded text-sm font-medium text-white">Xác nhận Hủy</button></div></form></div></div>);
};

const ContractDetailModal: React.FC<ContractDetailModalProps> = ({ contract, onClose, onUpdateContract, initialFocusField }) => {
    // --- State and Hooks ---
    const [localContract, setLocalContract] = useState<Contract>(contract);
    const [editingSection, setEditingSection] = useState<string | null>(null);
    const [manualFocusField, setManualFocusField] = useState<string | null>(null);
    const activeFocusField = manualFocusField || initialFocusField;

    const { checkPermission, user } = useAuth();
    const { studioInfo, googleDriveInfo } = useSettings();
    const { handleCostumeReturn, cancelContract, deleteContract, restoreContract, migrateContractPackage } = useContracts();
    const { staffList } = usePersonnel();
    const { removeContractUsage, inventoryItems } = useInventory();
    const { notifyDepartment } = useNotification();

    // Modal States
    const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
    const [suggestedPaymentAmount, setSuggestedPaymentAmount] = useState<number | undefined>(undefined);
    const [suggestedPaymentNote, setSuggestedPaymentNote] = useState<string | undefined>(undefined);
    const [isPrintPreviewOpen, setIsPrintPreviewOpen] = useState(false);
    const [isHandoverPreviewOpen, setIsHandoverPreviewOpen] = useState(false);
    const [handoverDate, setHandoverDate] = useState<string | null>(null);
    const [isFeedbackModalOpen, setIsFeedbackModalOpen] = useState(false);
    const [isReturnModalOpen, setIsReturnModalOpen] = useState(false);
    const [returnModalData, setReturnModalData] = useState<{ dayKey: 'engagementDay' | 'weddingDay', mode: 'primary' | 'deferred' }>({ dayKey: 'engagementDay', mode: 'primary' });
    const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);
    const [isSelectItemModalOpen, setIsSelectItemModalOpen] = useState(false);
    const [isCostumeSelectionModalOpen, setIsCostumeSelectionModalOpen] = useState(false);
    const [isProductViewOpen, setIsProductViewOpen] = useState(false);

    const allComboPackages = useMemo(() => loadPackages(), []);

    // --- Sync & Reset ---
    useEffect(() => {
        if (!editingSection) {
            setLocalContract(contract);
        }
    }, [contract, editingSection]);

    useEffect(() => {
        setManualFocusField(null);
    }, [initialFocusField, contract.id]);

    // --- Permissions ---
    const isCancelled = localContract.status === 'Đã hủy';
    const isDirector = user?.title === 'Giám Đốc' || user?.title === 'Phó giám đốc';
    const isSale = user?.team === 'Sale';
    const isLeader = user?.title === 'Leader';
    const isReception = user?.team === 'Lễ Tân';

    const showFinancials = isDirector || isSale || isReception;
    const showTracker = !isCancelled && (isDirector || isSale || user?.team === 'Photo' || user?.team === 'Hậu kỳ' || user?.team === 'Makeup');
    const showProductHandover = user?.team !== 'Makeup'; // Makeup doesn't need to see handover in main view usually

    const canEditGeneral = !isCancelled && (isDirector || isSale);
    const canEditCostumes = !isCancelled && (canEditGeneral || isReception);
    const canEditMakeup = !isCancelled && (canEditGeneral || user?.team === 'Makeup');
    const canEditPhoto = !isCancelled && (canEditGeneral || user?.team === 'Photo');

    // UPDATED PERMISSIONS: Reception can assign Photo/Makeup (for booking schedule)
    const canAssignPhoto = !isCancelled && (isDirector || isSale || isReception || (user?.team === 'Photo' && isLeader));
    const canAssignMakeup = !isCancelled && (isDirector || isSale || isReception || (user?.team === 'Makeup' && isLeader));

    const canManageContract = !isCancelled && (isDirector || isSale || isReception);
    const canCancelContract = isDirector || isSale || (isReception && isLeader);
    const canRestoreContract = isDirector || isSale;
    const canDeleteContract = isDirector; // Only Director can delete
    const canEditHandover = !isCancelled && (canEditGeneral || canEditPhoto || user?.team === 'Hậu kỳ');
    const canFinalizeHandover = !isCancelled && (isDirector || isSale || isReception);
    const canEditProcess = !isCancelled && (isDirector || user?.team === 'Photo' || user?.team === 'Hậu kỳ' || user?.team === 'Lễ Tân');
    const canEditAny = !isCancelled && (canEditGeneral || canEditCostumes || canEditMakeup || canEditPhoto || canEditHandover);

    // --- Derived Data ---
    const mainPackageItem = localContract.items.find(i => i.type === 'Gói Combo');

    // --- Logic Helpers ---
    const calculateAutoAdjustments = (
        targetPkg: ComboPackage,
        currentDetails: StudioWeddingDetails,
        existingAdjustments: { amount: number; reason: string }[]
    ) => {
        // 1. Preserve EXISTING Manual adjustments
        const manualAdjustments = existingAdjustments.filter(adj =>
            !adj.reason.startsWith('Nâng cấp') && !adj.reason.startsWith('Trừ tiền:')
        );

        const newAdjustments: { amount: number; reason: string }[] = [...manualAdjustments];

        if (!currentDetails) return newAdjustments;

        // 2. Logic Trừ tiền Makeup
        if (currentDetails.engagementDay?.makeup && !currentDetails.engagementDay.makeup.useService) {
            if (targetPkg.eventDays?.engagement?.makeupSessions > 0) newAdjustments.push({ amount: -200000, reason: 'Trừ tiền: Không dùng Makeup Ăn hỏi' });
        }
        if (currentDetails.weddingDay?.makeup && !currentDetails.weddingDay.makeup.useService) {
            if (targetPkg.eventDays?.wedding?.makeupSessions > 0) newAdjustments.push({ amount: -200000, reason: 'Trừ tiền: Không dùng Makeup Cưới' });
        }

        // 3. Logic Tính tiền Nâng cấp Váy
        const calculateUpgrade = (items: SelectedItemCostume[], limit: number, label: string) => {
            if (!items) return;
            items.forEach(item => {
                const price = item.rentalPrice || 0;
                if (price > limit) {
                    const diff = (price - limit);
                    const totalDiff = diff * item.quantity;
                    newAdjustments.push({
                        amount: totalDiff,
                        reason: `Nâng cấp ${label}: ${item.name} (+${diff.toLocaleString()}đ/cái)`
                    });
                }
            });
        };

        if (targetPkg.eventDays?.engagement?.maxBrideDressValue) calculateUpgrade(currentDetails.engagementDay.costumes.bride?.items || [], targetPkg.eventDays.engagement.maxBrideDressValue, 'Váy/Áo dài Ăn hỏi');
        if (targetPkg.eventDays?.wedding?.maxBrideDressValue) calculateUpgrade(currentDetails.weddingDay.costumes.bride?.items || [], targetPkg.eventDays.wedding.maxBrideDressValue, 'Váy Cưới');

        return newAdjustments;
    };

    // --- Payment Schedule Logic ---
    const scheduleWithStatus = useMemo(() => {
        let rawSchedule = localContract.paymentSchedule;
        if (!rawSchedule || rawSchedule.length === 0) {
            rawSchedule = generatePaymentSchedule(localContract.finalAmount, 0, localContract.items, localContract.cachedConfig, localContract.creationDate);
        }

        // Merge logic
        const mergedSchedule: any[] = [];
        if (rawSchedule.length > 0) {
            let currentGroup = { ...rawSchedule[0] };
            for (let i = 1; i < rawSchedule.length; i++) {
                const nextItem = rawSchedule[i];
                const date1 = currentGroup.date ? new Date(currentGroup.date).toDateString() : 'd1';
                const date2 = nextItem.date ? new Date(nextItem.date).toDateString() : 'd2';

                if (date1 === date2 && currentGroup.date && nextItem.date) {
                    currentGroup = { ...currentGroup, name: `${currentGroup.name.split(':')[0]} & ${nextItem.name.split(':')[0]}`, amount: currentGroup.amount + nextItem.amount, description: `${currentGroup.description} + ${nextItem.description}`, };
                } else {
                    mergedSchedule.push(currentGroup);
                    currentGroup = { ...nextItem };
                }
            }
            mergedSchedule.push(currentGroup);
        }

        const totalPaid = localContract.paymentHistory.reduce((s, p) => s + p.amount, 0);
        let remainingWallet = totalPaid;

        return mergedSchedule.map((item) => {
            const planAmount = item.amount;
            const allocated = Math.min(remainingWallet, planAmount);
            remainingWallet = Math.max(0, remainingWallet - allocated);
            const isPaid = allocated >= (planAmount - 1000);
            const isPartial = !isPaid && allocated > 0;
            return { ...item, isPaid, isPartial, amount: planAmount, allocatedAmount: allocated };
        });
    }, [localContract]);

    // --- Handlers (Lifted/Delegated) ---

    // NEW: Handle Package Change (Logic for switching package)
    const handlePackageChange = (newPkgId: string) => {
        const newPkg = allComboPackages.find(p => p.id === newPkgId);
        if (!newPkg) return;

        setLocalContract(prev => {
            const newItems = prev.items.map(item => {
                if (item.type === 'Gói Combo') {
                    // Create new item based on new package
                    const newItem: SelectedContractItem = {
                        ...item,
                        item: newPkg,
                        // Update product handover to match new package defaults
                        productHandoverInfo: {
                            ...item.productHandoverInfo,
                            printedProductInfo: {
                                ...item.productHandoverInfo?.printedProductInfo,
                                // Reset included products to new package spec
                                includedProducts: newPkg.productInfo.includedPrints.map(p => {
                                    const productDetails = initialPrintProducts.find(prod => prod.id === p.productId);
                                    const canonicalName = productDetails ? productDetails.name : p.name;
                                    return { ...p, name: canonicalName, originalName: canonicalName };
                                }),
                                // Keep added products as is
                                addedProducts: item.productHandoverInfo?.printedProductInfo?.addedProducts || []
                            } as any
                        }
                    };

                    // If switching to Cưới Studio from something else, initialize wedding details if missing
                    if (newPkg.category === 'Cưới Studio' && !newItem.studioWeddingDetails) {
                        const defaultEventDayState = (hasEvent: boolean): any => ({
                            date: undefined,
                            makeup: { useService: hasEvent, extraServices: [], locationType: 'studio' },
                            photography: { useService: hasEvent },
                            costumes: { bride: { useService: hasEvent, items: [], status: 'Chưa chuẩn bị' }, groom: { useService: hasEvent, items: [], status: 'Chưa chuẩn bị' }, bridesmaids: { useService: hasEvent, items: [], status: 'Chưa chuẩn bị' }, groomsmen: { useService: hasEvent, items: [], status: 'Chưa chuẩn bị' }, extraRentals: [] }
                        });
                        newItem.studioWeddingDetails = {
                            engagementDay: defaultEventDayState(!!newPkg.eventDays?.engagement),
                            weddingDay: defaultEventDayState(!!newPkg.eventDays?.wedding)
                        };
                    }

                    return newItem;
                }
                return item;
            });

            // Recalculate Financials
            const { totalAmount, totalDiscount, finalAmount } = calculateContractTotals(newItems, prev.cachedConfig);
            const newSchedule = generatePaymentSchedule(finalAmount, prev.paymentHistory.reduce((s, p) => s + p.amount, 0), newItems, prev.cachedConfig, prev.creationDate);

            return {
                ...prev,
                items: newItems,
                totalAmount,
                totalDiscount,
                finalAmount,
                paymentSchedule: newSchedule
            };
        });
    };

    const handleEditRequest = (section: string) => {
        if (!canEditAny) return;
        setManualFocusField(section);

        if ((section.startsWith('customerInfo') || section === 'zaloGroup') && !canEditGeneral) return;

        if (section.startsWith('customerInfo') || section === 'zaloGroup') {
            setEditingSection(section.startsWith('customerInfo') ? 'customerInfo' : 'zaloGroup');
        } else if (section === 'packageInfo') {
            if (canEditGeneral) setEditingSection('packageInfo');
        } else {
            if (section.startsWith('shootDayInfo')) {
                if (canEditPhoto || canEditMakeup || canEditCostumes || isReception) setEditingSection('shootDayInfo');
            }
            else if (section.startsWith('studioWeddingDetails') || section.startsWith('engagementDay') || section.startsWith('weddingDay')) {
                if (section.includes('.makeup') && canEditMakeup) setEditingSection('studioWeddingDetails');
                else if (section.includes('.photography') && canEditPhoto) setEditingSection('studioWeddingDetails');
                else if ((section.includes('.costumes') || section.includes('pickupDate') || section.includes('returnDate') || section.includes('receptionStaffId')) && canEditCostumes) setEditingSection('studioWeddingDetails');
                else if (canEditGeneral) setEditingSection('studioWeddingDetails');
            }
            else if (section.startsWith('productHandoverInfo')) {
                if (canEditHandover) setEditingSection('productHandoverInfo');
            }
        }
    };

    const handleSaveSection = (section: string) => {
        const newHistory = generateContractEditHistory(contract, localContract, user?.name || 'Admin', (isDirector ? 'Giám Đốc' : user?.team) || 'System', staffList);
        let contractToSave = { ...localContract, editHistory: [...localContract.editHistory, ...newHistory] };

        // AUTO-UPDATE ZALO NAME for Single Services (if Date/Time changed)
        const hasSingleMakeup = contractToSave.items.some(i => i.type === 'Dịch vụ lẻ' && (i.item as SingleService).category === 'Makeup');
        const hasCombo = contractToSave.items.some(i => i.type === 'Gói Combo');

        if (hasSingleMakeup && !hasCombo) {
            const newCoreName = generateZaloGroupNameCore(contractToSave);
            // Ensure ID prefix logic matches CreateContractForm
            let finalName = newCoreName.trim();
            // generateZaloGroupNameCore for Single Service returns "Prefix Name Date Time" WITHOUT ID.
            // We must prepend ID.
            if (!finalName.startsWith(contractToSave.id)) {
                finalName = `${contractToSave.id} ${finalName}`;
            }

            // Update if different
            if (contractToSave.zaloGroup?.name !== finalName) {
                contractToSave.zaloGroup = {
                    ...contractToSave.zaloGroup!,
                    name: finalName
                };
                // No history log needed for this auto-update as it's implicit, or maybe add one?
                // contractToSave.editHistory.push({ date: new Date().toISOString(), user: 'System', team: 'System', field: 'Tên nhóm Zalo', oldValue: localContract.zaloGroup?.name || '', newValue: finalName });
            }
        }

        if (section === 'packageInfo') {
            const oldId = contract.id;
            const mainItem = localContract.items.find(i => i.type === 'Gói Combo');
            const newPkgId = (mainItem?.item as ComboPackage)?.id;
            const oldPrefix = oldId.split('.')[0];
            if (newPkgId && oldPrefix !== newPkgId) {
                const newId = migrateContractPackage(oldId, contractToSave);
                if (newId) { onClose(); return; }
            }
        }

        onUpdateContract(contractToSave);
        setEditingSection(null);
        setManualFocusField(null);

        // AUTO-UPDATE DRIVE IF ENABLED
        if (googleDriveInfo.integration?.enabled) {
            // Use setTimeout to allow render cycle to complete (updating localContract in UI)
            setTimeout(() => {
                handleUpdateDriveFile();
            }, 1000);
        }
    };

    const handleCancelContract = (reason: string, refundAmount: number, compensationAmount: number, isFullRefund: boolean) => { cancelContract(localContract.id, reason, refundAmount, compensationAmount, isFullRefund, user); setIsCancelModalOpen(false); onClose(); alert("Hợp đồng đã được hủy. Các trang phục liên quan đã được trả về kho."); };
    const handleRestoreContract = () => { if (!canRestoreContract) return; if (window.confirm("Bạn có chắc chắn muốn khôi phục hợp đồng này?")) { restoreContract(localContract.id, user); alert("Hợp đồng đã được khôi phục."); onClose(); } };

    const handleDeleteContract = () => {
        if (!canDeleteContract) return;

        const hasPayment = localContract.paymentHistory.length > 0;

        const confirmMessage = hasPayment
            ? `CẢNH BÁO QUAN TRỌNG:\n\nHợp đồng ${localContract.id} đã có phát sinh thanh toán (${localContract.paymentHistory.length} giao dịch). \nViệc XÓA VĨNH VIỄN sẽ làm mất liên kết đối chiếu doanh thu.\n\nBạn có chắc chắn muốn xóa không?`
            : `Bạn có chắc chắn muốn xóa vĩnh viễn Hợp đồng ${localContract.id} không?\nHành động này không thể hoàn tác.`;

        if (window.confirm(confirmMessage)) {
            if (hasPayment) {
                const doubleCheck = prompt(`CẢNH BÁO: Hợp đồng này đã có doanh thu. Xóa sẽ làm sai lệch báo cáo.\nĐể xác nhận xóa, vui lòng nhập chính xác mã hợp đồng: ${localContract.id}`);
                // Updated comparison logic: Trim whitespace and ignore case
                if (!doubleCheck || doubleCheck.trim().toLowerCase() !== localContract.id.trim().toLowerCase()) {
                    alert("Mã xác nhận không đúng hoặc bạn đã hủy. Thao tác xóa bị hủy bỏ.");
                    return;
                }
            }

            // 1. Release Inventory (Use logic from Inventory Context)
            removeContractUsage(localContract.id);

            // 2. Delete Contract
            deleteContract(localContract.id);

            onClose();
            alert(`Đã xóa vĩnh viễn Hợp đồng ${localContract.id}.`);
        }
    };

    const handleConfirmReturn = (payload: CostumeReturnPayload) => { const updatedContract = handleCostumeReturn(localContract.id, returnModalData.dayKey, payload, user); if (updatedContract) { setLocalContract(updatedContract); onUpdateContract(updatedContract); } setIsReturnModalOpen(false); };

    // --- Day Completion Logic ---
    const handleDayCompletion = (context: 'shootDay' | 'engagementDay' | 'weddingDay', team: 'Photo' | 'Makeup' | 'Reception' | 'Sale', specificStaffId?: number) => {
        if (!user || isCancelled) return;
        const mainItemIndex = localContract.items.findIndex(i => i.type === 'Gói Combo');
        if (mainItemIndex === -1) return;

        const updatedContract = JSON.parse(JSON.stringify(localContract)) as Contract;
        const mainItem = updatedContract.items[mainItemIndex];
        const statusObj: DayCompletionStatus = { completedAt: {}, completedBy: {}, detailStatus: {} };
        const now = new Date().toISOString();

        // **FIX KEY MAPPING**: Map Reception -> Lễ Tân if needed for UI Keys, but standard is Reception
        const teamKeyForData = team === 'Reception' ? 'Lễ Tân' : team;

        const updateStatus = (targetStatusObj: DayCompletionStatus, isShoot: boolean) => {
            if (!targetStatusObj.detailStatus) targetStatusObj.detailStatus = {};
            if (!targetStatusObj.completedAt) targetStatusObj.completedAt = {};
            if (!targetStatusObj.completedBy) targetStatusObj.completedBy = {};

            if (specificStaffId) {
                const statusKey = `${team.toLowerCase()}_${specificStaffId}`;
                targetStatusObj.detailStatus[statusKey] = true;

                const requiredIds = new Set<number>();

                // --- PHOTO ---
                if (team === 'Photo') {
                    if (isShoot) {
                        if (mainItem.shootDayInfo.personnel.Photo) requiredIds.add(Number(mainItem.shootDayInfo.personnel.Photo));
                    } else {
                        // Logic cho ngày sự kiện: engagementDay hoặc weddingDay
                        const dayDetails = context === 'engagementDay' ? mainItem.studioWeddingDetails.engagementDay : mainItem.studioWeddingDetails.weddingDay;
                        if (dayDetails.photography.staffId) requiredIds.add(dayDetails.photography.staffId);
                    }
                }
                // --- MAKEUP ---
                else if (team === 'Makeup') {
                    if (isShoot) {
                        if (mainItem.shootDayInfo.personnel.Makeup) requiredIds.add(Number(mainItem.shootDayInfo.personnel.Makeup));
                        mainItem.shootDayInfo.concepts.forEach((c: any) => {
                            if (c.makeupAssignments) {
                                Object.values(c.makeupAssignments).forEach((assign: any) => {
                                    if (assign.enabled && assign.staffId) requiredIds.add(Number(assign.staffId));
                                });
                            }
                        });
                    } else {
                        const dayDetails = context === 'engagementDay' ? mainItem.studioWeddingDetails.engagementDay : mainItem.studioWeddingDetails.weddingDay;
                        if (dayDetails.makeup.staffId) requiredIds.add(dayDetails.makeup.staffId);
                        dayDetails.makeup.extraServices?.forEach((es: any) => {
                            if (es.staffId) requiredIds.add(es.staffId);
                            es.assignments?.forEach((ass: any) => { if (ass.staffId) requiredIds.add(ass.staffId); });
                        });
                    }
                }
                // --- RECEPTION ---
                else if (team === 'Reception') {
                    if (isShoot) {
                        if (mainItem.shootDayInfo.personnel['Lễ Tân']) requiredIds.add(Number(mainItem.shootDayInfo.personnel['Lễ Tân']));
                    } else {
                        const dayDetails = context === 'engagementDay' ? mainItem.studioWeddingDetails.engagementDay : mainItem.studioWeddingDetails.weddingDay;
                        if (dayDetails.receptionStaffId) requiredIds.add(dayDetails.receptionStaffId);
                    }
                }

                // Check if all required IDs are done
                const allDone = Array.from(requiredIds).every(id => targetStatusObj.detailStatus?.[`${team.toLowerCase()}_${id}`]);

                if (allDone || requiredIds.size === 0) {
                    (targetStatusObj as any)[team] = true;
                    targetStatusObj.completedAt[team] = now;
                    targetStatusObj.completedBy[team] = user.name;
                }
            } else {
                // Fallback for team-level override (Admin force complete)
                (targetStatusObj as any)[team] = true;
                targetStatusObj.completedAt[team] = now;
                targetStatusObj.completedBy[team] = user.name;
            }
        };

        if (context === 'shootDay') {
            if (!mainItem.shootDayInfo) mainItem.shootDayInfo = { personnel: {}, concepts: [], completionStatus: statusObj };
            if (!mainItem.shootDayInfo.completionStatus) mainItem.shootDayInfo.completionStatus = statusObj;
            updateStatus(mainItem.shootDayInfo.completionStatus, true);
        } else if (context === 'engagementDay' || context === 'weddingDay') {
            if (!mainItem.studioWeddingDetails) return;
            if (!mainItem.studioWeddingDetails[context].completionStatus) { mainItem.studioWeddingDetails[context].completionStatus = statusObj; }
            updateStatus(mainItem.studioWeddingDetails[context].completionStatus, false);
        }

        const staffName = specificStaffId ? (staffList.find(s => s.id === specificStaffId)?.name || 'Unknown') : user.name;
        updatedContract.editHistory.push({ date: now, user: user.name, team: user.team, field: `Xác nhận ${team} (${context})`, oldValue: 'Chưa xong', newValue: `Đã xong (${staffName})` });

        if (context === 'shootDay' && team === 'Photo') {
            const isPhotoFullyDone = mainItem.shootDayInfo.completionStatus?.Photo;
            if (isPhotoFullyDone) {
                if (!mainItem.productHandoverInfo) {
                    mainItem.productHandoverInfo = {
                        editedPhotoInfo: { extraEditedCount: 0 },
                        printedProductInfo: { includedProducts: [], addedProducts: [] },
                        productHandoverStatus: 'Chưa chụp'
                    };
                }
                const currentStatus = mainItem.productHandoverInfo.productHandoverStatus;
                if (!currentStatus || currentStatus === 'Chưa chụp') {
                    mainItem.productHandoverInfo.productHandoverStatus = 'Đã chụp (Chờ gửi ảnh gốc)';
                    if (!mainItem.productHandoverInfo.progressHistory) mainItem.productHandoverInfo.progressHistory = [];
                    mainItem.productHandoverInfo.progressHistory.push({ status: 'Đã chụp (Chờ gửi ảnh gốc)', date: now, user: user.name || 'System (Auto)' });
                    updatedContract.editHistory.push({ date: now, user: 'System', team: 'System', field: 'Tiến độ sản phẩm', oldValue: currentStatus || '...', newValue: 'Đã chụp (Đồng bộ từ Photo)' });
                }
            }
        }

        onUpdateContract(updatedContract);
        setLocalContract(updatedContract);
    };

    const handleCompleteContract = () => {
        const issues: string[] = [];
        const totalPaid = localContract.paymentHistory.reduce((s, p) => s + p.amount, 0);
        if (localContract.finalAmount > totalPaid) issues.push(`Còn thiếu ${(localContract.finalAmount - totalPaid).toLocaleString('vi-VN')} đ`);

        const mainItem = localContract.items.find(i => i.type === 'Gói Combo');
        if (mainItem) {
            const checkCompletion = (context: string, statusObj: DayCompletionStatus | undefined, requiredTeams: string[]) => {
                if (!statusObj) {
                    let isUsed = false;
                    if (context === 'Shoot Day') isUsed = !!mainItem.shootDayInfo?.date;
                    else if (context === 'Engagement' && mainItem.studioWeddingDetails?.engagementDay.date) isUsed = true;
                    else if (context === 'Wedding' && mainItem.studioWeddingDetails?.weddingDay.date) isUsed = true;

                    if (isUsed) issues.push(`Chưa có xác nhận nào cho ${context}`);
                    return;
                }
                requiredTeams.forEach(team => {
                    let isRequired = false;
                    if (context === 'Shoot Day') {
                        if (team === 'Photo' && mainItem.shootDayInfo?.personnel.Photo) isRequired = true;
                        if (team === 'Makeup' && mainItem.shootDayInfo?.personnel.Makeup) isRequired = true;
                    } else {
                        const dayDetails = context === 'Engagement' ? mainItem.studioWeddingDetails?.engagementDay : mainItem.studioWeddingDetails?.weddingDay;
                        if (dayDetails) {
                            if (team === 'Photo' && dayDetails.photography.useService) isRequired = true;
                            if (team === 'Makeup' && dayDetails.makeup.useService) isRequired = true;
                            if (team === 'Reception') isRequired = true;
                        }
                    }
                    if (isRequired && !(statusObj as any)[team]) {
                        issues.push(`Thiếu xác nhận ${team} ở phần ${context}`);
                    }
                });
            };
            checkCompletion('Shoot Day', mainItem.shootDayInfo?.completionStatus, ['Photo', 'Makeup']);
            checkCompletion('Engagement', mainItem.studioWeddingDetails?.engagementDay.completionStatus, ['Photo', 'Makeup', 'Reception']);
            checkCompletion('Wedding', mainItem.studioWeddingDetails?.weddingDay.completionStatus, ['Photo', 'Makeup', 'Reception']);
        }

        if (issues.length > 0) { alert(`Chưa thể hoàn thành hợp đồng:\n- ${issues.join('\n- ')}`); return; }
        setIsFeedbackModalOpen(true);
    };

    // --- Update Logic Wrappers ---
    const updateMainItemWrapper = (updatedItem: SelectedContractItem) => {
        setLocalContract(prev => {
            const newItems = prev.items.map(i => i.id === updatedItem.id ? updatedItem : i);
            const { totalAmount, totalDiscount, finalAmount } = calculateContractTotals(newItems, prev.cachedConfig);
            const totalPaid = prev.paymentHistory.reduce((s, p) => s + p.amount, 0);
            const newSchedule = generatePaymentSchedule(finalAmount, totalPaid, newItems, prev.cachedConfig, prev.creationDate);
            return { ...prev, items: newItems, totalAmount, totalDiscount, finalAmount, paymentSchedule: newSchedule };
        });
    };

    // --- DRIVE UPDATE HANDLER ---
    const handleUpdateDriveFile = async () => {
        if (!googleDriveInfo.integration?.enabled || !googleDriveInfo.integration.apiKey) {
            alert(
                "TÍNH NĂNG CHƯA ĐƯỢC CẤU HÌNH!\n\n" +
                "Để sử dụng tính năng tự động lưu hợp đồng lên Google Drive, vui lòng:\n" +
                "1. Vào mục Cài đặt -> Google Drive\n" +
                "2. Bật 'Tích hợp Google Drive'\n" +
                "3. Nhập API Key và Root Folder ID\n" +
                "4. Đăng nhập Google Drive"
            );
            return;
        }

        const apiKey = googleDriveInfo.integration.apiKey;
        const rootId = googleDriveInfo.rootFolderId || 'root';
        const accessToken = (window as any).gapi?.auth?.getToken()?.access_token || (window as any).gapi?.client?.getToken()?.access_token;

        if (!accessToken) {
            alert(
                "CHƯA ĐĂNG NHẬP GOOGLE DRIVE!\n\n" +
                "Vui lòng tải lại trang (F5) và thực hiện đăng nhập Google Drive ở màn hình tạo hợp đồng hoặc dashboard để cấp quyền truy cập."
            );
            return;
        }

        try {
            // Notify start
            notifyDepartment({
                title: `[Drive] Đang cập nhật...`,
                message: `Đang tạo ảnh hợp đồng mới và tải lên Drive...`,
                department: 'Chung',
                action: 'system',
                type: 'info'
            });

            // Capture
            const element = document.getElementById('hidden-contract-capture-update');
            if (!element) {
                console.error("Capture element not found");
                return;
            }

            // Small delay to ensure render (though it should be there)
            await new Promise(r => setTimeout(r, 500));

            const canvas = await html2canvas(element, { scale: 1.5, useCORS: true, backgroundColor: '#ffffff' });
            const base64Data = canvas.toDataURL('image/png').split(',')[1];

            // Upload
            const result = await googleDriveService.uploadContractImage(
                localContract,
                base64Data,
                rootId,
                apiKey,
                accessToken,
                localContract.creationDate
            );

            if (result.success) {
                notifyDepartment({
                    title: `[Drive] Cập nhật thành công`,
                    message: `Đã lưu phiên bản v${result.version} lên Google Drive.`,
                    department: 'Sale',
                    action: 'contract_created', // reused action or new one
                    type: 'success',
                    link: result.fileUrl
                });
            } else {
                alert("Lỗi khi tải file lên Google Drive. Vui lòng thử lại.");
            }

        } catch (error) {
            console.error("Drive Update Error:", error);
            alert("Có lỗi xảy ra khi cập nhật File Drive.");
        }
    };

    return ReactDOM.createPortal(
        <div className="fixed inset-0 bg-black bg-opacity-70 z-[1000] flex justify-center items-center p-4">
            {/* Modals */}
            <PaymentManagementModal
                contract={localContract}
                isOpen={isPaymentModalOpen}
                onClose={() => {
                    setIsPaymentModalOpen(false);
                    setSuggestedPaymentAmount(undefined);
                    setSuggestedPaymentNote(undefined);
                }}
                onUpdateContract={(c) => {
                    onUpdateContract(c);
                    setLocalContract(c);
                    if (googleDriveInfo.integration?.enabled) setTimeout(() => handleUpdateDriveFile(), 1000);
                }}
                suggestedAmount={suggestedPaymentAmount}
                suggestedNote={suggestedPaymentNote}
            />
            <PrintPreviewModal isOpen={isPrintPreviewOpen} onClose={() => setIsPrintPreviewOpen(false)} contract={localContract} studioInfo={studioInfo} />
            <HandoverPreviewModal isOpen={isHandoverPreviewOpen} onClose={() => setIsHandoverPreviewOpen(false)} contract={localContract} studioInfo={studioInfo} selectedDate={handoverDate} />
            <FeedbackModal isOpen={isFeedbackModalOpen} onClose={() => setIsFeedbackModalOpen(false)} onSubmit={(feedback) => { const updatedContract = { ...localContract, status: 'Hoàn thành' as const, completedAt: new Date().toISOString(), feedback: { ...feedback, date: new Date().toISOString() } }; onUpdateContract(updatedContract); setIsFeedbackModalOpen(false); onClose(); }} />
            {isReturnModalOpen && (<CostumeReturnModal isOpen={isReturnModalOpen} onClose={() => setIsReturnModalOpen(false)} onSave={handleConfirmReturn} contract={localContract} dayKey={returnModalData.dayKey} returnMode={returnModalData.mode} />)}
            <CancelContractModal isOpen={isCancelModalOpen} onClose={() => setIsCancelModalOpen(false)} onConfirm={handleCancelContract} totalPaid={localContract.paymentHistory.reduce((s, p) => s + p.amount, 0)} />

            {/* Item Selection Modals (Wired to Body actions) */}
            <SelectItemModal
                isOpen={isSelectItemModalOpen}
                onClose={() => setIsSelectItemModalOpen(false)}
                onAddService={(item, type) => {
                    const newItem: SelectedContractItem = { id: `item-${Date.now()}`, type: type, item: item, quantity: 1, discountType: 'amount', discountValue: 0, priceAdjustments: [] };

                    // Basic initialization for Combo
                    if (type === 'Gói Combo') {
                        const pkg = item as ComboPackage;
                        newItem.memberInfo = {};
                        newItem.shootDayInfo = { personnel: {}, concepts: Array(pkg.shootInfo.concepts || 1).fill(null).map(() => ({ conceptId: '', costumes: {}, makeupAssignments: {} })), completionStatus: {} };
                        // ... (Initialize other parts as needed, simplified here)
                    }

                    setLocalContract(prev => {
                        const newItems = [...prev.items, newItem];
                        const { totalAmount, totalDiscount, finalAmount } = calculateContractTotals(newItems, prev.cachedConfig);
                        const newSchedule = generatePaymentSchedule(finalAmount, prev.paymentHistory.reduce((s, p) => s + p.amount, 0), newItems, prev.cachedConfig, prev.creationDate);
                        const updated = { ...prev, items: newItems, totalAmount, totalDiscount, finalAmount, paymentSchedule: newSchedule };
                        // LOG
                        updated.editHistory.push({ date: new Date().toISOString(), user: user?.name || 'System', team: user?.team || 'System', field: 'Thêm dịch vụ mới', oldValue: '', newValue: item.name });
                        onUpdateContract(updated);
                        return updated;
                    });
                    setIsSelectItemModalOpen(false);
                }}
                onOpenCostumeModal={() => setIsCostumeSelectionModalOpen(true)}
            />

            {isCostumeSelectionModalOpen && (
                <CostumeSelectionModal
                    isOpen={isCostumeSelectionModalOpen}
                    onClose={() => setIsCostumeSelectionModalOpen(false)}
                    onSave={(selectedItems) => {
                        const newItems = selectedItems.map(rental => {
                            const masterItem = inventoryItems.find(i => i.id === rental.inventoryItemId);
                            const singleServiceItem: SingleService = { id: `RENT-${rental.inventoryItemId}-${rental.variantId}`, category: 'Thuê đồ', name: rental.name + (rental.size ? ` (Size ${rental.size})` : ''), price: rental.rentalPrice || masterItem?.rentalPrice || 0, costumeId: rental.inventoryItemId };
                            return { id: `rent-${Date.now()}-${Math.random()}`, type: 'Dịch vụ lẻ' as ContractServiceItemType, item: singleServiceItem, quantity: rental.quantity, discountType: rental.discountType || 'amount', discountValue: rental.discountValue || 0, priceAdjustments: [], rentalDates: rental.rentalDates || { pickupDate: '', usageDate: '', returnDate: '' } } as SelectedContractItem;
                        });
                        setLocalContract(prev => {
                            const nextItems = [...prev.items, ...newItems];
                            const { totalAmount, totalDiscount, finalAmount } = calculateContractTotals(nextItems, prev.cachedConfig);
                            const newSchedule = generatePaymentSchedule(finalAmount, prev.paymentHistory.reduce((s, p) => s + p.amount, 0), nextItems, prev.cachedConfig, prev.creationDate);
                            const updated = { ...prev, items: nextItems, totalAmount, totalDiscount, finalAmount, paymentSchedule: newSchedule };
                            updated.editHistory.push({ date: new Date().toISOString(), user: user?.name || 'System', team: user?.team || 'System', field: 'Thêm đồ thuê (Kho)', oldValue: '', newValue: `Thêm ${newItems.length} món từ kho` });
                            onUpdateContract(updated);
                            return updated;
                        });
                        setIsCostumeSelectionModalOpen(false);
                        setIsSelectItemModalOpen(false);
                    }}
                    selectionMode="multi-quantity"
                    mode="rent-more"
                    initialFilters={{ category: 'Trang phục' }}
                    usageContext={{ contractId: contract.id, startDate: getVietnamToday().toISOString().split('T')[0], endDate: getVietnamToday().toISOString().split('T')[0] }}
                    alreadySelected={[]}
                />
            )}

            {/* Hidden Contract for Auto-Save Capture */}
            <div style={{ position: 'absolute', top: '-10000px', left: '-10000px', zIndex: -1 }}>
                <div id="hidden-contract-capture-update" style={{ width: '800px', backgroundColor: 'white' }}>
                    <PrintableContract
                        contract={localContract}
                        studioInfo={studioInfo}
                    />
                </div>
            </div>

            <div className="bg-app-bg rounded-xl shadow-2xl w-full max-w-6xl h-[90vh] flex flex-col overflow-hidden animate-fade-in-up">
                <ContractHeader
                    contract={localContract}
                    isCancelled={isCancelled}
                    canManageContract={canManageContract}
                    onPrintContract={() => setIsPrintPreviewOpen(true)}
                    onPrintHandover={() => { setHandoverDate(null); setIsHandoverPreviewOpen(true); }}

                    onClose={onClose}
                />



                <div className="flex-grow flex flex-col md:flex-row min-h-0 relative">
                    {isCancelled && <div className="absolute inset-x-0 top-0 bg-red-100 border-b border-red-200 text-red-800 text-center py-2 text-sm font-bold z-10">⚠️ Hợp đồng này đã bị hủy. Chế độ chỉ xem.</div>}

                    <ContractBody
                        contract={contract}
                        localContract={localContract}
                        isCancelled={isCancelled}
                        editingSection={editingSection}
                        activeFocusField={activeFocusField}
                        canEditGeneral={canEditGeneral}
                        canEditPhoto={canEditPhoto}
                        canEditMakeup={canEditMakeup}
                        canEditCostumes={canEditCostumes}
                        canEditHandover={canEditHandover}
                        canEditProcess={canEditProcess}
                        canFinalizeHandover={canFinalizeHandover}
                        canAssignPhoto={canAssignPhoto}
                        canAssignMakeup={canAssignMakeup}
                        showFinancials={showFinancials}
                        showProductHandover={showProductHandover}
                        allComboPackages={allComboPackages}

                        onEditRequest={handleEditRequest}
                        onCancelEdit={() => { setLocalContract(contract); setEditingSection(null); setManualFocusField(null); }}
                        onSaveSection={handleSaveSection}

                        // Pass specific update handlers that modify `localContract`
                        onCustomerInfoChange={(field, value) => { if (!canEditGeneral) return; setLocalContract(prev => ({ ...prev, customerInfo: { ...prev.customerInfo, [field]: value } })); }}
                        onZaloGroupChange={(field, value) => setLocalContract(prev => ({ ...prev, zaloGroup: { ...prev.zaloGroup!, [field]: value } }))}

                        // NEW HANDLER for Package Change
                        onPackageChange={handlePackageChange}

                        onMemberInfoChange={(newInfo) => { if (mainPackageItem) updateMainItemWrapper({ ...mainPackageItem, memberInfo: newInfo }); }}
                        onShootDayInfoChange={(newInfo) => {
                            if (!mainPackageItem) return;

                            const oldShootDate = mainPackageItem.shootDayInfo?.date;
                            const newShootDate = newInfo.date;
                            const pkg = mainPackageItem.item as ComboPackage;

                            // If shoot date changed, auto-recalculate handover dates
                            if (oldShootDate !== newShootDate && newShootDate) {
                                const updatedItem = { ...mainPackageItem, shootDayInfo: newInfo };

                                // Get dates for calculation
                                const weddingDate = mainPackageItem.studioWeddingDetails?.weddingDay?.date;
                                const weddingCostumePickupDate = mainPackageItem.studioWeddingDetails?.weddingDay?.pickupDate;
                                const isWeddingStudioPackage = pkg?.category === 'Cưới Studio';

                                // Helper to format date
                                const formatDate = (d: Date) => {
                                    const yyyy = d.getFullYear();
                                    const mm = String(d.getMonth() + 1).padStart(2, '0');
                                    const dd = String(d.getDate()).padStart(2, '0');
                                    return `${yyyy}-${mm}-${dd}`;
                                };

                                if (updatedItem.productHandoverInfo) {
                                    try {
                                        const shoot = new Date(newShootDate);
                                        let editedReturnDate: Date | null = null;
                                        let printedReturnDate: Date | null = null;

                                        // Get settings (with defaults)
                                        const scheduleDefaults = settings?.scheduleDefaults || {
                                            editedPhotoReturnDaysAfter: 7,
                                            printedPhotoReturnDaysAfter: 7,
                                            minDaysBetweenEditedAndPrinted: 4,
                                            minDaysBeforeWeddingForPrinted: 2,
                                            shootToWeddingThreshold: 15,
                                            editedReturnDaysBeforeWedding: 5,
                                        };

                                        // Calculate days to wedding
                                        let diffDays = Infinity;
                                        let wedding: Date | null = null;
                                        if (weddingDate) {
                                            wedding = new Date(weddingDate);
                                            const diffTime = wedding.getTime() - shoot.getTime();
                                            diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                                        }

                                        // ===== EDITED PHOTO RETURN DATE =====
                                        // If shoot → wedding < 6 days: NO SUGGESTION (user must input manually)
                                        if (diffDays >= 6) {
                                            if (diffDays > scheduleDefaults.shootToWeddingThreshold) {
                                                // Shoot + X days (from settings)
                                                editedReturnDate = new Date(shoot);
                                                editedReturnDate.setDate(shoot.getDate() + scheduleDefaults.editedPhotoReturnDaysAfter);
                                            } else if (wedding) {
                                                // Wedding - X days (from settings)
                                                editedReturnDate = new Date(wedding);
                                                editedReturnDate.setDate(wedding.getDate() - scheduleDefaults.editedReturnDaysBeforeWedding);
                                            }
                                        } else if (!weddingDate) {
                                            // No wedding date: Shoot + X days (from settings)
                                            editedReturnDate = new Date(shoot);
                                            editedReturnDate.setDate(shoot.getDate() + scheduleDefaults.editedPhotoReturnDaysAfter);
                                        }
                                        // If diffDays < 6, editedReturnDate stays null (no suggestion)

                                        // ===== PRINTED PRODUCT RETURN DATE =====
                                        if (isWeddingStudioPackage && weddingCostumePickupDate) {
                                            // For "Cưới Studio": Same as wedding costume pickup date
                                            printedReturnDate = new Date(weddingCostumePickupDate);
                                        } else if (newShootDate) {
                                            // Other packages: Shoot + X days (from settings)
                                            printedReturnDate = new Date(shoot);
                                            printedReturnDate.setDate(shoot.getDate() + scheduleDefaults.printedPhotoReturnDaysAfter);
                                        }

                                        // ===== APPLY CONSTRAINTS =====
                                        // Constraint 1: Edited photo must be at least X days before printed (from settings)
                                        if (editedReturnDate && printedReturnDate) {
                                            const editedMs = editedReturnDate.getTime();
                                            const printedMs = printedReturnDate.getTime();
                                            const gap = Math.ceil((printedMs - editedMs) / (1000 * 60 * 60 * 24));
                                            if (gap < scheduleDefaults.minDaysBetweenEditedAndPrinted) {
                                                // Adjust edited return date to be X days before print (from settings)
                                                editedReturnDate = new Date(printedReturnDate);
                                                editedReturnDate.setDate(printedReturnDate.getDate() - scheduleDefaults.minDaysBetweenEditedAndPrinted);
                                            }
                                        }

                                        // Constraint 2: Printed must be at least X days before wedding (from settings)
                                        if (printedReturnDate && wedding) {
                                            const printedMs = printedReturnDate.getTime();
                                            const weddingMs = wedding.getTime();
                                            const gap = Math.ceil((weddingMs - printedMs) / (1000 * 60 * 60 * 24));
                                            if (gap < scheduleDefaults.minDaysBeforeWeddingForPrinted) {
                                                // Adjust printed return date to be X days before wedding (from settings)
                                                printedReturnDate = new Date(wedding);
                                                printedReturnDate.setDate(wedding.getDate() - scheduleDefaults.minDaysBeforeWeddingForPrinted);
                                            }
                                        }

                                        // Sanity check: edited must be after shoot
                                        if (editedReturnDate && editedReturnDate < shoot) {
                                            editedReturnDate = new Date(shoot);
                                            editedReturnDate.setDate(shoot.getDate() + 2);
                                        }

                                        // Apply calculated dates
                                        if (editedReturnDate) {
                                            updatedItem.productHandoverInfo = {
                                                ...updatedItem.productHandoverInfo,
                                                editedPhotoInfo: {
                                                    ...updatedItem.productHandoverInfo.editedPhotoInfo,
                                                    returnDate: formatDate(editedReturnDate)
                                                }
                                            };
                                        }
                                        if (printedReturnDate) {
                                            updatedItem.productHandoverInfo = {
                                                ...updatedItem.productHandoverInfo,
                                                printedProductInfo: {
                                                    ...updatedItem.productHandoverInfo.printedProductInfo,
                                                    returnDate: formatDate(printedReturnDate)
                                                }
                                            };
                                        }
                                    } catch (e) {
                                        console.error("Error calculating handover dates", e);
                                    }
                                }

                                updateMainItemWrapper(updatedItem);
                            } else {
                                updateMainItemWrapper({ ...mainPackageItem, shootDayInfo: newInfo });
                            }
                        }}
                        onStudioWeddingDetailsChange={(newDetails) => {
                            if (mainPackageItem) {
                                // Recalculate auto adjustments logic here
                                const pkg = mainPackageItem.item as ComboPackage;
                                const currentAdjustments = mainPackageItem.priceAdjustments || [];
                                const newAdjustments = calculateAutoAdjustments(pkg, newDetails, currentAdjustments);
                                updateMainItemWrapper({ ...mainPackageItem, studioWeddingDetails: newDetails, priceAdjustments: newAdjustments });
                            }
                        }}
                        onHandoverInfoChange={(newInfo) => { if (mainPackageItem) updateMainItemWrapper({ ...mainPackageItem, productHandoverInfo: newInfo }); }}

                        onUpdateListItems={(index, item) => {
                            setLocalContract(prev => {
                                const newItems = [...prev.items]; newItems[index] = item;
                                const { totalAmount, totalDiscount, finalAmount } = calculateContractTotals(newItems, prev.cachedConfig);
                                const newSchedule = generatePaymentSchedule(finalAmount, prev.paymentHistory.reduce((s, p) => s + p.amount, 0), newItems, prev.cachedConfig, prev.creationDate);
                                const updated = { ...prev, items: newItems, totalAmount, totalDiscount, finalAmount, paymentSchedule: newSchedule };
                                updated.editHistory.push({ date: new Date().toISOString(), user: user?.name || 'System', team: user?.team || 'System', field: 'Cập nhật dịch vụ', oldValue: '...', newValue: item.item.name || 'Chi tiết dịch vụ' });
                                onUpdateContract(updated);
                                if (googleDriveInfo.integration?.enabled) setTimeout(() => handleUpdateDriveFile(), 1000);
                                return updated;
                            });
                        }}
                        onRemoveListItem={(index) => {
                            if (!window.confirm("Bạn có chắc chắn muốn xóa dịch vụ này khỏi hợp đồng?")) return;
                            setLocalContract(prev => {
                                const removedItemName = prev.items[index]?.item.name || 'Dịch vụ';
                                const newItems = prev.items.filter((_, i) => i !== index);
                                const { totalAmount, totalDiscount, finalAmount } = calculateContractTotals(newItems, prev.cachedConfig);
                                const newSchedule = generatePaymentSchedule(finalAmount, prev.paymentHistory.reduce((s, p) => s + p.amount, 0), newItems, prev.cachedConfig, prev.creationDate);
                                const updated = { ...prev, items: newItems, totalAmount, totalDiscount, finalAmount, paymentSchedule: newSchedule };
                                updated.editHistory.push({ date: new Date().toISOString(), user: user?.name || 'System', team: user?.team || 'System', field: 'Xóa dịch vụ', oldValue: removedItemName, newValue: 'Đã xóa' });
                                onUpdateContract(updated);
                                if (googleDriveInfo.integration?.enabled) setTimeout(() => handleUpdateDriveFile(), 1000);
                                return updated;
                            });
                        }}

                        onDayCompletion={handleDayCompletion} // This now supports event day context
                        onOpenReturnModal={(dayKey, mode) => { setReturnModalData({ dayKey, mode }); if (mode === 'deferred') setIsReturnModalOpen(true); else setIsReturnModalOpen(true); }}
                        onAddItemClick={() => setIsSelectItemModalOpen(true)}
                        onUpdateContract={onUpdateContract}
                    />

                    <ContractSidebar
                        contract={localContract}
                        showFinancials={showFinancials}
                        canManageContract={canManageContract}
                        canCancelContract={canCancelContract}
                        canRestoreContract={canRestoreContract}
                        canDeleteContract={canDeleteContract}
                        isCancelled={isCancelled}
                        mainPackageItem={mainPackageItem}
                        showTracker={showTracker}
                        scheduleWithStatus={scheduleWithStatus}
                        onPaymentClick={() => {
                            setSuggestedPaymentAmount(undefined);
                            setSuggestedPaymentNote(undefined);
                            setIsPaymentModalOpen(true);
                        }}
                        onPaymentClickWithAmount={(amount, note) => {
                            setSuggestedPaymentAmount(amount);
                            setSuggestedPaymentNote(note);
                            setIsPaymentModalOpen(true);
                        }}
                        onCompleteClick={handleCompleteContract}
                        onCancelClick={() => setIsCancelModalOpen(true)}
                        onRestoreClick={handleRestoreContract}
                        onDeleteClick={handleDeleteContract}
                        onUpdateDrive={handleUpdateDriveFile}
                        activeFocusField={activeFocusField}
                    />

                    {/* HIDDEN CAPTURE AREA FOR DRIVE UPDATE */}
                    <div className="absolute top-0 left-0 overflow-hidden w-0 h-0 opacity-0 pointer-events-none">
                        <div id="hidden-contract-capture-update" style={{ width: '800px', backgroundColor: 'white' }}>
                            <PrintableContract contract={localContract} studioInfo={studioInfo} />
                        </div>
                    </div>
                </div>
            </div>
        </div>,
        document.body
    );
};

export default ContractDetailModal;
