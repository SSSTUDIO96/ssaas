
import React, { useState, useMemo, useEffect, useRef } from 'react';
import { StudioEventDayDetails, ComboPackage, SelectedItemCostume, SelectedContractItem, ItemReturnDecision, Contract, CostumeGroupStatus, InventoryItem, MakeupServiceSelection, PhotographyServiceSelection, CostumeServiceSelection, ReturnStatus, CostumeRoleKey, ExtraMakeupServiceAssignment, Staff } from '../../../../types';
import { DisplayField } from '../shared/DisplayField';
import { EditPencilYellowIcon, CheckBadgeIcon, CameraIcon, ClockIcon, MapPinIcon, GoogleDriveIcon, CopyIcon, CheckIcon, SearchIcon, CheckCircleIcon, UserGroupIcon, TshirtIcon, SparklesIcon, PhotoIcon } from '../shared/Icons';
import { getVietnamToday, getVietnamNowISOString } from '../../../../utils/dateUtils';
import { useInventory, usePersonnel } from '../../../../contexts/AppContext';
import ImageDetailLightbox from '../../../../components/ImageDetailLightbox';
import { InlineNoteEditor } from '../shared/InlineNoteEditor';
import WarningAlert from '../WarningAlert';
import { initialSingleServices } from '../../../../data/pricing/singleServices';
import CurrencyInput from '../../../../components/CurrencyInput';
import CostumeWorkflow from './CostumeWorkflow';
import { useAuth } from '../../../../contexts/AuthContext';
import { GroupedCostumeDisplay } from '../formSections/eventDay/shared/EventDayDisplayComponents';
import { removeDiacritics } from '../../../../utils/textUtils';
import { CollapsibleSection } from '../shared/LayoutComponents';
import CostumeSelectionModal from '../selectedItems/CostumeSelectionModal';
import { SelectedItemWithDates } from '../../../../types';
import { calculateContractTotals } from '../../../../utils/financialUtils';
import { useSettings } from '../../../../contexts/AppContext';

const formatDate = (dateString?: string): string => {
    if (!dateString) return '[CHƯA CÓ NGÀY]';
    try {
        const d = new Date(dateString);
        const timezoneOffset = d.getTimezoneOffset() * 60000;
        const localDate = new Date(d.getTime() + timezoneOffset);
        return localDate.toLocaleDateString('vi-VN');
    } catch {
        return dateString;
    }
};

