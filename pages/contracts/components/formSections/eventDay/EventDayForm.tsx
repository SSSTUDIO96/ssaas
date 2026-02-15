
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { StudioEventDayDetails, ComboPackage, SelectedItemCostume } from '../../../../../types';
import { CollapsibleSection } from '../../shared/LayoutComponents';
import { MakeupFormSection } from './MakeupFormSection';
import CostumeFormSection from './CostumeFormSection';
import { PhotographyFormSection } from './PhotographyFormSection';
import { useAuth } from '../../../../../contexts/AuthContext';

interface EventDayFormProps {
    dayKey: 'engagementDay' | 'weddingDay';
    dayDetails: StudioEventDayDetails;
    pkg: ComboPackage;
    onChange: (dayKey: 'engagementDay' | 'weddingDay', newDetails: StudioEventDayDetails) => void;
    memberInfo: Record<string, any>;
    onSelectCostume: (dayKey: 'engagementDay' | 'weddingDay', costumeKey: any, selMode: any, mode: any) => void;
    focusField?: string | null;
    isOuterOpen: boolean;
    onOuterToggle: () => void;
    canEditPhoto: boolean;
    canEditMakeup: boolean;
    canEditCostumes: boolean;
    // New permissions
    canAssignPhoto: boolean;
    canAssignMakeup: boolean;
    contractId: string; // New prop for conflict alert
}

