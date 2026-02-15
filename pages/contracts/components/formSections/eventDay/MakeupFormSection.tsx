
import React, { useState, useMemo, useRef, useEffect } from 'react';
import CurrencyInput from '../../../../../components/CurrencyInput';
import { MakeupServiceSelection, Staff, SingleService, ExtraMakeupService, ExtraMakeupServiceAssignment } from '../../../../../types';
import { usePersonnel } from '../../../../../contexts/AppContext';
import { initialSingleServices } from '../../../../../data/pricing/singleServices';
import SmartSearchSelect from '../../../../../components/SmartSearchSelect';
import { TimeInput } from '../../shared/FormControls';
import { useAuth } from '../../../../../contexts/AuthContext';
import AddressInputWithMap from '../../shared/AddressInputWithMap';
import { useSettings } from '../../../../../contexts/AppContext';
import StaffConflictAlert from '../../../../../components/StaffConflictAlert';

const AddExtraMakeupServiceModal: React.FC<{
    isOpen: boolean;
    onClose: () => void;
    onAdd: (serviceId: string) => void;
}> = ({ isOpen, onClose, onAdd }) => {
    // FIX: So sánh không phân biệt hoa thường
    const allMakeupServices = initialSingleServices.filter(s =>
        s.category === 'Makeup' &&
        (s.name.toLowerCase().includes('người nhà') || s.name.toLowerCase().includes('mẹ') || s.name.toLowerCase().includes('khách'))
    );

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 z-[70] flex justify-center items-center p-4" onClick={onClose}>
            <div className="bg-app-card rounded-lg shadow-xl w-full max-w-lg m-4 flex flex-col" onClick={e => e.stopPropagation()}>
                <div className="p-4 border-b border-app">
                    <h3 className="text-xl font-bold text-app-primary">Thêm Dịch vụ Makeup Lẻ</h3>
                </div>
                <div className="p-6 space-y-3 max-h-[60vh] overflow-y-auto">
                    {allMakeupServices.map(service => (
                        <div key={service.id} className="flex items-center justify-between p-3 rounded-md border border-app hover:bg-app-bg transition-colors">
                            <div>
                                <p className="font-medium text-app-primary">{service.name}</p>
                                <p className="text-sm text-green-600 font-mono">{service.price.toLocaleString('vi-VN')} đ</p>
                            </div>
                            <button type="button" onClick={() => onAdd(service.id)} className="px-3 py-1.5 rounded-md text-sm font-medium text-white bg-[var(--color-accent-600)] hover:bg-[var(--color-accent-700)] shadow-sm">Thêm</button>
                        </div>
                    ))}
                    {allMakeupServices.length === 0 && <p className="text-center text-gray-500 italic">Không tìm thấy dịch vụ lẻ phù hợp.</p>}
                </div>
                <div className="flex justify-end items-center p-4 bg-app-bg/50 border-t border-app"><button type="button" onClick={onClose} className="px-6 py-2 rounded-lg text-sm font-medium bg-gray-200 hover:bg-gray-300 dark:bg-gray-600 dark:hover:bg-gray-500">Đóng</button></div>
            </div>
        </div>
    );
};

interface MakeupFormSectionProps {
    dayKey: string,
    makeupDetails: MakeupServiceSelection,
    isInPackage: boolean,
    pkgEventDetails: any,
    onChange: (newDetails: MakeupServiceSelection) => void,
    memberInfo: Record<string, any>,
    focusField?: string | null;
    readOnly?: boolean;
    disableStaffSelection?: boolean;
    date?: string;
    contractId?: string;
}

