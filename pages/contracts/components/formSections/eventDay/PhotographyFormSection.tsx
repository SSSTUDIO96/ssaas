
import React, { useRef, useEffect, useMemo, useState } from 'react';
import { PhotographyServiceSelection, Staff } from '../../../../../types';
import { usePersonnel } from '../../../../../contexts/AppContext';
import SmartSearchSelect from '../../../../../components/SmartSearchSelect';
import { TimeInput } from '../../shared/FormControls';
import { useAuth } from '../../../../../contexts/AuthContext';
import AddressInputWithMap from '../../shared/AddressInputWithMap';
import { useSettings } from '../../../../../contexts/AppContext';
import StaffConflictAlert from '../../../../../components/StaffConflictAlert';
import { removeDiacritics } from '../../../../../utils/textUtils';
import { GoogleDriveIcon, CopyIcon, CheckIcon } from '../../shared/Icons';

interface PhotographyFormSectionProps {
    photographyDetails: PhotographyServiceSelection,
    isInPackage: boolean,
    onChange: (newDetails: PhotographyServiceSelection) => void,
    memberInfo: Record<string, any>,
    dayKey: 'engagementDay' | 'weddingDay',
    isCombinedDay?: boolean
    focusField?: string | null;
    readOnly?: boolean;
    disableStaffSelection?: boolean; // New prop to separate staff assignment from other edits
    date?: string; // New prop
    contractId?: string; // New prop for conflict checking exclusion
}