const EventDayForm: React.FC<EventDayFormProps> = ({ dayKey, dayDetails, pkg, onChange, memberInfo, onSelectCostume, focusField, isOuterOpen, onOuterToggle, canEditPhoto, canEditMakeup, canEditCostumes, canAssignPhoto, canAssignMakeup, contractId }) => {
    const isEngagement = dayKey === 'engagementDay';
    const dayName = isEngagement ? 'Ngày Ăn Hỏi' : 'Ngày Cưới';
    const pkgEventDetails = isEngagement ? pkg.eventDays?.engagement : pkg.eventDays?.wedding;
    const containerRef = useRef<HTMLDivElement>(null);
    const { user, checkPermission } = useAuth();

    // Logic to show sections based on permission. If you can edit it, you see it.
    // If you are an admin/sale/manager, you see all.
    const isManager = checkPermission(undefined, ['Giám Đốc', 'Phó giám đốc', 'Leader']);
    const isSale = user?.team === 'Sale';
    const canViewAll = isManager || isSale;

    const showMakeup = canViewAll || canEditMakeup || user?.team === 'Makeup';
    const showPhotography = canViewAll || canEditPhoto || user?.team === 'Photo';
    const showCostumes = canViewAll || canEditCostumes || user?.team === 'Lễ Tân';

    // General date editing logic:
    // Typically, only Sale, Directors, or Reception Leaders (who manage logistics) should change the main Event Date.
    // Specialized leaders (Makeup/Photo) edit their sections but not the master date unless they also have broader roles.
    // Here, we allow editing if the user can edit costumes (Reception Leader) or if they are Sale/Director (implied by canEditGeneral which isn't passed here directly but inferred).
    // However, to be safe and aligned with "Sale and Director have full rights", we check specifically.
    const isDirector = user?.title === 'Giám Đốc' || user?.title === 'Phó giám đốc';
    const isReceptionLeader = user?.team === 'Lễ Tân' && user?.title === 'Leader';

    // Read-only for General Info (Date) if NOT (Director OR Sale OR Reception Leader)
    // UPDATED: Photo/Makeup teams CANNOT edit the main event date (only time/location/km in their sections)
    const isGeneralInfoReadOnly = !(isDirector || isSale || isReceptionLeader);

    // Can Edit Process: Manager or Leader of relevant team (Reception)
    const canEditCostumeProcess = isManager || (user?.team === 'Lễ Tân' && user.title === 'Leader');


    // State to control collapsible sections
    const [openSections, setOpenSections] = useState({
        makeup: false,
        photography: false,
        costumes: false,
    });

    const areDatesSame = useMemo(() => {
        return !isEngagement;
    }, [isEngagement]);

    // Effect to open the correct section when a focus request comes in
    useEffect(() => {
        if (focusField && focusField.startsWith(dayKey)) {
            // Reset sections on new focus to handle sequential clicks
            const newOpenState = { makeup: false, photography: false, costumes: false };

            // Check for specific sub-section focus
            if (focusField.includes('.makeup') && showMakeup) {
                newOpenState.makeup = true;
            } else if ((focusField.includes('.costumes') || focusField.includes('pickupDate') || focusField.includes('returnDate') || focusField.includes('receptionStaffId')) && showCostumes) {
                newOpenState.costumes = true;
            } else if (focusField.includes('.photography') && showPhotography) {
                newOpenState.photography = true;
            } else if (focusField === dayKey) {
                // If focusing the day generally, expand all active services for better visibility
                newOpenState.makeup = dayDetails.makeup.useService && showMakeup;
                newOpenState.photography = dayDetails.photography.useService && showPhotography;
                newOpenState.costumes = showCostumes; // Usually always relevant for weddings
            }
            setOpenSections(newOpenState);
        }
    }, [focusField, dayKey, showMakeup, showCostumes, showPhotography, dayDetails]); // Added dayDetails deps

    // --- ENHANCED SCROLL LOGIC ---
    useEffect(() => {
        if (focusField && focusField.startsWith(dayKey) && containerRef.current) {
            // Increased timeout to 300ms to allow parent accordion to fully expand/animate
            const timer = setTimeout(() => {
                const element = containerRef.current?.querySelector<HTMLElement>(`[data-focus-id="${focusField}"]`);
                if (element) {
                    // Force center block alignment
                    element.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'center' });

                    let targetElement = element;
                    // If the found element is a container (div), find the first actual input inside it to highlight.
                    if (element.tagName === 'DIV') {
                        const focusableChild = element.querySelector<HTMLElement>('input, select, button, textarea');
                        if (focusableChild) {
                            targetElement = focusableChild;
                        }
                    }

                    targetElement.classList.add('field-highlight');
                    targetElement.focus({ preventScroll: true }); // Prevent jumping, let scrollIntoView handle it

                    // Clean up the class after the animation is done.
                    setTimeout(() => {
                        if (targetElement.isConnected) { // Check if element is still in the DOM
                            targetElement.classList.remove('field-highlight');
                        }
                    }, 1500); // Must match animation duration
                }
            }, 300); // 300ms delay
            return () => clearTimeout(timer);
        }
    }, [focusField, dayKey]);

    const handleFieldChange = (field: keyof StudioEventDayDetails, value: any) => {
        onChange(dayKey, { ...dayDetails, [field]: value });
    };

    const handleTopLevelDateChange = (date: string) => {
        const newDayDetails = { ...dayDetails, date, pickupDate: '', returnDate: '' };
        onChange(dayKey, newDayDetails);
    };

    const inputClass = "block w-full text-sm p-2 border rounded-md bg-app-card border-app disabled:bg-gray-200 dark:disabled:bg-gray-700";

    return (
        <CollapsibleSection title={dayName} isOpen={isOuterOpen} onToggle={onOuterToggle}>
            <div ref={containerRef}>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                    <div>
                        <label className="text-xs font-medium text-gray-500">{dayName}</label>
                        <input data-focus-id={`${dayKey}.date`} type="date" value={dayDetails.date || ''} onChange={e => handleTopLevelDateChange(e.target.value)} className={inputClass} disabled={isGeneralInfoReadOnly} />
                    </div>
                </div>
                <div className="space-y-4">
                    {showMakeup && (
                        <CollapsibleSection
                            title="Hạng mục Makeup"
                            isOpen={openSections.makeup}
                            onToggle={() => setOpenSections(prev => ({ ...prev, makeup: !prev.makeup }))}
                            className="bg-rose-50 dark:bg-rose-900/20"
                        >
                            <MakeupFormSection
                                dayKey={dayKey}
                                makeupDetails={dayDetails.makeup}
                                isInPackage={!!pkgEventDetails && pkgEventDetails.makeupSessions > 0}
                                pkgEventDetails={pkgEventDetails}
                                onChange={newMakeup => handleFieldChange('makeup', newMakeup)}
                                memberInfo={memberInfo}
                                focusField={focusField}
                                readOnly={!canEditMakeup}
                                disableStaffSelection={!canAssignMakeup} // Use specific permission
                                date={dayDetails.date} // Pass date for conflict checking
                                contractId={contractId} // Pass contractId for exclusion
                            />
                        </CollapsibleSection>
                    )}

                    {showPhotography && (!isEngagement || !areDatesSame) && (
                        <CollapsibleSection
                            title="Hạng mục Chụp ảnh"
                            isOpen={openSections.photography}
                            onToggle={() => setOpenSections(prev => ({ ...prev, photography: !prev.photography }))}
                            className="bg-cyan-50 dark:bg-cyan-900/20"
                        >
                            <PhotographyFormSection
                                photographyDetails={dayDetails.photography}
                                isInPackage={!!pkgEventDetails?.photography}
                                onChange={newPhotography => handleFieldChange('photography', newPhotography)}
                                memberInfo={memberInfo}
                                isCombinedDay={areDatesSame}
                                dayKey={dayKey}
                                focusField={focusField}
                                readOnly={!canEditPhoto}
                                disableStaffSelection={!canAssignPhoto} // Use specific permission
                                date={dayDetails.date} // Pass date for conflict checking
                                contractId={contractId} // Pass contractId for exclusion
                            />
                        </CollapsibleSection>
                    )}

                    {showCostumes && (
                        <CollapsibleSection
                            title="Hạng mục Trang phục"
                            isOpen={openSections.costumes}
                            onToggle={() => setOpenSections(prev => ({ ...prev, costumes: !prev.costumes }))}
                            className="bg-violet-50 dark:bg-violet-900/20"
                        >
                            <CostumeFormSection
                                dayKey={dayKey}
                                dayDetails={dayDetails}
                                pkgEventDetails={pkgEventDetails}
                                onChange={handleFieldChange}
                                onSelectCostume={onSelectCostume}
                                focusField={focusField}
                                readOnly={!canEditCostumes}
                                canEditProcess={canEditCostumeProcess}
                                contractId={contractId}
                            />
                        </CollapsibleSection>
                    )}
                </div>
            </div>
        </CollapsibleSection>
    );
};

export default EventDayForm;
