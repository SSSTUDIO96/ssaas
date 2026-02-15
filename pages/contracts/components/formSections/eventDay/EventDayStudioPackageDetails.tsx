
import React, { useState, useEffect, useMemo } from 'react';
import { StudioEventDayDetails, ComboPackage, StudioWeddingDetails, CostumeRoleKey, BlockedItemDetail, Staff } from '../../../../types';
import CostumeSelectionModal from './CostumeSelectionModal';
import EventDayForm from '../formSections/eventDay/EventDayForm';
import { useAuth } from '../../../../contexts/AuthContext';
import { PlusIcon, LinkIcon, CheckBadgeIcon, MapPinIcon, ClockIcon } from '../shared/Icons';
import { usePersonnel } from '../../../../contexts/AppContext';

interface EventDayStudioPackageDetailsProps {
    pkg: ComboPackage;
    details: StudioWeddingDetails;
    memberInfo: Record<string, any>;
    onChange: (newDetails: StudioWeddingDetails) => void;
    focusField?: string | null;
    contractId: string;
    canEditPhoto: boolean;
    canEditMakeup: boolean;
    canEditCostumes: boolean;
    // New permissions
    canAssignPhoto: boolean;
    canAssignMakeup: boolean;
}

const EventDayStudioPackageDetails: React.FC<EventDayStudioPackageDetailsProps> = ({ pkg, details, memberInfo, onChange, focusField, contractId, canEditPhoto, canEditMakeup, canEditCostumes, canAssignPhoto, canAssignMakeup }) => {
    const [costumeModalState, setCostumeModalState] = useState<{
        isOpen: boolean;
        dayKey: 'engagementDay' | 'weddingDay' | null;
        costumeKey: CostumeRoleKey | 'extraRentals' | null;
        selectionMode: 'single' | 'multi-quantity';
        mode: 'selection' | 'rent-more';
        initialFilters?: { category?: string; subCategory?: string; itemType?: string; };
        usageContext?: {
            contractId: string;
            startDate: string;
            endDate: string;
            eventDate?: string; // NEW: Added event date for smart quick pick
        };
    }>({ isOpen: false, dayKey: null, costumeKey: null, selectionMode: 'single', mode: 'selection' });

    const [openDays, setOpenDays] = useState({
        engagementDay: false,
        weddingDay: false,
    });

    const { user, checkPermission } = useAuth();
    const { staffList } = usePersonnel();

    const isDirector = checkPermission(undefined, ['Giám Đốc', 'Phó giám đốc']);

    useEffect(() => {
        if (focusField) {
            if (focusField.startsWith('engagementDay')) {
                setOpenDays({ engagementDay: true, weddingDay: false });
            } else if (focusField.startsWith('weddingDay')) {
                setOpenDays({ engagementDay: false, weddingDay: true });
            }
        }
    }, [focusField]);
    
    // Hàm hỗ trợ tính toán ngày (Pure function)
    const calculateDates = (engDateStr: string | undefined, wedDateStr: string | undefined) => {
        const parseDate = (dateStr: string | undefined): Date | null => {
            if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return null;
            const d = new Date(`${dateStr}T00:00:00`); 
            return isNaN(d.getTime()) ? null : d;
        };
        
        const formatDate = (date: Date | null): string => {
            if (!date) return '';
            const yyyy = date.getFullYear();
            const mm = String(date.getMonth() + 1).padStart(2, '0');
            const dd = String(date.getDate()).padStart(2, '0');
            return `${yyyy}-${mm}-${dd}`;
        };

        const engDate = parseDate(engDateStr);
        const wedDate = parseDate(wedDateStr);
        
        let result = {
            engPickup: '', engReturn: '',
            wedPickup: '', wedReturn: ''
        };

        // Logic gộp ngày (nếu cách nhau <= 2 ngày)
        if (engDate && wedDate) {
            const diffTime = Math.abs(wedDate.getTime() - engDate.getTime());
            const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

            if (diffDays <= 2) {
                const firstEventDate = engDate.getTime() < wedDate.getTime() ? engDate : wedDate;
                const lastEventDate = engDate.getTime() > wedDate.getTime() ? engDate : wedDate;

                const pickup = new Date(firstEventDate); pickup.setDate(pickup.getDate() - 2);
                const ret = new Date(lastEventDate); ret.setDate(ret.getDate() + 2);
                const commonPickup = formatDate(pickup);
                const commonReturn = formatDate(ret);

                result = { engPickup: commonPickup, engReturn: commonReturn, wedPickup: commonPickup, wedReturn: commonReturn };
            } else {
                // Tách riêng
                const ep = new Date(engDate); ep.setDate(ep.getDate() - 2);
                const er = new Date(engDate); er.setDate(er.getDate() + 2);
                
                const wp = new Date(wedDate); wp.setDate(wp.getDate() - 2);
                const wr = new Date(wedDate); wr.setDate(wr.getDate() + 2);
                
                result = { engPickup: formatDate(ep), engReturn: formatDate(er), wedPickup: formatDate(wp), wedReturn: formatDate(wr) };
            }
        } else {
            // Chỉ 1 ngày
            if (engDate) {
                const ep = new Date(engDate); ep.setDate(ep.getDate() - 2);
                const er = new Date(engDate); er.setDate(er.getDate() + 2);
                result.engPickup = formatDate(ep);
                result.engReturn = formatDate(er);
            }
            if (wedDate) {
                const wp = new Date(wedDate); wp.setDate(wp.getDate() - 2);
                const wr = new Date(wedDate); wr.setDate(wr.getDate() + 2);
                result.wedPickup = formatDate(wp);
                result.wedReturn = formatDate(wr);
            }
        }
        return result;
    };


    const handleDayChange = (dayKey: 'engagementDay' | 'weddingDay', newDayDetails: any) => {
        let updatedAllDetails = { ...details, [dayKey]: newDayDetails };

        // Kiểm tra xem ngày tổ chức có thay đổi không
        const oldDate = details[dayKey].date;
        const newDate = newDayDetails.date;

        // Nếu ngày thay đổi VÀ người dùng có quyền sửa trang phục (Lễ tân/Sale/Admin)
        if (newDate !== oldDate && canEditCostumes) {
            // Lấy ngày của cả 2 sự kiện từ dữ liệu mới nhất
            const engDate = dayKey === 'engagementDay' ? newDate : updatedAllDetails.engagementDay.date;
            const wedDate = dayKey === 'weddingDay' ? newDate : updatedAllDetails.weddingDay.date;

            // Tính toán lại ngày lấy/trả
            const calc = calculateDates(engDate, wedDate);

            // Cập nhật lại vào object tổng
            if (updatedAllDetails.engagementDay) {
                updatedAllDetails.engagementDay.pickupDate = calc.engPickup;
                updatedAllDetails.engagementDay.returnDate = calc.engReturn;
            }
            if (updatedAllDetails.weddingDay) {
                updatedAllDetails.weddingDay.pickupDate = calc.wedPickup;
                updatedAllDetails.weddingDay.returnDate = calc.wedReturn;
            }
        }

        onChange(updatedAllDetails);
    };
    
    // --- Helper to Collect ALL selected variants in this contract section (excluding current edit target) ---
    const getAllSelectedVariantIds = (
        currentDayKey: 'engagementDay' | 'weddingDay', 
        currentCostumeKey: CostumeRoleKey | 'extraRentals'
    ): string[] => {
        const selectedIds: string[] = [];
        
        ['engagementDay', 'weddingDay'].forEach(dKey => {
            const dayKey = dKey as 'engagementDay' | 'weddingDay';
            const day = details[dayKey];
            if (!day) return;

            const groups: (CostumeRoleKey | 'extraRentals')[] = ['bride', 'groom', 'groomsmen', 'bridesmaids', 'extraRentals'];
            
            groups.forEach(gKey => {
                // Skip the current group we are editing so we don't block ourselves
                if (dayKey === currentDayKey && gKey === currentCostumeKey) return;
                
                let items: any[] = [];
                if (gKey === 'extraRentals') {
                    items = day.costumes.extraRentals || [];
                } else {
                    items = day.costumes[gKey]?.items || [];
                }
                
                items.forEach(item => {
                    if (item.variantId) selectedIds.push(item.variantId);
                });
            });
        });
        
        return selectedIds;
    };

    const handleSelectCostume = (dayKey: 'engagementDay' | 'weddingDay', costumeKey: CostumeRoleKey | 'extraRentals', selMode: 'single' | 'multi-quantity', mode: 'selection' | 'rent-more') => {
        const isEngagement = dayKey === 'engagementDay';
        let initialFilters: { category?: string; subCategory?: string; itemType?: string; } = { category: 'Trang phục' };

        if (costumeKey === 'groom') {
            initialFilters.itemType = isEngagement ? 'Áo dài chú rể' : 'Vest Nam';
            initialFilters.subCategory = isEngagement ? 'Áo dài' : 'Vest';
        } else if (costumeKey === 'bride') {
            initialFilters.itemType = isEngagement ? 'Áo dài cô dâu' : 'Váy Cưới';
            initialFilters.subCategory = isEngagement ? 'Áo dài' : 'Váy';
        } else if (costumeKey === 'groomsmen') {
            initialFilters.itemType = 'Áo dài bê lễ Nam';
            initialFilters.subCategory = 'Áo dài';
        } else if (costumeKey === 'bridesmaids') {
            initialFilters.itemType = 'Áo dài bê lễ nữ';
            initialFilters.subCategory = 'Áo dài';
        } else {
            initialFilters = {};
        }

        const dayDetails = details[dayKey];
        
        // Pass startDate and endDate for availability check
        const startDate = dayDetails.pickupDate || '';
        const endDate = dayDetails.returnDate || '';
        // NEW: Pass actual event date for Quick Apply logic
        const eventDate = dayDetails.date || '';

        setCostumeModalState({
            isOpen: true,
            dayKey,
            costumeKey,
            selectionMode: selMode,
            mode,
            initialFilters,
            usageContext: {
                contractId: contractId,
                startDate: startDate,
                endDate: endDate,
                eventDate: eventDate, // Passed here
            }
        });
    };

    const handleSaveCostumes = (items: any[]) => {
        const { dayKey, costumeKey, mode } = costumeModalState;
        if (!dayKey || !costumeKey) return;

        const dayDetails = details[dayKey];
        const newCostumes = JSON.parse(JSON.stringify(dayDetails.costumes || { extraRentals: [] }));
        
        if (costumeKey !== 'extraRentals' && !newCostumes[costumeKey]) {
            newCostumes[costumeKey] = { useService: false, items: [], notes: '', status: 'Chưa chuẩn bị' };
        }

        if (mode === 'rent-more' && costumeKey !== 'extraRentals') {
            if (!newCostumes.extraRentals) newCostumes.extraRentals = [];
            newCostumes.extraRentals = newCostumes.extraRentals.filter((item: any) => item.source !== costumeKey);
            const newRentals = items.map(item => ({ ...item, source: costumeKey }));
            newCostumes.extraRentals.push(...newRentals);
            if(newCostumes[costumeKey]) newCostumes[costumeKey].items = [];
        } else if (costumeKey === 'extraRentals') {
            newCostumes.extraRentals = items.map(item => ({ ...item, source: 'extraRentals' }));
        } else {
            if(newCostumes[costumeKey]) newCostumes[costumeKey].items = items.map(item => ({ ...item, source: costumeKey }));
            newCostumes.extraRentals = newCostumes.extraRentals.filter((item: any) => item.source !== costumeKey);
        }

        const newDayDetails = { ...dayDetails, costumes: newCostumes };
        // Use onChange directly here instead of handleDayChange to avoid date recalc logic loop
        // But we want to keep the structure consistent, so construct full object
        const updatedAllDetails = { ...details, [dayKey]: newDayDetails };
        onChange(updatedAllDetails);

        setCostumeModalState({ isOpen: false, dayKey: null, costumeKey: null, selectionMode: 'single', mode: 'selection' });
    };

    // --- Detect Merged Dates for Visual Hint ---
    const isMergedDates = useMemo(() => {
        const d1 = details.engagementDay?.date;
        const d2 = details.weddingDay?.date;
        if (!d1 || !d2) return false;
        
        const date1 = new Date(d1);
        const date2 = new Date(d2);
        const diffTime = Math.abs(date2.getTime() - date1.getTime());
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        return diffDays <= 2;
    }, [details.engagementDay.date, details.weddingDay.date]);
    
    // Memoize blocked IDs to avoid recalculating every render, only when modal opens or details change
    const blockedVariantIds = useMemo(() => {
        if (!costumeModalState.isOpen || !costumeModalState.dayKey || !costumeModalState.costumeKey) return [];
        return getAllSelectedVariantIds(costumeModalState.dayKey, costumeModalState.costumeKey);
    }, [costumeModalState.isOpen, details]);

    return (
        <div>
            {costumeModalState.isOpen && (
                <CostumeSelectionModal
                    isOpen={costumeModalState.isOpen}
                    onClose={() => setCostumeModalState({ isOpen: false, dayKey: null, costumeKey: null, selectionMode: 'single', mode: 'selection' })}
                    onSave={handleSaveCostumes}
                    selectionMode={costumeModalState.selectionMode}
                    mode={costumeModalState.mode}
                    initialFilters={costumeModalState.initialFilters}
                    usageContext={costumeModalState.usageContext}
                    blockedVariantIds={blockedVariantIds} // PASS BLOCKED IDs
                    alreadySelected={
                        (() => {
                            if (!costumeModalState.dayKey || !costumeModalState.costumeKey) return [];
                            const day = details[costumeModalState.dayKey];
                            if (!day?.costumes) return [];
                            if (costumeModalState.mode === 'rent-more' && costumeModalState.costumeKey !== 'extraRentals') {
                                return day.costumes.extraRentals?.filter((item: any) => item.source === costumeModalState.costumeKey) || [];
                            }
                            if (costumeModalState.costumeKey === 'extraRentals') {
                                return day.costumes.extraRentals || [];
                            }
                            // Cast to correct type to access index
                            const key = costumeModalState.costumeKey as Exclude<CostumeRoleKey, 'extraRentals'>;
                            return day.costumes[key]?.items || [];
                        })()
                    }
                />
            )}
            
            {isMergedDates && (
                <div className="mb-3">
                    <span className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded-full border border-blue-200 flex items-center gap-1 w-fit">
                        <LinkIcon className="h-3 w-3" />
                        Lịch lấy/trả trang phục được gộp chung
                    </span>
                </div>
            )}

            <div className="space-y-4">
                <EventDayForm
                    dayKey="engagementDay"
                    dayDetails={details.engagementDay}
                    pkg={pkg}
                    onChange={handleDayChange}
                    memberInfo={memberInfo}
                    onSelectCostume={handleSelectCostume}
                    focusField={focusField}
                    isOuterOpen={openDays.engagementDay}
                    onOuterToggle={() => setOpenDays(prev => ({...prev, engagementDay: !prev.engagementDay}))}
                    canEditPhoto={canEditPhoto}
                    canEditMakeup={canEditMakeup}
                    canEditCostumes={canEditCostumes}
                    canAssignPhoto={canAssignPhoto}
                    canAssignMakeup={canAssignMakeup}
                    contractId={contractId} // Pass contractId
                />
                <EventDayForm
                    dayKey="weddingDay"
                    dayDetails={details.weddingDay}
                    pkg={pkg}
                    onChange={handleDayChange}
                    memberInfo={memberInfo}
                    onSelectCostume={handleSelectCostume}
                    focusField={focusField}
                    isOuterOpen={openDays.weddingDay}
                    onOuterToggle={() => setOpenDays(prev => ({...prev, weddingDay: !prev.weddingDay}))}
                    canEditPhoto={canEditPhoto}
                    canEditMakeup={canEditMakeup}
                    canEditCostumes={canEditCostumes}
                    canAssignPhoto={canAssignPhoto}
                    canAssignMakeup={canAssignMakeup}
                    contractId={contractId} // Pass contractId
                />
            </div>
            
             {/* Extra Rentals Section - ALIGNED AND CLEANED UP */}
            <div className="mt-4 pt-4 border-t border-app">
                 <div className="flex justify-between items-center mb-3">
                    <h6 className="text-sm font-bold text-gray-600 dark:text-gray-400 uppercase">Thuê thêm (Ngoài gói)</h6>
                    {(!canEditCostumes && !details.engagementDay.costumes.extraRentals?.length && !details.weddingDay.costumes.extraRentals?.length) ? null : (
                        <div className="flex gap-2">
                             {/* Note: We use Engagement Day details to store extra rentals technically, but logic handles merging */}
                            {(!details.engagementDay.costumes.extraRentals?.length) && (
                                <button 
                                    type="button" 
                                    onClick={() => handleSelectCostume('engagementDay', 'extraRentals', 'multi-quantity', 'rent-more')} 
                                    className={`text-xs font-bold text-white bg-violet-600 hover:bg-violet-700 px-3 py-1.5 rounded-full shadow-sm flex items-center gap-1 transition-colors disabled:opacity-50`}
                                    disabled={!canEditCostumes}
                                >
                                    <PlusIcon className="h-3 w-3"/> Thêm đồ thuê
                                </button>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default EventDayStudioPackageDetails;