export const PhotographyFormSection: React.FC<PhotographyFormSectionProps> = ({ photographyDetails, isInPackage, onChange, memberInfo, dayKey, isCombinedDay = false, focusField, readOnly = false, disableStaffSelection = false, date, contractId }) => {
    // Hooks must be called FIRST before any derived state
    const { user, checkPermission } = useAuth();
    const { surchargeRates } = useSettings();
    const { staffList } = usePersonnel();

    const photoTeam = staffList.filter(s => s.team === 'Photo' || (s.secondaryTeams || []).includes('Photo'));
    const inputClass = "block w-full text-sm p-2 border rounded-md bg-app-card border-app disabled:bg-gray-200 dark:disabled:bg-gray-700 disabled:cursor-not-allowed";
    const smartSelectClass = "block w-full text-sm p-2 border rounded-md bg-app-card border-app text-app-primary disabled:bg-gray-200 dark:disabled:bg-gray-700 disabled:cursor-not-allowed";
    const containerRef = useRef<HTMLDivElement>(null);
    const [copied, setCopied] = useState(false);

    // Permission Logic:
    // readOnly is passed from parent based on whether the user has ANY edit rights for this section (e.g. Photo staff or Manager).
    // If readOnly is false (i.e. user CAN edit), we check specifically for staff assignment rights.
    // A regular Photo staff can edit time/location but NOT assign other staff.

    const canEditGeneralFields = !readOnly; // User can edit general fields if not readOnly
    const canChangePersonnel = !readOnly && !disableStaffSelection; // Only if not disabled specifically

    useEffect(() => {
        if (focusField && focusField.startsWith(`${dayKey}.photography`) && containerRef.current) {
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

    const handleChange = (field: keyof PhotographyServiceSelection, value: any) => {
        if (readOnly) return;
        onChange({ ...photographyDetails, [field]: value });
    };

    const handleDriveLinkChange = (linkType: 'original' | 'edited', value: string) => {
        if (readOnly) return;
        const currentLinks = photographyDetails.driveLinks || {};
        onChange({
            ...photographyDetails,
            driveLinks: {
                ...currentLinks,
                [linkType]: value
            }
        });
    };

    const surcharge = (photographyDetails.locationType === 'groom_to_bride' || photographyDetails.locationType === 'bride_to_groom') && (photographyDetails.travelDistanceKm || 0) > 40;

    let label = isInPackage ? 'Sử dụng dịch vụ Chụp ảnh' : 'Thêm dịch vụ Chụp ảnh (Ngoài gói)';
    if (isCombinedDay && !isInPackage) {
        label = 'Thêm dịch vụ Chụp ảnh Cưới & Ăn hỏi (Ngoài gói)';
    }

    // Logic to render specific addresses based on location type
    const renderAddressInfo = () => {
        const groomAddr = memberInfo.groomAddress || 'Chưa cập nhật địa chỉ';
        const brideAddr = memberInfo.brideAddress || 'Chưa cập nhật địa chỉ';

        const BoxStyle = "p-2 mt-2 bg-white dark:bg-gray-800 rounded border border-cyan-200 dark:border-cyan-800 shadow-sm text-sm text-app-primary";
        const LabelStyle = "font-semibold text-cyan-700 dark:text-cyan-400 block mb-0.5";

        switch (photographyDetails.locationType) {
            case 'groom_home':
                return (
                    <div className={BoxStyle}>
                        <span className={LabelStyle}>Địa chỉ Nhà Trai:</span> {groomAddr}
                    </div>
                );
            case 'bride_home':
                return (
                    <div className={BoxStyle}>
                        <span className={LabelStyle}>Địa chỉ Nhà Gái:</span> {brideAddr}
                    </div>
                );
            case 'groom_to_bride':
                return (
                    <div className={BoxStyle}>
                        <div className="mb-2 border-b border-dashed border-cyan-200 pb-1">
                            <span className={LabelStyle}>Điểm đi (Nhà Trai):</span> {groomAddr}
                        </div>
                        <div>
                            <span className={LabelStyle}>Điểm đến (Nhà Gái):</span> {brideAddr}
                        </div>
                    </div>
                );
            case 'bride_to_groom':
                return (
                    <div className={BoxStyle}>
                        <div className="mb-2 border-b border-dashed border-cyan-200 pb-1">
                            <span className={LabelStyle}>Điểm đi (Nhà Gái):</span> {brideAddr}
                        </div>
                        <div>
                            <span className={LabelStyle}>Điểm đến (Nhà Trai):</span> {groomAddr}
                        </div>
                    </div>
                );
            default:
                return null;
        }
    };

    // --- GENERATE SUGGESTED FOLDER NAME ---
    const suggestedFolderName = useMemo(() => {
        // Formula: [ContractCode] [EventAbbreviation] CD [BrideName] & CR [GroomName]
        // Event Abbreviations: NC (Ngày Cưới), AH (Ăn Hỏi), CHC (Cưới Hỏi Chung)

        const code = contractId || 'CODE';
        let eventAbbr = '';

        if (isCombinedDay) {
            eventAbbr = 'CHC';
        } else {
            eventAbbr = dayKey === 'engagementDay' ? 'AH' : 'NC';
        }

        const bride = removeDiacritics(memberInfo.brideName || 'Cô Dâu').trim();
        const groom = removeDiacritics(memberInfo.groomName || 'Chú Rể').trim();

        return `${code} ${eventAbbr} CD ${bride} & CR ${groom}`;
    }, [contractId, isCombinedDay, dayKey, memberInfo]);

    const handleCopyFolderName = () => {
        navigator.clipboard.writeText(suggestedFolderName);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    return (
        <div className="space-y-4" ref={containerRef}>
            <label className="flex items-center space-x-2 cursor-pointer">
                <input data-focus-id={`${dayKey}.photography.useService`} type="checkbox" checked={photographyDetails.useService} onChange={() => handleChange('useService', !photographyDetails.useService)} className="h-4 w-4 rounded border-gray-400 text-[var(--color-accent-600)] focus:ring-[var(--color-accent-500)]" disabled={readOnly} />
                <span>{label}</span>
            </label>

            {photographyDetails.useService && (
                <div className="space-y-4 p-4 mt-2 bg-cyan-50/50 dark:bg-cyan-900/20 rounded-lg">
                    {/* Row 1: Time Inputs */}
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="text-xs font-medium text-gray-500 whitespace-nowrap">Giờ Bắt đầu</label>
                            {/* Use canEditGeneralFields to allow photo staff to edit */}
                            {!canEditGeneralFields ? (
                                <input type="time" value={photographyDetails.startTime || ''} className={inputClass} disabled />
                            ) : (
                                <TimeInput value={photographyDetails.startTime} onChange={val => handleChange('startTime', val)} focusId={`${dayKey}.photography.startTime`} />
                            )}
                        </div>
                        <div>
                            <label className="text-xs font-medium text-gray-500 whitespace-nowrap">Giờ Kết thúc</label>
                            {!canEditGeneralFields ? (
                                <input type="time" value={photographyDetails.endTime || ''} className={inputClass} disabled />
                            ) : (
                                <TimeInput value={photographyDetails.endTime} onChange={val => handleChange('endTime', val)} focusId={`${dayKey}.photography.endTime`} />
                            )}
                        </div>
                    </div>

                    {/* Row 2: Staff Selection */}
                    <div>
                        <label className="text-xs font-medium text-gray-500">Nhân viên phụ trách</label>
                        <div data-focus-id={`${dayKey}.photography.staffId`}>
                            <SmartSearchSelect
                                value={String(photographyDetails.staffId || '')}
                                onChange={val => handleChange('staffId', Number(val) || undefined)}
                                options={photoTeam.map(s => ({ value: String(s.id), label: s.name }))}
                                placeholder="-- Chọn NV --"
                                className={smartSelectClass}
                                disabled={!canChangePersonnel} // Locked for normal staff
                            />
                            {photographyDetails.staffId && (
                                <StaffConflictAlert staffId={photographyDetails.staffId} date={date} excludeContractId={contractId} />
                            )}
                        </div>
                    </div>

                    {/* Row 3: Location */}
                    <div>
                        <label className="text-xs font-medium text-gray-500">Địa điểm</label>
                        <select data-focus-id={`${dayKey}.photography.locationType`} value={photographyDetails.locationType || 'groom_home'} onChange={e => handleChange('locationType', e.target.value)} className={inputClass} disabled={!canEditGeneralFields}>
                            <option value="groom_home">Riêng nhà trai</option>
                            <option value="bride_home">Riêng nhà gái</option>
                            <option value="groom_to_bride">Nhà trai qua nhà gái</option>
                            <option value="bride_to_groom">Nhà gái qua nhà trai</option>
                            <option value="other">Khác</option>
                        </select>
                    </div>

                    <div>
                        {/* Display Specific Addresses */}
                        {renderAddressInfo()}

                        {photographyDetails.locationType === 'other' && (
                            <div className="mt-2">
                                <label className="text-xs font-medium text-gray-500">Nhập địa chỉ khác</label>
                                <AddressInputWithMap
                                    data-focus-id={`${dayKey}.photography.otherLocationAddress`}
                                    value={photographyDetails.otherLocationAddress || ''}
                                    onChange={val => handleChange('otherLocationAddress', val)}
                                    onDistanceCalculated={km => handleChange('travelDistanceKm', km)}
                                    className={inputClass}
                                    disabled={!canEditGeneralFields}
                                    placeholder="Nhập địa chỉ..."
                                />
                            </div>
                        )}
                        {(photographyDetails.locationType === 'groom_to_bride' || photographyDetails.locationType === 'bride_to_groom') && (
                            <div className="mt-2">
                                <label className="text-xs font-medium text-gray-500">Tổng số KM di chuyển</label>
                                <input data-focus-id={`${dayKey}.photography.travelDistanceKm`} type="number" value={photographyDetails.travelDistanceKm || ''} onChange={e => handleChange('travelDistanceKm', Number(e.target.value))} className={inputClass} placeholder="Chỉ nhập số" disabled={!canEditGeneralFields} />
                                {surcharge && (
                                    <div className="mt-2 p-2 bg-yellow-50 dark:bg-yellow-900/30 border border-yellow-300 dark:border-yellow-700 rounded-md text-xs text-yellow-800 dark:text-yellow-300">
                                        Khoảng cách trên 40km. <span className="font-bold">Phụ phí di chuyển: +{surchargeRates.photo.travelSurcharge.toLocaleString('vi-VN')} đ</span>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>

                    {/* NEW SECTION: Driver Links & Folder Name */}
                    <div className="pt-4 mt-2 border-t border-cyan-200 dark:border-cyan-800">
                        <h6 className="font-bold text-sm text-cyan-800 dark:text-cyan-300 mb-3 flex items-center gap-2">
                            <GoogleDriveIcon className="h-4 w-4" />
                            Quản lý File & Driver
                        </h6>

                        {/* Suggested Folder Name */}
                        <div className="mb-3 bg-white dark:bg-gray-800 p-2 rounded border border-cyan-200 dark:border-cyan-800">
                            <label className="text-[10px] uppercase font-bold text-gray-500 mb-1 block">Tên thư mục gợi ý (Auto)</label>
                            <div className="flex gap-2">
                                <input
                                    type="text"
                                    value={suggestedFolderName}
                                    readOnly
                                    className="block w-full text-xs p-1.5 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded text-gray-700 dark:text-gray-300 font-mono select-all"
                                />
                                <button
                                    type="button"
                                    onClick={handleCopyFolderName}
                                    className="p-1.5 bg-cyan-100 text-cyan-700 rounded hover:bg-cyan-200 transition-colors"
                                    title="Sao chép tên thư mục"
                                >
                                    {copied ? <CheckIcon className="h-4 w-4" /> : <CopyIcon className="h-4 w-4" />}
                                </button>
                            </div>
                        </div>

                        {/* Drive Links */}
                        <div className="grid grid-cols-1 gap-3">
                            <div>
                                <label className="text-xs font-medium text-gray-500 block mb-1">Link Ảnh Gốc</label>
                                <input
                                    type="text"
                                    value={photographyDetails.driveLinks?.original || ''}
                                    onChange={(e) => handleDriveLinkChange('original', e.target.value)}
                                    placeholder="Dán link folder ảnh gốc..."
                                    className={inputClass}
                                    disabled={!canEditGeneralFields}
                                />
                            </div>
                            <div>
                                <label className="text-xs font-medium text-gray-500 block mb-1">Link Ảnh Sửa (nếu có)</label>
                                <input
                                    type="text"
                                    value={photographyDetails.driveLinks?.edited || ''}
                                    onChange={(e) => handleDriveLinkChange('edited', e.target.value)}
                                    placeholder="Dán link folder ảnh đã sửa..."
                                    className={inputClass}
                                    disabled={!canEditGeneralFields}
                                />
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};