export const MakeupFormSection: React.FC<MakeupFormSectionProps> = ({ dayKey, makeupDetails, isInPackage, pkgEventDetails, onChange, memberInfo, focusField, readOnly = false, disableStaffSelection = false, date, contractId }) => {
    // Hooks must be called FIRST before any derived state
    const { user } = useAuth();
    const { surchargeRates, salaryRules } = useSettings();
    const { staffList } = usePersonnel();

    const makeupArtists = staffList.filter(s => s.team === 'Makeup' || (s.secondaryTeams || []).includes('Makeup'));
    const makeupServices = initialSingleServices.filter(s => s.category === 'Makeup');
    const [isExtraServiceModalOpen, setIsExtraServiceModalOpen] = useState(false);
    const smartSelectClass = "block w-full text-sm p-2 border rounded-md bg-app-card border-app text-app-primary disabled:bg-gray-200 dark:disabled:bg-gray-700";
    const containerRef = useRef<HTMLDivElement>(null);

    const canEditGeneral = !readOnly;
    const canEditStaff = !readOnly && !disableStaffSelection;

    useEffect(() => {
        if (focusField && focusField.startsWith(`${dayKey}.makeup`) && containerRef.current) {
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
    }, [focusField, dayKey]);


    const globalMode = surchargeRates.makeup.calculationMode || 'km';
    const currentMode = makeupDetails.feeMode || globalMode;
    const isManualMode = currentMode === 'manual';

    const surchargeInfo = useMemo(() => {
        const anyAtHome = makeupDetails.useService && (makeupDetails.locationType?.startsWith('home') || makeupDetails.locationType === 'other');
        const anyExtraAtHome = makeupDetails.extraServices.some(es => {
            const effectiveLocation = es.locationType === 'sync' ? makeupDetails.locationType : es.locationType;
            return effectiveLocation?.startsWith('home') || effectiveLocation === 'other';
        });
        if (!anyAtHome && !anyExtraAtHome) return null;
        const maxDistanceSupported = pkgEventDetails?.makeupLocation === 'Tại nhà' ? (pkgEventDetails.maxTravelDistance || 0) : 0;
        const allDistances: number[] = [];
        if (makeupDetails.useService && (makeupDetails.locationType?.startsWith('home') || makeupDetails.locationType === 'other')) allDistances.push(makeupDetails.travelDistanceKm || 0);
        makeupDetails.extraServices.forEach(es => {
            const effectiveLocation = es.locationType === 'sync' ? makeupDetails.locationType : es.locationType;
            if (effectiveLocation?.startsWith('home') || effectiveLocation === 'other') {
                const distance = es.locationType === 'sync' ? (makeupDetails.travelDistanceKm || 0) : (es.travelDistanceKm || 0);
                allDistances.push(distance);
            }
        });
        if (allDistances.length === 0) return null;
        const maxEnteredDistance = Math.max(0, ...allDistances);
        if (maxEnteredDistance <= maxDistanceSupported) return null;
        const extraKm = maxEnteredDistance - maxDistanceSupported;
        const surcharge = extraKm * surchargeRates.makeup.travelFeePerKm;
        return { extraKm, surcharge, maxDistanceSupported };
    }, [makeupDetails, pkgEventDetails, surchargeRates]);

    // DEBUG LOGS
    useEffect(() => {
        console.log(`[MakeupDebug] ${dayKey} travelDistanceKm updated to:`, makeupDetails.travelDistanceKm);
    }, [makeupDetails.travelDistanceKm, dayKey]);

    const handleChange = (field: keyof MakeupServiceSelection, value: any) => {
        if (readOnly) return;
        if (field === 'travelDistanceKm') {
            console.log(`[MakeupDebug] handleChange called for travelDistanceKm with value:`, value);
        }
        onChange({ ...makeupDetails, [field]: value });
    };
    const handleUpdateExtraService = (id: string, field: keyof ExtraMakeupService, value: any) => handleChange('extraServices', makeupDetails.extraServices.map(es => es.id === id ? { ...es, [field]: value } : es));
    const handleRemoveExtraService = (extraServiceId: string) => handleChange('extraServices', makeupDetails.extraServices.filter(es => es.id !== extraServiceId));

    const handleAddExtraService = (serviceId: string) => {
        const serviceInfo = makeupServices.find(s => s.id === serviceId);
        if (!serviceInfo) return;

        const newService: ExtraMakeupService = { id: `extra-${Date.now()}-${serviceId}`, serviceId: serviceId, locationType: 'sync' };

        // FIX: So sánh không phân biệt hoa thường
        const lowerName = serviceInfo.name.toLowerCase();

        if (lowerName.includes('người nhà')) {
            newService.quantity = 1;
            newService.assignments = [{ id: `ass-${Date.now()}` }];
        } else if (lowerName.includes('mẹ')) {
            // Default target, can be changed
            newService.target = 'bride_mother';
        }

        handleChange('extraServices', [...makeupDetails.extraServices, newService]);
        setIsExtraServiceModalOpen(false);
    };

    const handleQuantityChange = (id: string, newQuantity: number) => {
        const qty = Math.max(1, newQuantity);
        handleChange('extraServices', makeupDetails.extraServices.map(es => {
            if (es.id === id) {
                const currentAssignments = es.assignments || [];
                // Preserve existing assignments if reducing quantity, or add new ones
                const newAssignments = Array.from({ length: qty }, (_, i) => currentAssignments[i] || { id: `ass-${Date.now()}-${i}` });
                return { ...es, quantity: qty, assignments: newAssignments };
            }
            return es;
        }));
    };

    const handleExtraServiceAssignmentChange = (extraServiceId: string, assignmentId: string, field: keyof ExtraMakeupServiceAssignment, value: any) => {
        handleChange('extraServices', makeupDetails.extraServices.map(es => {
            if (es.id === extraServiceId) {
                const newAssignments = es.assignments?.map(ass => ass.id === assignmentId ? { ...ass, [field]: value } : ass);
                return { ...es, assignments: newAssignments };
            }
            return es;
        }));
    };

    const getAddressDisplay = (type: string | undefined) => {
        if (type === 'home_bride') return memberInfo.brideAddress || 'Chưa cập nhật địa chỉ';
        if (type === 'home_groom') return memberInfo.groomAddress || 'Chưa cập nhật địa chỉ';
        return null;
    };

    const inputClass = "block w-full text-sm p-2 border rounded-md bg-app-card border-app disabled:bg-gray-200 dark:disabled:bg-gray-700";

    return (
        <div className="space-y-4" ref={containerRef}>
            <AddExtraMakeupServiceModal isOpen={isExtraServiceModalOpen} onClose={() => setIsExtraServiceModalOpen(false)} onAdd={handleAddExtraService} />
            <label className="flex items-center space-x-2 cursor-pointer"><input data-focus-id={`${dayKey}.makeup.useService`} type="checkbox" checked={makeupDetails.useService} onChange={() => handleChange('useService', !makeupDetails.useService)} className="h-4 w-4 rounded border-gray-400 text-[var(--color-accent-600)] focus:ring-[var(--color-accent-500)]" disabled={readOnly} /><span>{isInPackage ? 'Sử dụng dịch vụ Makeup' : 'Thêm dịch vụ Makeup (Ngoài gói)'}</span></label>
            {makeupDetails.useService && (
                <div className="space-y-4 p-4 mt-2 bg-rose-50/50 dark:bg-rose-900/20 rounded-lg border border-rose-100 dark:border-rose-900/50">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div className="sm:col-span-1">
                            <label className="text-xs font-medium text-gray-500">Nhân viên phụ trách</label>
                            <div data-focus-id={`${dayKey}.makeup.staffId`}>
                                <SmartSearchSelect
                                    value={String(makeupDetails.staffId || '')}
                                    onChange={val => handleChange('staffId', Number(val) || undefined)}
                                    options={makeupArtists.map(s => ({ value: String(s.id), label: s.name }))}
                                    placeholder="-- Chọn NV --"
                                    className={smartSelectClass}
                                    disabled={!canEditStaff}
                                />
                                {makeupDetails.staffId && (
                                    <StaffConflictAlert
                                        staffId={makeupDetails.staffId}
                                        date={date}
                                        excludeContractId={contractId}
                                    />
                                )}
                            </div>
                        </div>
                        <div className="sm:col-span-1">
                            <label className="text-xs font-medium text-gray-500">Thời gian Bắt đầu</label>
                            {!canEditGeneral ? (
                                <input type="time" value={makeupDetails.startTime || ''} className={inputClass} disabled />
                            ) : (
                                <TimeInput value={makeupDetails.startTime} onChange={val => handleChange('startTime', val)} focusId={`${dayKey}.makeup.startTime`} />
                            )}
                        </div>
                        <div className="sm:col-span-1">
                            <label className="text-xs font-medium text-gray-500">Thời gian Kết thúc</label>
                            {!canEditGeneral ? (
                                <input type="time" value={makeupDetails.endTime || ''} className={inputClass} disabled />
                            ) : (
                                <TimeInput value={makeupDetails.endTime} onChange={val => handleChange('endTime', val)} focusId={`${dayKey}.makeup.endTime`} />
                            )}
                        </div>
                    </div>
                    <div>
                        <label className="text-xs font-medium text-gray-500">Địa điểm Makeup</label>
                        <div data-focus-id={`${dayKey}.makeup.locationType`} className="flex items-center gap-4 mt-1">
                            <label className="flex items-center space-x-1 text-sm"><input type="radio" name={`location_${dayKey}`} checked={makeupDetails.locationType === 'studio'} onChange={() => handleChange('locationType', 'studio')} disabled={!canEditGeneral} /><span>Tại Studio</span></label>
                            <label className="flex items-center space-x-1 text-sm"><input type="radio" name={`location_${dayKey}`} checked={makeupDetails.locationType?.startsWith('home') || makeupDetails.locationType === 'other'} onChange={() => handleChange('locationType', 'home_bride')} disabled={!canEditGeneral} /><span>Về nhà</span></label>
                        </div>
                    </div>

                    {(makeupDetails.locationType?.startsWith('home') || makeupDetails.locationType === 'other') && (
                        <div className="pl-6 grid grid-cols-1 md:grid-cols-2 gap-4 border-l-2 border-rose-200">
                            <div>
                                <label className="text-xs font-medium text-gray-500">Về nhà:</label>
                                <div className="flex items-center gap-4 mt-1 mb-2">
                                    <label className="flex items-center space-x-1 text-sm"><input type="radio" name={`home_location_${dayKey}`} checked={makeupDetails.locationType === 'home_bride'} onChange={() => handleChange('locationType', 'home_bride')} disabled={!canEditGeneral} /><span>Nhà Gái</span></label>
                                    <label className="flex items-center space-x-1 text-sm"><input type="radio" name={`home_location_${dayKey}`} checked={makeupDetails.locationType === 'home_groom'} onChange={() => handleChange('locationType', 'home_groom')} disabled={!canEditGeneral} /><span>Nhà Trai</span></label>
                                    <label className="flex items-center space-x-1 text-sm"><input type="radio" name={`home_location_${dayKey}`} checked={makeupDetails.locationType === 'other'} onChange={() => handleChange('locationType', 'other')} disabled={!canEditGeneral} /><span>Khác</span></label>
                                </div>
                                {(makeupDetails.locationType === 'home_bride' || makeupDetails.locationType === 'home_groom') && (
                                    <div className="text-xs text-app-primary p-2 bg-white dark:bg-gray-800 border border-rose-100 rounded-md">
                                        <span className="font-semibold text-rose-600">Đ/c:</span> {getAddressDisplay(makeupDetails.locationType)}
                                    </div>
                                )}
                            </div>

                            {/* DYNAMIC TRAVEL FEE MODE */}
                            <div>
                                <div className="flex justify-between items-end mb-1">
                                    <label className="text-xs font-medium text-gray-500">
                                        {isManualMode ? 'Phụ phí di chuyển (VNĐ)' : 'Số KM di chuyển'}
                                    </label>
                                    <button
                                        type="button"
                                        onClick={() => handleChange('feeMode', isManualMode ? 'km' : 'manual')}
                                        className="text-[10px] text-[var(--color-accent-600)] hover:underline font-medium"
                                    >
                                        {isManualMode ? '(Chuyển sang tính theo km)' : '(Hoặc nhập phí thủ công)'}
                                    </button>
                                </div>

                                {isManualMode ? (
                                    <>
                                        <CurrencyInput
                                            value={String(makeupDetails.manualTravelFee || '')}
                                            onChange={val => handleChange('manualTravelFee', Number(val))}
                                            className={inputClass}
                                            placeholder="Nhập số tiền..."
                                            disabled={!canEditGeneral}
                                        />
                                        <p className="text-[10px] text-gray-400 mt-0">Số tiền này sẽ được cộng trực tiếp vào Hợp đồng.</p>
                                    </>
                                ) : (
                                    <input
                                        data-focus-id={`${dayKey}.makeup.travelDistanceKm`}
                                        type="number"
                                        value={makeupDetails.travelDistanceKm || ''}
                                        onChange={e => handleChange('travelDistanceKm', Number(e.target.value))}
                                        onWheel={(e) => (e.target as HTMLInputElement).blur()}
                                        className={inputClass}
                                        placeholder="Chỉ nhập số"
                                        disabled={!canEditGeneral}
                                    />
                                )}
                            </div>

                            {makeupDetails.locationType === 'other' && (
                                <div className="md:col-span-2">
                                    <label className="text-xs font-medium text-gray-500">Nhập địa chỉ khác</label>
                                    <AddressInputWithMap
                                        data-focus-id={`${dayKey}.makeup.otherLocationAddress`}
                                        value={makeupDetails.otherLocationAddress || ''}
                                        onChange={val => handleChange('otherLocationAddress', val)}
                                        onDistanceCalculated={km => {
                                            console.log(`[MakeupDebug] AddressInputWithMap calculated distance: ${km} (IsManual=${isManualMode})`);
                                            // Only auto-update distance if NOT in manual mode
                                            if (!isManualMode) {
                                                handleChange('travelDistanceKm', km);
                                            }
                                        }}
                                        className={inputClass}
                                        placeholder="Nhập địa chỉ..."
                                        disabled={!canEditGeneral}
                                    />
                                </div>
                            )}
                            {!isManualMode && (
                                <div className="md:col-span-2 mt-1">
                                    <p className="text-[10px] text-app-secondary italic">Phí: {surchargeRates.makeup.travelFeePerKm.toLocaleString('vi-VN')}đ/km (khách trả) + Lương NV</p>
                                </div>
                            )}
                        </div>
                    )}

                    {surchargeInfo && makeupDetails.feeMode !== 'manual' && (<div className="mt-2 p-2 bg-yellow-50 dark:bg-yellow-900/30 border border-yellow-300 dark:border-yellow-700 rounded-md text-xs text-yellow-800 dark:text-yellow-300">Gói hỗ trợ {surchargeInfo.maxDistanceSupported}km. Số km vượt: {surchargeInfo.extraKm}km.<span className="font-bold"> Phụ phí di chuyển: +{surchargeInfo.surcharge.toLocaleString('vi-VN')} đ</span></div>)}

                    {!readOnly && (
                        <div className="pt-2 border-t border-dashed border-app"><button type="button" onClick={() => setIsExtraServiceModalOpen(true)} className="text-sm font-semibold text-[var(--color-accent-600)] hover:underline" data-focus-id={`${dayKey}.makeup.extraServices.button`}>+ Thêm dịch vụ lẻ (Mẹ, người nhà...)</button>
                        </div>
                    )}

                    {makeupDetails.extraServices && makeupDetails.extraServices.length > 0 && (
                        <div className="mt-2 space-y-3">
                            {makeupDetails.extraServices.map((es, esIndex) => {
                                const serviceInfo = makeupServices.find(s => s.id === es.serviceId);
                                if (!serviceInfo) return null;

                                const lowerName = serviceInfo.name.toLowerCase();
                                const isMotherMakeup = lowerName.includes('mẹ');
                                const isFamilyMakeup = lowerName.includes('người nhà');

                                const effectiveLocation = es.locationType === 'sync' ? makeupDetails.locationType : es.locationType;
                                const effectiveTravelDistance = es.locationType === 'sync' ? makeupDetails.travelDistanceKm : es.travelDistanceKm;
                                const effectiveAddress = es.locationType === 'sync' ? makeupDetails.otherLocationAddress : es.otherLocationAddress;

                                return (
                                    <div key={es.id} className="p-3 bg-gray-50 dark:bg-gray-800/50 rounded-md border border-gray-200 dark:border-gray-700 space-y-3">
                                        <div className="flex justify-between items-start">
                                            <div>
                                                <p className="font-medium text-sm text-app-primary">{serviceInfo.name}</p>

                                                {/* MOVED TARGET SELECTION HERE */}
                                                {isMotherMakeup && (
                                                    <div data-focus-id={`${dayKey}.makeup.extraServices.${esIndex}.target`} className="flex items-center gap-3 mt-1.5 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-600 px-2 py-1 rounded w-fit">
                                                        <label className="flex items-center space-x-1.5 text-xs cursor-pointer"><input type="radio" name={`target_${es.id}`} checked={es.target === 'bride_mother' || !es.target} onChange={() => handleUpdateExtraService(es.id, 'target', 'bride_mother')} disabled={readOnly} className="h-3.5 w-3.5 text-rose-600 focus:ring-rose-500" /><span>Mẹ CD</span></label>
                                                        <label className="flex items-center space-x-1.5 text-xs cursor-pointer"><input type="radio" name={`target_${es.id}`} checked={es.target === 'groom_mother'} onChange={() => handleUpdateExtraService(es.id, 'target', 'groom_mother')} disabled={readOnly} className="h-3.5 w-3.5 text-blue-600 focus:ring-blue-500" /><span>Mẹ CR</span></label>
                                                    </div>
                                                )}

                                                <p className="text-xs text-green-600 font-mono mt-1">{serviceInfo.price.toLocaleString('vi-VN')} đ</p>
                                            </div>
                                            {!readOnly && <button type="button" onClick={() => handleRemoveExtraService(es.id)} className="p-1 text-red-500 hover:bg-red-100 rounded-full"><svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg></button>}
                                        </div>

                                        {isMotherMakeup && (
                                            <div className="space-y-3 mt-2">
                                                {/* MODIFIED GRID TO 3 COLUMNS AND REMOVED TARGET COLUMN */}
                                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                                    <div className="sm:col-span-1">
                                                        <label className="text-xs font-medium text-gray-500">Nhân viên</label>
                                                        <div data-focus-id={`${dayKey}.makeup.extraServices.${esIndex}.staffId`}>
                                                            <SmartSearchSelect value={String(es.staffId || '')} onChange={val => handleUpdateExtraService(es.id, 'staffId', Number(val) || undefined)} options={makeupArtists.map(s => ({ value: String(s.id), label: s.name }))} placeholder="-- Chọn NV --" className={smartSelectClass} disabled={!canEditStaff} />
                                                            {es.staffId && <StaffConflictAlert staffId={es.staffId} date={date} excludeContractId={contractId} />}
                                                        </div>
                                                    </div>
                                                    <div className="sm:col-span-1"><label className="text-xs font-medium text-gray-500">Bắt đầu</label>{!canEditGeneral ? <input type="time" value={es.startTime || ''} className={inputClass} disabled /> : <TimeInput value={es.startTime} onChange={val => handleUpdateExtraService(es.id, 'startTime', val)} focusId={`${dayKey}.makeup.extraServices.${esIndex}.startTime`} />}</div>
                                                    <div className="sm:col-span-1"><label className="text-xs font-medium text-gray-500">Kết thúc</label>{!canEditGeneral ? <input type="time" value={es.endTime || ''} className={inputClass} disabled /> : <TimeInput value={es.endTime} onChange={val => handleUpdateExtraService(es.id, 'endTime', val)} focusId={`${dayKey}.makeup.extraServices.${esIndex}.endTime`} />}</div>
                                                </div>
                                            </div>
                                        )}

                                        {isFamilyMakeup && (
                                            <div className="space-y-3">
                                                <div>
                                                    <label className="text-xs font-medium text-gray-500">Số lượng</label>
                                                    <input data-focus-id={`${dayKey}.makeup.extraServices.${esIndex}.quantity`} type="number" min="1" value={es.quantity || 1} onChange={e => handleQuantityChange(es.id, Number(e.target.value))} className="block w-24 text-sm p-2 border rounded-md bg-app-card border-app" disabled={readOnly} />
                                                </div>
                                                {es.assignments?.map((ass, index) => (
                                                    <div key={ass.id} className="pl-4 border-l-2 border-gray-300">
                                                        <p className="text-xs font-semibold text-app-secondary mb-1">Người nhà {index + 1}</p>
                                                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-x-4 gap-y-2">
                                                            <div className="sm:col-span-1">
                                                                <label className="text-xs font-medium text-gray-500">Nhân viên</label>
                                                                <div data-focus-id={`${dayKey}.makeup.extraServices.${esIndex}.assignments.${index}.staffId`}>
                                                                    <SmartSearchSelect value={String(ass.staffId || '')} onChange={val => handleExtraServiceAssignmentChange(es.id, ass.id, 'staffId', Number(val) || undefined)} options={makeupArtists.map(s => ({ value: String(s.id), label: s.name }))} placeholder="-- Chọn NV --" className={smartSelectClass} disabled={!canEditStaff} />
                                                                    {ass.staffId && <StaffConflictAlert staffId={ass.staffId} date={date} excludeContractId={contractId} />}
                                                                </div>
                                                            </div>
                                                            <div className="sm:col-span-1"><label className="text-xs font-medium text-gray-500">Bắt đầu</label>{!canEditGeneral ? <input type="time" value={ass.startTime || ''} className={inputClass} disabled /> : <TimeInput value={ass.startTime} onChange={val => handleExtraServiceAssignmentChange(es.id, ass.id, 'startTime', val)} focusId={`${dayKey}.makeup.extraServices.${esIndex}.assignments.${index}.startTime`} />}</div>
                                                            <div className="sm:col-span-1"><label className="text-xs font-medium text-gray-500">Kết thúc</label>{!canEditGeneral ? <input type="time" value={ass.endTime || ''} className={inputClass} disabled /> : <TimeInput value={ass.endTime} onChange={val => handleExtraServiceAssignmentChange(es.id, ass.id, 'endTime', val)} focusId={`${dayKey}.makeup.extraServices.${esIndex}.assignments.${index}.endTime`} />}</div>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        )}

                                        {/* Fallback for Generic/Other Services */}
                                        {!isMotherMakeup && !isFamilyMakeup && (
                                            <div className="space-y-3">
                                                <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                                                    <div className="sm:col-span-2">
                                                        <label className="text-xs font-medium text-gray-500">Nhân viên</label>
                                                        <SmartSearchSelect value={String(es.staffId || '')} onChange={val => handleUpdateExtraService(es.id, 'staffId', Number(val) || undefined)} options={makeupArtists.map(s => ({ value: String(s.id), label: s.name }))} placeholder="-- Chọn NV --" className={smartSelectClass} disabled={!canEditStaff} />
                                                    </div>
                                                    <div className="sm:col-span-1"><label className="text-xs font-medium text-gray-500">Bắt đầu</label><TimeInput value={es.startTime} onChange={val => handleUpdateExtraService(es.id, 'startTime', val)} /></div>
                                                    <div className="sm:col-span-1"><label className="text-xs font-medium text-gray-500">Kết thúc</label><TimeInput value={es.endTime} onChange={val => handleUpdateExtraService(es.id, 'endTime', val)} /></div>
                                                </div>
                                            </div>
                                        )}

                                        {/* Location Logic (Shared) */}
                                        <div>
                                            <div data-focus-id={`${dayKey}.makeup.extraServices.${esIndex}.locationType`} className="pt-2 border-t border-dashed">
                                                <label className="text-xs font-medium text-gray-500">Địa điểm Makeup</label>
                                                <div className="flex items-center gap-4 mt-1">
                                                    <label className="flex items-center space-x-1 text-sm"><input type="radio" name={`location_extra_${es.id}`} checked={es.locationType === 'sync'} onChange={() => handleUpdateExtraService(es.id, 'locationType', 'sync')} disabled={!canEditGeneral} /><span>Theo Makeup chính</span></label>
                                                    <label className="flex items-center space-x-1 text-sm"><input type="radio" name={`location_extra_${es.id}`} checked={es.locationType === 'studio'} onChange={() => handleUpdateExtraService(es.id, 'locationType', 'studio')} disabled={!canEditGeneral} /><span>Tại Studio</span></label>
                                                    <label className="flex items-center space-x-1 text-sm"><input type="radio" name={`location_extra_${es.id}`} checked={es.locationType?.startsWith('home') || es.locationType === 'other'} onChange={() => handleUpdateExtraService(es.id, 'locationType', 'home_bride')} disabled={!canEditGeneral} /><span>Về nhà</span></label>
                                                </div>

                                                {(effectiveLocation?.startsWith('home') || effectiveLocation === 'other') && (
                                                    <div className="pl-6 grid grid-cols-1 md:grid-cols-2 gap-4 mt-2">
                                                        <div>
                                                            <label className="text-xs font-medium text-gray-500">Về nhà:</label>
                                                            <div className="flex items-center gap-4 mt-1">
                                                                <label className="flex items-center space-x-1 text-sm"><input type="radio" name={`home_location_extra_${es.id}`} checked={effectiveLocation === 'home_bride'} disabled={es.locationType === 'sync' || !canEditGeneral} onChange={() => handleUpdateExtraService(es.id, 'locationType', 'home_bride')} /><span>Nhà Gái</span></label>
                                                                <label className="flex items-center space-x-1 text-sm"><input type="radio" name={`home_location_extra_${es.id}`} checked={effectiveLocation === 'home_groom'} disabled={es.locationType === 'sync' || !canEditGeneral} onChange={() => handleUpdateExtraService(es.id, 'locationType', 'home_groom')} /><span>Nhà Trai</span></label>
                                                                <label className="flex items-center space-x-1 text-sm"><input type="radio" name={`home_location_extra_${es.id}`} checked={effectiveLocation === 'other'} disabled={es.locationType === 'sync' || !canEditGeneral} onChange={() => handleUpdateExtraService(es.id, 'locationType', 'other')} /><span>Khác</span></label>
                                                            </div>
                                                            <p className="text-xs text-gray-400 mt-2">{effectiveLocation === 'home_bride' && `Địa chỉ: ${memberInfo.brideAddress || 'Chưa nhập'}`}{effectiveLocation === 'home_groom' && `Địa chỉ: ${memberInfo.groomAddress || 'Chưa nhập'}`}</p>
                                                        </div>
                                                        <div><label className="text-xs font-medium text-gray-500">Số KM di chuyển</label><input data-focus-id={`${dayKey}.makeup.extraServices.${esIndex}.travelDistanceKm`} type="number" value={effectiveTravelDistance || ''} disabled={es.locationType === 'sync' || !canEditGeneral} onChange={e => handleUpdateExtraService(es.id, 'travelDistanceKm', Number(e.target.value))} onWheel={(e) => (e.target as HTMLInputElement).blur()} className="block w-full text-sm p-2 border rounded-md bg-app-card border-app disabled:bg-gray-200 dark:disabled:bg-gray-600" placeholder="Chỉ nhập số" /></div>
                                                        {effectiveLocation === 'other' && (<div className="md:col-span-2"><label className="text-xs font-medium text-gray-500">Nhập địa chỉ khác</label><AddressInputWithMap data-focus-id={`${dayKey}.makeup.extraServices.${esIndex}.otherLocationAddress`} value={effectiveAddress || ''} disabled={es.locationType === 'sync' || !canEditGeneral} onChange={val => handleUpdateExtraService(es.id, 'otherLocationAddress', val)} onDistanceCalculated={km => handleUpdateExtraService(es.id, 'travelDistanceKm', km)} className="block w-full text-sm p-2 border rounded-md bg-app-card border-app disabled:bg-gray-200 dark:disabled:bg-gray-600" placeholder="Nhập địa chỉ..." /></div>)}
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            )
            }
        </div >
    );
};