const ReturnSummaryModal: React.FC<{ isOpen: boolean; onClose: () => void; dayDetails: StudioEventDayDetails; dayName: string; }> = ({ isOpen, onClose, dayDetails, dayName }) => {
    const summary = useMemo(() => {
        const result: { intact: any[]; damaged: any[]; processing: any[]; compensated: any[]; deferred: any[]; } = { intact: [], damaged: [], processing: [], compensated: [], deferred: [] };
        if (!dayDetails?.costumes) return result;
        const allCostumeGroups = Object.values(dayDetails.costumes).filter(g => typeof g === 'object' && g !== null);
        for (const group of allCostumeGroups) {
            let items: SelectedItemCostume[] | undefined;
            if (Array.isArray(group)) { items = group as SelectedItemCostume[]; } else if ('items' in (group as any)) { items = (group as CostumeServiceSelection).items; }
            if (!items) continue;
            for (const item of items) {
                if (!item.returnLog) continue;
                item.returnLog.forEach(log => {
                    if (!log) return;
                    const itemInfo = { name: item.name, size: item.size };
                    switch (log.condition) {
                        case 'nguyen-ven': result.intact.push({ ...itemInfo, newLocation: log.newLocation }); break;
                        case 'ban-nhe': result.processing.push({ ...itemInfo, notes: log.notes }); break;
                        case 'hu-hong': result.damaged.push({ ...itemInfo, notes: log.notes, compensationAmount: log.compensationAmount }); break;
                        case 'thieu': if (log.action === 'compensate') { result.compensated.push({ ...itemInfo, notes: log.notes, compensationAmount: log.compensationAmount }); } else { result.deferred.push({ ...itemInfo, notes: log.notes, depositAmount: log.depositAmount, newReturnDate: log.newReturnDate }); } break;
                        case 'mat': result.compensated.push({ ...itemInfo, notes: log.notes || 'Khách làm mất', compensationAmount: log.compensationAmount }); break;
                    }
                });
            }
        }
        return result;
    }, [dayDetails]);
    if (!isOpen) return null;
    const renderSection = (title: string, items: any[], colorClass: string, renderItem: (item: any, index: number) => React.ReactNode) => {
        if (!items || items.length === 0) return null;
        return (<div><h5 className={`font-semibold ${colorClass}`}>{title} ({items.length})</h5><ul className="list-disc list-inside pl-4 text-sm space-y-2 mt-1">{items.map(renderItem)}</ul></div>);
    };
    return (<div className="fixed inset-0 bg-black bg-opacity-60 z-[70] flex justify-center items-center p-4" onClick={onClose}><div className="bg-app-card rounded-lg shadow-xl w-full max-w-2xl" onClick={e => e.stopPropagation()}><div className="p-4 border-b border-app"><h3 className="text-xl font-bold text-app-primary">Chi tiết Trả đồ - {dayName}</h3></div><div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">{renderSection('Đã cất vào kho (Nguyên vẹn)', summary.intact, 'text-green-600', (item, i) => (<li key={i}>{item.name} (Size: {item.size || 'N/A'}) - Vị trí mới: <strong>{item.newLocation || 'N/A'}</strong></li>))}{renderSection('Đem đi xử lý (Bẩn nhẹ)', summary.processing, 'text-blue-600', (item, i) => (<li key={i}>{item.name} (Size: {item.size || 'N/A'}) {item.notes && <span className="italic text-xs">- {item.notes}</span>}</li>))}{renderSection('Hư hỏng (Cần bồi thường)', summary.damaged, 'text-red-600', (item, i) => (<li key={i}>{item.name} (Size: {item.size || 'N/A'}){item.notes && <p className="text-xs italic pl-4">Lý do: {item.notes}</p>}{item.compensationAmount > 0 && <p className="text-xs pl-4">Bồi thường: <strong className="font-mono">{item.compensationAmount.toLocaleString('vi-VN')} đ</strong></p>}</li>))}{renderSection('Thiếu (Bồi thường)', summary.compensated, 'text-red-600', (item, i) => (<li key={i}>{item.name} (Size: {item.size || 'N/A'}){item.notes && <p className="text-xs italic pl-4">Lý do: {item.notes}</p>}{item.compensationAmount > 0 && <p className="text-xs pl-4">Bồi thường: <strong className="font-mono">{item.compensationAmount.toLocaleString('vi-VN')} đ</strong></p>}</li>))}{renderSection('Thiếu (Hẹn trả bù)', summary.deferred, 'text-orange-600', (item, i) => (<li key={i}>{item.name} (Size: {item.size || 'N/A'}){item.newReturnDate && <p className="text-xs pl-4">Ngày hẹn trả: <strong>{formatDate(item.newReturnDate)}</strong></p>}{item.depositAmount > 0 && <p className="text-xs pl-4">Tiền cọc: <strong className="font-mono">{item.depositAmount.toLocaleString('vi-VN')} đ</strong></p>}</li>))}</div><div className="flex justify-end p-4 bg-app-bg/50 border-t border-app"><button type="button" onClick={onClose} className="px-6 py-2 text-sm rounded-md bg-gray-200">Đóng</button></div></div></div>);
};

// --- IMPLEMENTED DISPLAY COMPONENTS ---

const MakeupDisplay: React.FC<{
    details: MakeupServiceSelection;
    memberInfo: any;
    onEditRequest: (fieldId: string) => void;
    dayKey: string;
    isCompact?: boolean;
    canEdit: boolean;
}> = ({ details, memberInfo, onEditRequest, dayKey, isCompact, canEdit }) => {
    const { staffList } = usePersonnel();
    const staffName = details.staffId ? (staffList.find(s => s.id === details.staffId)?.name || 'Unknown') : 'Chưa phân công';

    const getLocationText = () => {
        if (details.locationType === 'studio') return 'Tại Studio';
        if (details.locationType === 'home_bride') return `Nhà Gái (${memberInfo.brideAddress || '...'})`;
        if (details.locationType === 'home_groom') return `Nhà Trai (${memberInfo.groomAddress || '...'})`;
        return `Khác: ${details.otherLocationAddress || ''}`;
    };

    return (
        <div className="space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <DisplayField label="Phụ trách chính" value={staffName} onEdit={canEdit ? () => onEditRequest(`${dayKey}.makeup.staffId`) : undefined}>
                    <span className={`font-semibold ${details.staffId ? 'text-app-primary' : 'text-red-500 italic'}`}>{staffName}</span>
                </DisplayField>
                <DisplayField label="Thời gian" value={`${details.startTime || '??'} - ${details.endTime || '??'}`} onEdit={canEdit ? () => onEditRequest(`${dayKey}.makeup.startTime`) : undefined} />
                <div className="col-span-1 md:col-span-2">
                    <DisplayField label="Địa điểm" value={getLocationText()} onEdit={canEdit ? () => onEditRequest(`${dayKey}.makeup.locationType`) : undefined} />
                </div>
            </div>

            {/* Extra Services List */}
            {details.extraServices && details.extraServices.length > 0 && (
                <div className="mt-2 pt-2 border-t border-dashed border-rose-200">
                    <p className="text-xs font-bold text-rose-500 uppercase mb-1">Makeup Thêm (Mẹ / Khách):</p>
                    <ul className="space-y-1">
                        {details.extraServices.map((es, idx) => {
                            const sName = initialSingleServices.find(s => s.id === es.serviceId)?.name || 'Dịch vụ';
                            const staff = es.staffId ? staffList.find(s => s.id === es.staffId)?.name : 'Chưa xếp';
                            return (
                                <li key={idx} className="text-xs flex justify-between bg-white/50 p-1.5 rounded">
                                    <span>• {sName} (x{es.quantity || 1})</span>
                                    <span className="font-medium text-gray-600">{staff}</span>
                                </li>
                            )
                        })}
                    </ul>
                </div>
            )}
        </div>
    );
};

const PhotographyDisplay: React.FC<{
    details: PhotographyServiceSelection;
    isInPackage: boolean;
    memberInfo: any;
    onEditRequest: (fieldId: string) => void;
    dayKey: string;
    canEdit: boolean;
}> = ({ details, isInPackage, memberInfo, onEditRequest, dayKey, canEdit }) => {
    const { staffList } = usePersonnel();
    const staffName = details.staffId ? (staffList.find(s => s.id === details.staffId)?.name || 'Unknown') : 'Chưa phân công';

    const getLocationText = () => {
        if (details.locationType === 'groom_home') return `Tại nhà Trai`;
        if (details.locationType === 'bride_home') return `Tại nhà Gái`;
        if (details.locationType === 'groom_to_bride') return `Nhà Trai -> Nhà Gái`;
        if (details.locationType === 'bride_to_groom') return `Nhà Gái -> Nhà Trai`;
        return `Khác: ${details.otherLocationAddress || ''}`;
    };

    return (
        <div className="space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <DisplayField label="Phụ trách chính" value={staffName} onEdit={canEdit ? () => onEditRequest(`${dayKey}.photography.staffId`) : undefined}>
                    <span className={`font-semibold ${details.staffId ? 'text-app-primary' : 'text-red-500 italic'}`}>{staffName}</span>
                </DisplayField>
                <DisplayField label="Thời gian" value={`${details.startTime || '??'} - ${details.endTime || '??'}`} onEdit={canEdit ? () => onEditRequest(`${dayKey}.photography.startTime`) : undefined} />
                <div className="col-span-1 md:col-span-2">
                    <DisplayField label="Lộ trình/Địa điểm" value={getLocationText()} onEdit={canEdit ? () => onEditRequest(`${dayKey}.photography.locationType`) : undefined} />
                </div>
            </div>

            {/* Drive Links */}
            {(details.driveLinks?.original || details.driveLinks?.edited) && (
                <div className="mt-2 pt-2 border-t border-dashed border-cyan-200">
                    {details.driveLinks.original && (
                        <div className="flex gap-2 items-center text-xs mb-1">
                            <span className="font-bold text-gray-500 w-16">Link Gốc:</span>
                            <a href={details.driveLinks.original} target="_blank" rel="noreferrer" className="text-blue-600 hover:underline truncate flex-1">{details.driveLinks.original}</a>
                        </div>
                    )}
                    {details.driveLinks.edited && (
                        <div className="flex gap-2 items-center text-xs">
                            <span className="font-bold text-gray-500 w-16">Link Sửa:</span>
                            <a href={details.driveLinks.edited} target="_blank" rel="noreferrer" className="text-blue-600 hover:underline truncate flex-1">{details.driveLinks.edited}</a>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};


interface EventDaysDisplayProps {
    contract: Contract;
    onEditRequest: (fieldId: string) => void;
    onUpdateContract: (contract: Contract) => void;
    onOpenReturnModal: (dayKey: 'engagementDay' | 'weddingDay', mode: 'primary' | 'deferred') => void;
    canEditProcess?: boolean;
    canEditMakeup?: boolean;
    canEditCostumes?: boolean;
    canEditPhoto?: boolean;
    onConfirmCompletion?: (context: 'engagementDay' | 'weddingDay', team: 'Photo' | 'Makeup' | 'Reception', staffId?: number) => void;
    showFinancials?: boolean;
    focusField?: string | null;
}

const EventDaysDisplay: React.FC<EventDaysDisplayProps> = ({ contract, onEditRequest, onUpdateContract, onOpenReturnModal, canEditProcess, canEditMakeup, canEditCostumes, canEditPhoto, onConfirmCompletion, showFinancials = true, focusField }) => {
    const mainPackageItem = contract.items.find(i => i.type === 'Gói Combo');
    const { inventoryItems } = useInventory();
    const { staffList } = usePersonnel();
    const [lightboxItem, setLightboxItem] = useState<InventoryItem | null>(null);
    const [summaryModalState, setSummaryModalState] = useState<{ isOpen: boolean; dayKey: 'engagementDay' | 'weddingDay' | null }>({ isOpen: false, dayKey: null });
    const { user, checkPermission } = useAuth();

    // Manage local expanded state for view mode - DEFAULT OPEN
    const [expandedDays, setExpandedDays] = useState<{ engagementDay: boolean, weddingDay: boolean }>({ engagementDay: true, weddingDay: true });
    const containerRef = useRef<HTMLDivElement>(null);

    const isDirector = checkPermission(undefined, ['Giám Đốc', 'Phó giám đốc']);

    // NEW: Costume Selection Modal State for Direct Selection
    const [costumeModalState, setCostumeModalState] = useState<{
        isOpen: boolean;
        dayKey: 'engagementDay' | 'weddingDay' | null;
        costumeKey: CostumeRoleKey | 'extraRentals' | 'all' | null;
        selMode: 'single' | 'multi-quantity';
        mode: 'selection' | 'rent-more';
    }>({ isOpen: false, dayKey: null, costumeKey: null, selMode: 'single', mode: 'selection' });

    const { surchargeRates } = useSettings();

    // Determine available tabs based on user role
    const availableTabs = useMemo(() => {
        const allTabs = [
            { id: 'Tất cả', label: 'Tất cả' },
            { id: 'Makeup', label: 'Makeup' },
            { id: 'Trang phục', label: 'Trang phục' },
            { id: 'Chụp Ảnh', label: 'Chụp Ảnh' },
        ];

        if (checkPermission(['Sale'], ['Giám Đốc', 'Phó giám đốc', 'Leader'])) {
            return allTabs;
        }

        if (user?.team === 'Photo') return allTabs.filter(t => t.id === 'Chụp Ảnh');
        if (user?.team === 'Makeup') return allTabs.filter(t => t.id === 'Makeup');
        if (user?.team === 'Lễ Tân') return allTabs.filter(t => t.id === 'Trang phục');

        return allTabs;
    }, [user, checkPermission]);

    const [activeTab, setActiveTab] = useState(availableTabs[0].id);

    // --- AUTO SWITCH TAB & EXPAND BASED ON FOCUS FIELD ---
    useEffect(() => {
        if (focusField) {
            let targetDay: 'engagementDay' | 'weddingDay' | null = null;
            if (focusField.startsWith('engagementDay')) targetDay = 'engagementDay';
            else if (focusField.startsWith('weddingDay')) targetDay = 'weddingDay';

            if (targetDay) {
                setExpandedDays(prev => ({ ...prev, [targetDay!]: true }));

                // If focusing on completion status, switch to relevant tab if hidden, but 'Tất cả' works fine.
                if (focusField.includes('completionStatus')) {
                    // Keep current tab or switch to 'Tất cả' to ensure visibility
                    if (activeTab !== 'Tất cả') setActiveTab('Tất cả');
                } else if (focusField.includes('costumes') || focusField.includes('pickupDate') || focusField.includes('returnDate')) {
                    if (availableTabs.some(t => t.id === 'Trang phục')) setActiveTab('Trang phục');
                } else if (focusField.includes('makeup')) {
                    if (availableTabs.some(t => t.id === 'Makeup')) setActiveTab('Makeup');
                } else if (focusField.includes('photography')) {
                    if (availableTabs.some(t => t.id === 'Chụp Ảnh')) setActiveTab('Chụp Ảnh');
                }

                // Scroll Logic
                setTimeout(() => {
                    const element = containerRef.current?.querySelector<HTMLElement>(`[data-focus-id="${focusField}"]`);
                    if (element) {
                        element.scrollIntoView({ behavior: 'smooth', block: 'center' });
                        element.classList.add('field-highlight');
                        setTimeout(() => element.classList.remove('field-highlight'), 2000);
                    }
                }, 300);
            }
        }
    }, [focusField, availableTabs]);

    useEffect(() => {
        if (!availableTabs.find(t => t.id === activeTab)) {
            setActiveTab(availableTabs[0].id);
        }
    }, [availableTabs, activeTab]);

    if (!mainPackageItem) return null;

    if (!mainPackageItem.studioWeddingDetails) {
        return (
            <div className="p-6 text-center text-gray-400 bg-gray-50 dark:bg-gray-800 rounded-lg border border-dashed border-gray-200 dark:border-gray-700 italic">
                Gói dịch vụ này không có lịch trình Ngày tổ chức (Ăn hỏi/Cưới).
            </div>
        );
    }

    const pkg = mainPackageItem.item as ComboPackage;
    const { engagementDay, weddingDay } = mainPackageItem.studioWeddingDetails;

    const days = [
        { key: 'engagementDay', name: 'Ngày Ăn Hỏi', details: engagementDay, pkgDetails: pkg.eventDays?.engagement },
        { key: 'weddingDay', name: 'Ngày Cưới', details: weddingDay, pkgDetails: pkg.eventDays?.wedding }
    ].filter(day => day.details && day.details.date);

    // --- STAFF CONFIRMATION HANDLER ---
    const handleStaffCompletion = (dayKey: 'engagementDay' | 'weddingDay', team: 'Photo' | 'Makeup' | 'Reception', specificStaffId: number) => {
        if (!user || !onConfirmCompletion) return;
        onConfirmCompletion(dayKey, team, specificStaffId);
    };

    // --- DIRECT COSTUME SELECTION HANDLER ---
    const handleOpenDirectCostumeModal = (dayKey: 'engagementDay' | 'weddingDay') => {
        setCostumeModalState({
            isOpen: true,
            dayKey,
            costumeKey: 'all',
            selMode: 'multi-quantity',
            mode: 'selection'
        });
    };

    const handleSaveCostumeSelection = (selectedItems: SelectedItemWithDates[]) => {
        if (!costumeModalState.dayKey || !mainPackageItem?.studioWeddingDetails) return;

        const updatedContract = JSON.parse(JSON.stringify(contract));
        const updatedMainItem = updatedContract.items.find((i: SelectedContractItem) => i.type === 'Gói Combo');
        if (!updatedMainItem?.studioWeddingDetails) return;

        const currentDay = updatedMainItem.studioWeddingDetails[costumeModalState.dayKey];

        // Convert SelectedItemWithDates to SelectedItemCostume
        const newCostumes: SelectedItemCostume[] = selectedItems.map(item => ({
            inventoryItemId: item.inventoryItemId,
            variantId: item.variantId,
            name: item.name,
            size: item.size,
            quantity: item.quantity || 1,
            status: 'Chưa chuẩn bị' as CostumeGroupStatus,
            rentalPrice: item.rentalPrice || 0,
            source: 'extraRentals'
        }));

        // Add to extraRentals
        if (!currentDay.costumes.extraRentals) {
            currentDay.costumes.extraRentals = [];
        }
        currentDay.costumes.extraRentals.push(...newCostumes);

        // Recalculate financials
        const { totalAmount, totalDiscount, finalAmount } = calculateContractTotals(updatedContract.items, surchargeRates);
        updatedContract.totalAmount = totalAmount;
        updatedContract.totalDiscount = totalDiscount;
        updatedContract.finalAmount = finalAmount;

        // Add edit history
        updatedContract.editHistory = updatedContract.editHistory || [];
        updatedContract.editHistory.push({
            date: new Date().toISOString(),
            user: user?.name || 'Staff',
            team: user?.team || 'System',
            field: `Thêm trang phục (${costumeModalState.dayKey === 'engagementDay' ? 'Ăn hỏi' : 'Cưới'})`,
            oldValue: '',
            newValue: `Thêm ${newCostumes.length} món: ${newCostumes.map(c => c.name).join(', ')}`
        });

        onUpdateContract(updatedContract);
        setCostumeModalState({ isOpen: false, dayKey: null, costumeKey: null, selMode: 'single', mode: 'selection' });
    };


    // --- TIME VALIDATION HELPER ---
    const checkTimeConstraint = (date: string | undefined, endTime: string | undefined, team: string): { allowed: boolean, message?: string } => {
        if (!date || !endTime) return { allowed: false, message: 'Chưa có giờ' };

        const endDateTime = new Date(`${date}T${endTime}`);
        const bufferMinutes = 30; // Unified to 30 mins as requested
        const allowedTime = new Date(endDateTime.getTime() - bufferMinutes * 60000);
        const now = new Date();

        if (now < allowedTime) {
            return {
                allowed: false,
                message: `Mở lúc ${allowedTime.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}`
            };
        }
        return { allowed: true };
    };

    const renderCompletionButton = (dayKey: 'engagementDay' | 'weddingDay', details: any, team: 'Photo' | 'Makeup') => {
        const assignedStaffIds = new Set<number>();

        // Collect IDs
        if (team === 'Photo') {
            if (details.photography.staffId) assignedStaffIds.add(details.photography.staffId);
        } else if (team === 'Makeup') {
            if (details.makeup.staffId) assignedStaffIds.add(details.makeup.staffId);
            details.makeup.extraServices?.forEach((es: any) => {
                if (es.staffId) assignedStaffIds.add(es.staffId);
                es.assignments?.forEach((ass: any) => {
                    if (ass.staffId) assignedStaffIds.add(ass.staffId);
                });
            });
        }

        const staffListToRender = Array.from(assignedStaffIds).map(id => staffList.find(s => s.id === id)).filter(Boolean) as Staff[];

        if (staffListToRender.length === 0) {
            // Fallback for Director to see empty state or force complete
            if (!isDirector) return null;
        }

        // Helper to resolve specific address string
        const getMakeupLocationString = (locType: string | undefined, otherAddr: string | undefined) => {
            if (!locType || locType === 'studio') return 'Tại Studio';

            const memInfo = mainPackageItem?.memberInfo || {};

            if (locType === 'home_bride') {
                const addr = memInfo.brideAddress || contract.customerInfo.address;
                return addr ? `Nhà Gái: ${addr}` : 'Nhà Gái';
            }
            if (locType === 'home_groom') {
                const addr = memInfo.groomAddress;
                return addr ? `Nhà Trai: ${addr}` : 'Nhà Trai';
            }
            if (locType === 'other') {
                return otherAddr ? `Khác: ${otherAddr}` : 'Địa điểm khác';
            }
            return 'Chưa xác định';
        };

        return (
            <div className="mt-3 space-y-2" data-focus-id={`${dayKey}.completionStatus`}>
                {staffListToRender.map(staff => {
                    const isAssigned = user?.id === staff.id;
                    const canConfirm = isAssigned || isDirector;
                    const statusKey = `${team.toLowerCase()}_${staff.id}`;
                    const isDone = details.completionStatus?.detailStatus?.[statusKey] || details.completionStatus?.[team];

                    // --- COLLECT TASKS FOR THIS STAFF & CHECK TIME ---
                    const tasks: { role: string; time: string; location: string; endTime?: string }[] = [];

                    // 1. Check Main Makeup
                    if (team === 'Makeup' && details.makeup.staffId === staff.id) {
                        const loc = getMakeupLocationString(details.makeup.locationType, details.makeup.otherLocationAddress);
                        tasks.push({
                            role: 'Cô dâu',
                            time: `${details.makeup.startTime || '?'} - ${details.makeup.endTime || '?'}`,
                            location: loc,
                            endTime: details.makeup.endTime
                        });
                    }

                    // 2. Check Extra Services
                    if (team === 'Makeup') {
                        details.makeup.extraServices?.forEach((es: any) => {
                            // Resolve effective location for extra service
                            let effectiveLocType = es.locationType;
                            let effectiveOtherAddr = es.otherLocationAddress;

                            if (es.locationType === 'sync') {
                                effectiveLocType = details.makeup.locationType;
                                effectiveOtherAddr = details.makeup.otherLocationAddress;
                            }

                            const locStr = getMakeupLocationString(effectiveLocType, effectiveOtherAddr);
                            const targetName = es.target === 'bride_mother' ? 'Mẹ Cô dâu' : (es.target === 'groom_mother' ? 'Mẹ Chú rể' : 'Khách lẻ');

                            if (es.staffId === staff.id) {
                                tasks.push({
                                    role: targetName,
                                    time: `${es.startTime || details.makeup.startTime || '?'} - ${es.endTime || details.makeup.endTime || '?'}`,
                                    location: locStr,
                                    endTime: es.endTime || details.makeup.endTime
                                });
                            }
                            es.assignments?.forEach((ass: any) => {
                                if (ass.staffId === staff.id) {
                                    tasks.push({
                                        role: `${targetName} (Phụ)`,
                                        time: `${ass.startTime || es.startTime || '?'} - ${ass.endTime || es.endTime || '?'}`,
                                        location: locStr,
                                        endTime: ass.endTime || es.endTime
                                    });
                                }
                            });
                        });
                    }

                    // 3. Check Photo
                    if (team === 'Photo' && details.photography.staffId === staff.id) {
                        let loc = 'Chưa xác định';
                        if (details.photography.locationType?.includes('home')) loc = 'Tại Tư gia';
                        else if (details.photography.locationType === 'groom_to_bride') loc = 'Trai -> Gái';
                        else if (details.photography.locationType === 'bride_to_groom') loc = 'Gái -> Trai';
                        else if (details.photography.locationType === 'other') loc = `Địa điểm: ${details.photography.otherLocationAddress || 'Khác'}`;

                        tasks.push({
                            role: 'Chụp chính',
                            time: `${details.photography.startTime || '?'} - ${details.photography.endTime || '?'}`,
                            location: loc,
                            endTime: details.photography.endTime
                        });
                    }

                    // --- TIME CONSTRAINT CHECK ---
                    let latestEndTime = '';
                    tasks.forEach(t => {
                        if (t.endTime && t.endTime > latestEndTime) latestEndTime = t.endTime;
                    });

                    const { allowed: isTimeAllowed, message: timeMsg } = checkTimeConstraint(details.date, latestEndTime, team);

                    // Director override: If director, disable check is ignored for time/tasks
                    const isDisabled = !canConfirm || (!isDone && !isDirector && (tasks.length === 0 || !isTimeAllowed));

                    return (
                        <div key={staff.id} className={`flex flex-col p-3 border rounded-md ${isDone ? 'bg-green-50 border-green-200' : 'bg-white border-dashed border-gray-300'}`}>
                            <div className="flex justify-between items-start mb-2">
                                <div className="flex items-center gap-2">
                                    <img src={staff.avatarUrl} className="w-8 h-8 rounded-full" alt="" />
                                    <div>
                                        <span className="font-bold text-sm text-gray-800 dark:text-gray-200">{staff.name}</span>
                                        <span className="text-gray-500 block text-[10px] uppercase font-bold tracking-wider">{team}</span>
                                    </div>
                                </div>

                                <div className="flex flex-col items-end gap-1">
                                    {isDone ? (
                                        <div className="flex flex-col items-end">
                                            <span className="text-xs font-bold text-green-600 flex items-center gap-1 bg-white px-2 py-1 rounded border border-green-200">
                                                <CheckBadgeIcon className="h-4 w-4" /> Xong
                                            </span>
                                            {details.completionStatus?.completedAt?.[team] && (
                                                <div className="mt-1 text-right">
                                                    <p className="text-[10px] text-gray-500">
                                                        {new Date(details.completionStatus.completedAt[team]).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' })}
                                                    </p>
                                                    {details.completionStatus?.completedBy?.[team] && (
                                                        <p className="text-[10px] text-gray-400">
                                                            bởi <span className="font-semibold">{details.completionStatus.completedBy[team]}</span>
                                                        </p>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    ) : (
                                        <button
                                            onClick={() => handleStaffCompletion(dayKey, team, staff.id)}
                                            disabled={isDisabled}
                                            className={`text-xs px-3 py-1.5 rounded shadow-sm font-bold transition-all ${isDisabled
                                                ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
                                                : 'bg-blue-600 text-white hover:bg-blue-700'
                                                }`}
                                        >
                                            Xác nhận
                                        </button>
                                    )}
                                    {!isTimeAllowed && !isDone && !isDirector && (
                                        <span className="text-[9px] text-red-500 flex items-center gap-1">
                                            <ClockIcon className="h-3 w-3" /> {timeMsg}
                                        </span>
                                    )}
                                </div>
                            </div>

                            {/* Task List Details */}
                            {tasks.length > 0 && (
                                <div className="space-y-1 mt-1 border-t border-gray-100 pt-2">
                                    {tasks.map((t, idx) => (
                                        <div key={idx} className="flex items-center justify-between text-xs text-gray-600 bg-gray-50 p-1.5 rounded">
                                            <span className="font-bold text-blue-600">{t.role}</span>
                                            <div className="flex gap-3">
                                                <span className="flex items-center gap-1"><ClockIcon className="h-3 w-3 text-gray-400" /> {t.time}</span>
                                                <span className="flex items-center gap-1"><MapPinIcon className="h-3 w-3 text-gray-400" /> {t.location}</span>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>
        );
    };

    return (
        <>
            <div className="space-y-4" ref={containerRef}>
                {summaryModalState.isOpen && summaryModalState.dayKey && (
                    <ReturnSummaryModal
                        isOpen={summaryModalState.isOpen}
                        onClose={() => setSummaryModalState({ isOpen: false, dayKey: null })}
                        dayDetails={(mainPackageItem.studioWeddingDetails as any)[summaryModalState.dayKey]}
                        dayName={summaryModalState.dayKey === 'engagementDay' ? 'Ngày Ăn Hỏi' : 'Ngày Cưới'}
                    />
                )}
                {lightboxItem && (
                    <ImageDetailLightbox
                        isOpen={!!lightboxItem}
                        onClose={() => setLightboxItem(null)}
                        imageUrl={lightboxItem.imageUrl}
                        title={lightboxItem.name}
                        subtitle={`Mã: ${lightboxItem.id}`}
                        details={showFinancials ? [{ label: 'Giá thuê', value: `${lightboxItem.rentalPrice.toLocaleString('vi-VN')} đ` }] : []}
                        variant="gallery"
                    />
                )}
                <div className="border-b border-app">
                    <nav className="-mb-px flex space-x-6 overflow-x-auto" aria-label="Tabs">
                        {availableTabs.map(tab => (
                            <button key={tab.id} onClick={() => setActiveTab(tab.id)} className={`whitespace-nowrap pb-2 px-1 border-b-2 font-medium text-sm transition-colors ${activeTab === tab.id ? 'border-[var(--color-accent-500)] text-[var(--color-accent-600)]' : 'border-transparent text-app-secondary hover:text-app-primary'}`}>{tab.label}</button>
                        ))}
                    </nav>
                </div>

                <div className="space-y-6">
                    {days.map(({ key, name, details, pkgDetails }) => {
                        const isFocusTarget = focusField ? focusField.startsWith(key) : false;
                        const dayKey = key as 'engagementDay' | 'weddingDay';
                        const isPhotoActive = details.photography?.useService;
                        // Force open if user selects specific tab or it was expanded previously
                        const isOpen = expandedDays[dayKey];

                        return (
                            <CollapsibleSection
                                key={key}
                                title={`${name} - ${formatDate(details.date)}`}
                                isOpen={isOpen}
                                onToggle={() => setExpandedDays(prev => ({ ...prev, [dayKey]: !prev[dayKey] }))}
                                className="bg-white dark:bg-gray-800"
                            >
                                {(activeTab === 'Tất cả' || activeTab === 'Makeup') && details.makeup.useService && (
                                    <div className="p-4 bg-rose-50 dark:bg-rose-900/20 rounded-lg border border-rose-100 dark:border-rose-800 mt-4">
                                        <div className="flex justify-between items-center mb-2">
                                            <h6 className="font-semibold text-rose-800 dark:text-rose-200">Hạng mục Makeup</h6>
                                            {canEditMakeup && (
                                                <button
                                                    onClick={() => onEditRequest(`${key}.makeup`)}
                                                    className="text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 px-3 py-1.5 rounded-md shadow-sm flex items-center gap-1"
                                                >
                                                    <EditPencilYellowIcon className="h-3 w-3 text-white" />
                                                    Cập nhật
                                                </button>
                                            )}
                                        </div>
                                        <MakeupDisplay details={details.makeup} memberInfo={mainPackageItem.memberInfo} onEditRequest={onEditRequest} dayKey={dayKey} isCompact={activeTab === 'Tất cả'} canEdit={canEditMakeup} />
                                        {renderCompletionButton(dayKey, details, 'Makeup')}
                                    </div>
                                )}

                                {(activeTab === 'Tất cả' || activeTab === 'Chụp Ảnh') && isPhotoActive && (
                                    <div className="p-4 bg-cyan-50 dark:bg-cyan-900/20 rounded-lg border border-cyan-100 dark:border-cyan-800 mt-4">
                                        <div className="flex justify-between items-center mb-2">
                                            <h6 className="font-semibold text-cyan-800 dark:text-cyan-200">Hạng mục Chụp Ảnh</h6>
                                            {canEditPhoto && (
                                                <button
                                                    onClick={() => onEditRequest(`${key}.photography`)}
                                                    className="text-xs font-bold text-white bg-cyan-600 hover:bg-cyan-700 px-3 py-1.5 rounded-md shadow-sm flex items-center gap-1"
                                                >
                                                    <EditPencilYellowIcon className="h-3 w-3 text-white" />
                                                    Cập nhật
                                                </button>
                                            )}
                                        </div>
                                        <PhotographyDisplay details={details.photography} isInPackage={!!pkgDetails?.photography} memberInfo={mainPackageItem.memberInfo} onEditRequest={onEditRequest} dayKey={dayKey} canEdit={canEditPhoto} />
                                        {renderCompletionButton(dayKey, details, 'Photo')}
                                    </div>
                                )}

                                {(activeTab === 'Tất cả' || activeTab === 'Trang phục') && (
                                    <div className="p-4 bg-violet-50 dark:bg-violet-900/20 rounded-lg border border-violet-100 dark:border-violet-800 mt-4">
                                        <div className="flex justify-between items-center mb-2">
                                            <h6 className="font-semibold text-violet-800 dark:text-violet-200">Hạng mục Trang phục</h6>
                                            <div className="flex items-center gap-2">
                                                {canEditCostumes && (
                                                    <button
                                                        onClick={() => onEditRequest(`${key}.costumes`)}
                                                        className="text-xs font-bold text-white bg-violet-600 hover:bg-violet-700 px-3 py-1.5 rounded-md shadow-sm flex items-center gap-1"
                                                    >
                                                        <EditPencilYellowIcon className="h-3 w-3 text-white" />
                                                        Sửa / Chọn đồ
                                                    </button>
                                                )}
                                                <button onClick={() => setSummaryModalState({ isOpen: true, dayKey: dayKey })} className="text-xs text-violet-600 hover:underline font-semibold">Xem chi tiết Trả đồ</button>
                                            </div>
                                        </div>
                                        <DisplayField label="Ngày lấy đồ" value={formatDate(details.pickupDate)} onEdit={canEditCostumes ? () => onEditRequest(`${key}.pickupDate`) : undefined} />
                                        <DisplayField label="Ngày trả đồ" value={formatDate(details.returnDate)} onEdit={canEditCostumes ? () => onEditRequest(`${key}.returnDate`) : undefined} />
                                        <DisplayField
                                            label="Lễ tân phụ trách"
                                            value={staffList.find(s => s.id === details.receptionStaffId)?.name || 'Chưa phân công'}
                                            onEdit={canEditCostumes ? () => onEditRequest(`${key}.receptionStaffId`) : undefined}
                                        />

                                        <div className="mt-4 pt-4 border-t border-dashed border-app/50">
                                            <h6 className="font-semibold text-violet-800 dark:text-violet-200 text-sm mb-2">Danh sách trang phục:</h6>
                                            {(() => {
                                                const allCostumes = [
                                                    ...(details.costumes.bride?.items || []),
                                                    ...(details.costumes.groom?.items || []),
                                                    ...(details.costumes.groomsmen?.items || []),
                                                    ...(details.costumes.bridesmaids?.items || []),
                                                    ...(details.costumes.extraRentals || [])
                                                ];

                                                if (allCostumes.length === 0) {
                                                    return <p className="text-xs italic text-gray-500">Chưa chọn trang phục nào.</p>;
                                                }

                                                const maxBrideValue = (pkg.eventDays as any)?.[key === 'engagementDay' ? 'engagement' : 'wedding']?.maxBrideDressValue || 0;

                                                return (
                                                    <GroupedCostumeDisplay
                                                        items={allCostumes}
                                                        readOnly={true}
                                                        isRental={true}
                                                        smartPriceDisplay={true}
                                                        maxBrideDressValue={key === 'weddingDay' ? maxBrideValue : 0}
                                                        showFinancials={showFinancials}
                                                    />
                                                );
                                            })()}
                                        </div>

                                        <div className="mt-4 pt-4 border-t border-dashed border-app/50">
                                            <CostumeWorkflow
                                                contract={contract}
                                                dayKey={dayKey}
                                                onUpdateContract={onUpdateContract}
                                                onEditRequest={onEditRequest}
                                                canEditProcess={canEditProcess}
                                                onConfirmCompletion={onConfirmCompletion}
                                                dayDetails={details}
                                                showFinancials={showFinancials}
                                            />
                                        </div>
                                    </div>
                                )}
                            </CollapsibleSection>
                        )
                    })}
                </div>
            </div>

            {/* Costume Selection Modal */}
            {
                costumeModalState.isOpen && costumeModalState.dayKey && (
                    <CostumeSelectionModal
                        isOpen={costumeModalState.isOpen}
                        onClose={() => setCostumeModalState({ isOpen: false, dayKey: null, costumeKey: null, selMode: 'single', mode: 'selection' })}
                        onSave={handleSaveCostumeSelection}
                        selectionMode={costumeModalState.selMode}
                        mode={costumeModalState.mode}
                        alreadySelected={[]}
                        usageContext={{
                            contractId: contract.id,
                            startDate: mainPackageItem?.studioWeddingDetails?.[costumeModalState.dayKey]?.pickupDate || '',
                            endDate: mainPackageItem?.studioWeddingDetails?.[costumeModalState.dayKey]?.returnDate || ''
                        }}
                    />
                )
            }
        </>
    );
}
export default EventDaysDisplay;

