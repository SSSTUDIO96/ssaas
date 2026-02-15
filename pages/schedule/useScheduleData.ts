
import { useMemo } from 'react';
import { useContracts, usePersonnel } from '../../contexts/AppContext';
import { Contract, Staff, Team, StudioEventDayDetails, ComboPackage, CostumeServiceSelection, CostumeGroupStatus, LeaveRequest, ConceptShoot, SingleService } from '../../types';
import { getContractSuffix } from '../../utils/textUtils';
import { toLocalDateString } from '../../utils/dateUtils';
import { initialSingleServices } from '../../data/pricing/singleServices';

export interface FormattedEvent {
    id: string;
    date: string;
    startTime?: string;
    endTime?: string;
    timeDisplay?: string;
    title: string;
    customerName: string;
    zaloGroupName: string;
    staff: { id: number; name: string; team: Team }[];
    type: string;
    contractId: string;
    focusField: string;
    status?: string;
    completionDetails?: string;
    missingRoles?: string[];
    isLateCompletion?: boolean;
    location?: string;
    notes?: string;
}

const getStaffDetails = (staffIds: (number | undefined)[], staffMap: Map<number, Staff>): { id: number; name: string; team: Team }[] => {
    return staffIds
        .filter((id): id is number => id !== undefined)
        .map(id => staffMap.get(id))
        .filter((staff): staff is Staff => staff !== undefined)
        .map(staff => ({ id: staff.id, name: staff.name, team: staff.team }));
};

const getOverallCostumeStatus = (day: StudioEventDayDetails): CostumeGroupStatus | undefined => {
    const statuses: (CostumeGroupStatus | undefined)[] = Object.values(day.costumes)
        .filter(c => typeof c === 'object' && c !== null && 'items' in c && ((c as any).useService || c.items?.length > 0))
        .map(c => (c as CostumeServiceSelection).status);

    if (statuses.length === 0) return undefined;
    if (statuses.every(s => s === 'Đã lấy')) return 'Đã lấy';
    if (statuses.some(s => s === 'Đã lấy một phần') || (statuses.some(s => s === 'Đã lấy') && statuses.some(s => s === 'Đã chuẩn bị'))) return 'Đã lấy một phần';
    if (statuses.every(s => s === 'Đã chuẩn bị' || s === 'Đã lấy một phần' || s === 'Đã lấy')) return 'Đã chuẩn bị';
    if (statuses.some(s => s === 'Chưa chuẩn bị')) return 'Chưa chuẩn bị';
    return undefined;
};

const resolveAddress = (
    locationType: string | undefined,
    otherAddress: string | undefined,
    memberInfo: any,
    customerInfo: any
): string => {
    if (!locationType || locationType === 'studio') return 'Tại Studio';

    const brideAddr = memberInfo?.brideAddress || customerInfo.address;
    const groomAddr = memberInfo?.groomAddress || 'Nhà Trai (Chưa cập nhật)';

    if (locationType === 'home_bride' || locationType === 'bride_home') {
        return `Nhà Gái: ${brideAddr}`;
    }
    if (locationType === 'home_groom' || locationType === 'groom_home') {
        return `Nhà Trai: ${groomAddr}`;
    }
    if (locationType === 'groom_to_bride') {
        return `Nhà Trai ➝ Nhà Gái: ${groomAddr} -> ${brideAddr}`;
    }
    if (locationType === 'bride_to_groom') {
        return `Nhà Gái ➝ Nhà Trai: ${brideAddr} -> ${groomAddr}`;
    }
    if (locationType === 'other') {
        return otherAddress ? `Khác: ${otherAddress}` : 'Địa điểm khác';
    }
    return 'Chưa chọn vị trí';
};

export const useScheduleData = () => {
    const { contracts, adHocEvents, leaveRequests, conceptShoots, otRequests, lateEarlyRequests } = useContracts();
    const { staffList } = usePersonnel();

    const staffMap = useMemo(() => new Map<number, Staff>(staffList.map(s => [s.id, s])), [staffList]);

    const allEvents = useMemo(() => {
        const events: FormattedEvent[] = [];
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const determineEventStatus = (eventDateStr: string, isCompleted: boolean | undefined, completionInfo?: { by?: string; at?: string }) => {
            const eventDate = new Date(eventDateStr);
            eventDate.setHours(0, 0, 0, 0);

            let statusLabel = 'Chưa tới';
            let isLate = false;
            let detailStr = undefined;

            if (isCompleted) {
                if (completionInfo && completionInfo.at) {
                    const completedAt = new Date(completionInfo.at);
                    const deadline = new Date(eventDateStr);
                    deadline.setHours(23, 59, 59, 999);

                    const timeStr = completedAt.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
                    const dateStr = completedAt.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' });

                    if (completedAt > deadline) {
                        statusLabel = 'Hoàn thành muộn';
                        isLate = true;
                        // SHOW FULL DATE AND TIME FOR LATE COMPLETION
                        detailStr = `TRẢ MUỘN: ${completionInfo.by} lúc ${timeStr} ngày ${dateStr}`;
                    } else {
                        statusLabel = 'Đã hoàn thành';
                        // Standard completion shows time only if same day, or minimal info
                        detailStr = `Xong: ${completionInfo.by} (${timeStr})`;
                    }
                } else {
                    statusLabel = 'Đã hoàn thành';
                }

                return {
                    status: statusLabel,
                    isLateCompletion: isLate,
                    details: detailStr
                };
            }
            if (eventDate > today) return { status: 'Chưa tới', isLateCompletion: false };
            if (eventDate.getTime() === today.getTime()) return { status: 'Đang thực hiện', isLateCompletion: false };
            if (eventDate < today) return { status: 'Quá hạn', isLateCompletion: true }; // Mark as late completion needed
            return { status: 'Chưa tới', isLateCompletion: false };
        };

        const receptionStaff = staffList.filter(s => s.team === 'Lễ Tân');
        const receptionStaffIds = receptionStaff.map(s => s.id);
        const receptionStaffDetails = getStaffDetails(receptionStaffIds, staffMap);

        contracts.forEach(contract => {
            if (contract.status === 'Đã hủy') return;

            const zaloGroupName = contract.zaloGroup?.name || `${contract.id} ${contract.customerInfo.name}`;
            const customerName = contract.customerInfo.name;
            const mainPackage = contract.items.find(i => i.type === 'Gói Combo');
            const memberInfo = mainPackage?.memberInfo || {};

            // REMOVED EARLY RETURN: if (!mainPackage) return;
            // Now checking mainPackage existence before using it in Shoot/Wedding logic


            // 1. Shoot Day Events
            // 1. Shoot Day Events (Only for Combo Packages)
            if (mainPackage && mainPackage.shootDayInfo?.date) {
                const pkg = mainPackage.item as ComboPackage;

                const allStaffIds = new Set<number>();

                // Add Photo, Sale, Reception (General)
                Object.entries(mainPackage.shootDayInfo.personnel).forEach(([team, staffId]) => {
                    if (team !== 'Makeup' && typeof staffId === 'number') allStaffIds.add(staffId);
                });

                // Add all Receptions
                receptionStaffIds.forEach(id => allStaffIds.add(id));

                let shouldIncludeMakeup = true;
                if (pkg.category === 'Baby') {
                    shouldIncludeMakeup = mainPackage.shootDayInfo.concepts.some(concept =>
                        concept.makeupAssignments && Object.values(concept.makeupAssignments).some(assignment => (assignment as any).enabled)
                    );
                }

                const missingRoles: string[] = [];
                if (!mainPackage.shootDayInfo.personnel.Photo) missingRoles.push('Photo');

                if (shouldIncludeMakeup) {
                    let hasAnyMakeup = false;
                    if (mainPackage.shootDayInfo.personnel.Makeup) {
                        allStaffIds.add(mainPackage.shootDayInfo.personnel.Makeup);
                        hasAnyMakeup = true;
                    }
                    mainPackage.shootDayInfo.concepts.forEach(concept => {
                        if (concept.makeupAssignments) {
                            Object.values(concept.makeupAssignments).forEach(assignment => {
                                if ((assignment as any).enabled && (assignment as any).staffId) {
                                    allStaffIds.add(Number((assignment as any).staffId));
                                    hasAnyMakeup = true;
                                }
                            });
                        }
                    });
                    if (!hasAnyMakeup) missingRoles.push('Makeup');
                }

                const combinedStaff = getStaffDetails(Array.from(allStaffIds), staffMap);
                const comp = mainPackage.shootDayInfo.completionStatus;
                const isShootDone = !!(comp?.Photo && comp?.Makeup && comp?.Reception);

                let completionDetailStr = undefined;
                let latestCompletionTime = '';
                if (isShootDone) {
                    let latestTime = 0; let latestUser = '';
                    if (comp?.completedAt) {
                        Object.entries(comp.completedAt).forEach(([role, time]) => {
                            if (typeof time !== 'string') return;
                            const t = new Date(time).getTime();
                            if (t > latestTime) { latestTime = t; latestUser = comp.completedBy?.[role] || role; latestCompletionTime = time; }
                        });
                    }
                    // Pass through to determineEventStatus to handle formatting
                }
                const { status, isLateCompletion, details } = determineEventStatus(mainPackage.shootDayInfo.date, isShootDone, isShootDone ? { at: latestCompletionTime, by: 'Ekip' } : undefined);

                const eventTitle = shouldIncludeMakeup ? `Makeup & Chụp ${pkg.category}` : `Chụp ảnh ${pkg.category}`;

                // Priority Logic for Overdue Focus
                const focusField = isLateCompletion ? 'shootDayInfo.completionStatus' : 'shootDayInfo';

                events.push({
                    id: `${contract.id}-shootDay`,
                    date: mainPackage.shootDayInfo.date,
                    startTime: mainPackage.shootDayInfo.startTime,
                    endTime: mainPackage.shootDayInfo.endTime,
                    timeDisplay: !mainPackage.shootDayInfo.startTime ? 'Chưa chốt giờ' : undefined,
                    title: eventTitle,
                    customerName: customerName || 'Khách lẻ',
                    zaloGroupName,
                    staff: combinedStaff,
                    type: 'Chụp ảnh Studio',
                    contractId: contract.id,
                    focusField: focusField,
                    status: status,
                    isLateCompletion,
                    completionDetails: details,
                    missingRoles: missingRoles,
                    location: 'Tại Studio'
                });
            }

            // 2. Studio Wedding Day Events
            if (mainPackage && mainPackage.studioWeddingDetails) {
                const { engagementDay, weddingDay } = mainPackage.studioWeddingDetails;
                const isSameDate = (d1?: string, d2?: string) => d1 && d2 && d1 === d2;
                const isCombinedEvent = isSameDate(engagementDay.date, weddingDay.date);

                const processDay = (day: StudioEventDayDetails, dayName: string, dayKey: 'engagementDay' | 'weddingDay', isCombinedMode: boolean = false) => {
                    if (!day.date) return;
                    const isMainEventDone = day.completionStatus?.Photo || day.completionStatus?.Makeup;
                    const { status: mainStatus, isLateCompletion: isMainLate } = determineEventStatus(day.date, isMainEventDone);

                    const mainFocusField = isMainLate ? `${dayKey}.completionStatus` : dayKey;

                    if (!isCombinedMode) {
                        events.push({
                            id: `${contract.id}-event${dayKey}`,
                            date: day.date,
                            title: `Ngày ${dayName}`,
                            customerName: customerName || 'Khách lẻ',
                            zaloGroupName,
                            staff: [],
                            type: `Ngày ${dayName}`,
                            contractId: contract.id,
                            focusField: mainFocusField,
                            status: mainStatus,
                            location: 'Tư gia',
                            isLateCompletion: isMainLate
                        });
                    }

                    if (day.makeup.useService) {
                        const isMakeupDone = day.completionStatus?.Makeup;
                        const completionInfo = isMakeupDone ? {
                            at: day.completionStatus?.completedAt?.Makeup,
                            by: day.completionStatus?.completedBy?.Makeup || 'Makeup'
                        } : undefined;

                        const { status, details, isLateCompletion } = determineEventStatus(day.date, isMakeupDone, completionInfo);
                        const staffList = day.makeup.staffId ? getStaffDetails([day.makeup.staffId], staffMap) : [];
                        const locationText = resolveAddress(day.makeup.locationType, day.makeup.otherLocationAddress, memberInfo, contract.customerInfo);
                        const mkFocusField = isLateCompletion ? `${dayKey}.completionStatus` : `${dayKey}.makeup`;

                        events.push({
                            id: `${contract.id}-makeup${dayKey}`,
                            date: day.date,
                            startTime: day.makeup.startTime,
                            endTime: day.makeup.endTime,
                            timeDisplay: !day.makeup.startTime ? 'Chưa chốt giờ' : undefined,
                            title: `Makeup Cô dâu - ${dayName}`,
                            customerName: customerName || 'Khách lẻ',
                            zaloGroupName,
                            staff: staffList,
                            type: 'Makeup',
                            contractId: contract.id,
                            focusField: mkFocusField,
                            status: status,
                            isLateCompletion,
                            completionDetails: details,
                            missingRoles: !day.makeup.staffId ? ['Makeup'] : undefined,
                            location: locationText
                        });
                    }

                    if (day.photography.useService) {
                        const isPhotoDone = day.completionStatus?.Photo;
                        const completionInfo = isPhotoDone ? {
                            at: day.completionStatus?.completedAt?.Photo,
                            by: day.completionStatus?.completedBy?.Photo || 'Photo'
                        } : undefined;

                        const { status, details, isLateCompletion } = determineEventStatus(day.date, isPhotoDone, completionInfo);
                        const photoLoc = resolveAddress(day.photography.locationType, day.photography.otherLocationAddress, memberInfo, contract.customerInfo);
                        let photoTitle = `Chụp ảnh Ngày ${dayName}`;
                        if (isCombinedEvent) photoTitle = `Chụp ảnh ngày Cưới Hỏi chung`;
                        const phFocusField = isLateCompletion ? `${dayKey}.completionStatus` : `${dayKey}.photography`;

                        events.push({
                            id: `${contract.id}-photo${dayKey}`,
                            date: day.date,
                            startTime: day.photography.startTime,
                            endTime: day.photography.endTime,
                            timeDisplay: !day.photography.startTime ? 'Chưa chốt giờ' : undefined,
                            title: photoTitle,
                            customerName: customerName || 'Khách lẻ',
                            zaloGroupName,
                            staff: getStaffDetails([day.photography.staffId], staffMap),
                            type: 'Chụp ảnh Sự kiện',
                            contractId: contract.id,
                            focusField: phFocusField,
                            status: status, // Now reflects "Đã hoàn thành" if confirmed
                            isLateCompletion,
                            completionDetails: details,
                            missingRoles: !day.photography.staffId ? ['Photo'] : undefined,
                            location: photoLoc
                        });
                    }
                };

                if (isCombinedEvent) {
                    const date = engagementDay.date!;
                    const isMainEventDone = engagementDay.completionStatus?.Photo || weddingDay.completionStatus?.Photo;
                    const { status: mainStatus, isLateCompletion } = determineEventStatus(date, isMainEventDone);
                    const mainFocusField = isLateCompletion ? `engagementDay.completionStatus` : `engagementDay`;

                    events.push({
                        id: `${contract.id}-eventCombined`,
                        date: date,
                        title: `Ăn hỏi Cưới chung`,
                        customerName: customerName || 'Khách lẻ',
                        zaloGroupName,
                        staff: [],
                        type: `Ngày Ăn hỏi`,
                        contractId: contract.id,
                        focusField: mainFocusField,
                        status: mainStatus,
                        location: 'Tư gia',
                        isLateCompletion
                    });
                    processDay(engagementDay, 'Ăn hỏi', 'engagementDay', true);
                    processDay(weddingDay, 'Cưới', 'weddingDay', true);
                } else {
                    processDay(engagementDay, 'Ăn hỏi', 'engagementDay');
                    processDay(weddingDay, 'Cưới', 'weddingDay');
                }

                // --- COSTUME LOGISTICS ---
                const engPickup = engagementDay.pickupDate;
                const wedPickup = weddingDay.pickupDate;

                if (engPickup && wedPickup && isSameDate(engPickup, wedPickup)) {
                    const costumeStatus = getOverallCostumeStatus(engagementDay);
                    const isPickedUp = engagementDay.completionStatus?.Reception || costumeStatus === 'Đã lấy' || costumeStatus === 'Đã lấy một phần';
                    const { status, isLateCompletion } = determineEventStatus(engPickup, isPickedUp);

                    events.push({ id: `${contract.id}-pickupMerged`, date: engPickup, title: `Lấy trang phục (Cưới hỏi)`, customerName: customerName || 'Khách lẻ', zaloGroupName, staff: receptionStaffDetails, type: 'Bàn giao Trang phục', contractId: contract.id, focusField: `engagementDay.costumes`, status: status, location: 'Tại Studio', isLateCompletion });
                } else {
                    if (engPickup) {
                        const costumeStatus = getOverallCostumeStatus(engagementDay);
                        const isPickedUp = engagementDay.completionStatus?.Reception || costumeStatus === 'Đã lấy' || costumeStatus === 'Đã lấy một phần';
                        const { status, isLateCompletion } = determineEventStatus(engPickup, isPickedUp);
                        events.push({ id: `${contract.id}-pickupEng`, date: engPickup, title: `Lấy trang phục Ăn hỏi`, customerName: customerName || 'Khách lẻ', zaloGroupName, staff: receptionStaffDetails, type: 'Bàn giao Trang phục', contractId: contract.id, focusField: `engagementDay.costumes`, status: status, location: 'Tại Studio', isLateCompletion });
                    }
                    if (wedPickup) {
                        const costumeStatus = getOverallCostumeStatus(weddingDay);
                        const isPickedUp = weddingDay.completionStatus?.Reception || costumeStatus === 'Đã lấy' || costumeStatus === 'Đã lấy một phần';
                        const { status, isLateCompletion } = determineEventStatus(wedPickup, isPickedUp);
                        events.push({ id: `${contract.id}-pickupWed`, date: wedPickup, title: `Lấy trang phục Cưới`, customerName: customerName || 'Khách lẻ', zaloGroupName, staff: receptionStaffDetails, type: 'Bàn giao Trang phục', contractId: contract.id, focusField: `weddingDay.costumes`, status: status, location: 'Tại Studio', isLateCompletion });
                    }
                }

                // RETURN
                const engReturn = engagementDay.returnDate;
                const wedReturn = weddingDay.returnDate;

                if (engReturn && wedReturn && isSameDate(engReturn, wedReturn)) {
                    const isReturned = engagementDay.completionStatus?.Reception;
                    const { status, details, isLateCompletion } = determineEventStatus(engReturn, isReturned, undefined);
                    events.push({ id: `${contract.id}-returnMerged`, date: engReturn, title: `Trả trang phục (Cưới hỏi)`, customerName: customerName || 'Khách lẻ', zaloGroupName, staff: receptionStaffDetails, type: 'Bàn giao Trang phục', contractId: contract.id, focusField: `engagementDay.costumes`, status: status, isLateCompletion, completionDetails: details, location: 'Tại Studio' });
                } else {
                    if (engReturn) {
                        const isReturned = engagementDay.completionStatus?.Reception;
                        const { status, details, isLateCompletion } = determineEventStatus(engReturn, isReturned, undefined);
                        events.push({ id: `${contract.id}-returnEng`, date: engReturn, title: `Trả trang phục Ăn hỏi`, customerName: customerName || 'Khách lẻ', zaloGroupName, staff: receptionStaffDetails, type: 'Bàn giao Trang phục', contractId: contract.id, focusField: `engagementDay.costumes`, status: status, isLateCompletion, completionDetails: details, location: 'Tại Studio' });
                    }
                    if (wedReturn) {
                        const isReturned = weddingDay.completionStatus?.Reception;
                        const { status, details, isLateCompletion } = determineEventStatus(wedReturn, isReturned, undefined);
                        events.push({ id: `${contract.id}-returnWed`, date: wedReturn, title: `Trả trang phục Cưới`, customerName: customerName || 'Khách lẻ', zaloGroupName, staff: receptionStaffDetails, type: 'Bàn giao Trang phục', contractId: contract.id, focusField: `weddingDay.costumes`, status: status, isLateCompletion, completionDetails: details, location: 'Tại Studio' });
                    }
                }
            }

            if (mainPackage && mainPackage.productHandoverInfo) {
                const { editedPhotoInfo, printedProductInfo, productHandoverStatus, progressHistory } = mainPackage.productHandoverInfo;
                const handoverStaff = getStaffDetails([mainPackage.productHandoverInfo.assignedStaffId], staffMap);

                const findCompletionTime = (targetStatus: string) => {
                    if (!progressHistory) return undefined;
                    const entry = [...progressHistory].reverse().find(h => h.status === targetStatus);
                    return entry ? { at: entry.date, by: entry.user } : undefined;
                };

                // 1. EDITING COMPLETION -> Focus: Product Handover Confirmation Area
                if (editedPhotoInfo.returnDate) {
                    // Update: Considered 'Done' if status is AT LEAST 'Đã sửa (Chờ kiểm tra)' or any subsequent status
                    const doneStatuses = [
                        'Đã sửa (Chờ kiểm tra)',
                        'Sửa OK (Hoàn tất)',
                        'Sửa OK (Chờ chọn, gửi in)',
                        'Đã gửi in (Chờ kiểm tra)',
                        'Đã nhận ảnh in (Chờ bàn giao)',
                        'Bàn giao hoàn tất'
                    ];
                    const isEditedDone = productHandoverStatus ? doneStatuses.includes(productHandoverStatus) : false;

                    let completionInfo = undefined;
                    if (isEditedDone) {
                        // Try to find the timestamp of when it was marked as Done (or similar status)
                        completionInfo = findCompletionTime('Đã sửa (Chờ kiểm tra)') || findCompletionTime('Sửa OK (Hoàn tất)');
                    }
                    const { status: timeStatus, isLateCompletion, details } = determineEventStatus(editedPhotoInfo.returnDate, isEditedDone, completionInfo);

                    let displayStatus = timeStatus;
                    // --- UPDATED LOGIC: Use Detailed Status if Active (In Progress/Waiting) ---
                    if (!isEditedDone && productHandoverStatus && productHandoverStatus !== 'Chưa chụp') {
                        // Display the specific workflow status (e.g. "Đã chọn ảnh sửa (Chờ sửa)")
                        displayStatus = productHandoverStatus;
                        // Add "Trễ" prefix if overdue
                        if (isLateCompletion) {
                            displayStatus = `Trễ: ${productHandoverStatus}`;
                        }
                    }

                    events.push({
                        id: `${contract.id}-returnEdited`,
                        date: editedPhotoInfo.returnDate,
                        title: `Trả File ảnh sửa`,
                        customerName: customerName || 'Khách lẻ',
                        zaloGroupName,
                        staff: handoverStaff,
                        type: 'Bàn giao Ảnh sửa',
                        contractId: contract.id,
                        focusField: 'productHandoverInfo.productHandoverStatus',
                        status: displayStatus, // Use detailed status
                        isLateCompletion,
                        completionDetails: details,
                        missingRoles: !mainPackage.productHandoverInfo.assignedStaffId ? ['Hậu kỳ'] : undefined,
                        location: 'Online'
                    });
                }

                // 2. PRINTING COMPLETION -> Focus: Product Handover Confirmation Area
                if (printedProductInfo.returnDate) {
                    const isPrintsDone = productHandoverStatus === 'Bàn giao hoàn tất';
                    const completionInfo = isPrintsDone ? findCompletionTime('Bàn giao hoàn tất') : undefined;
                    const { status: timeStatus, isLateCompletion, details } = determineEventStatus(printedProductInfo.returnDate, isPrintsDone, completionInfo);

                    let displayStatus = timeStatus;
                    // --- UPDATED LOGIC: Show detailed status for all phases until completed ---
                    if (!isPrintsDone && productHandoverStatus && productHandoverStatus !== 'Chưa chụp') {
                        // Show current detailed status (includes both editing & printing phases)
                        const allPhases = [
                            'Đã chụp (Chờ gửi ảnh gốc)',
                            'Đã gửi ảnh gốc (Chờ chọn ảnh sửa)',
                            'Đã chọn ảnh sửa (Chờ sửa)',
                            'Đã sửa (Chờ kiểm tra)',
                            'Sửa OK (Chờ chọn, gửi in)',
                            'Đã gửi in (Chờ kiểm tra)',
                            'Đã nhận ảnh in (Chờ bàn giao)'
                        ];
                        if (allPhases.includes(productHandoverStatus)) {
                            displayStatus = productHandoverStatus;
                            if (isLateCompletion) {
                                displayStatus = `Trễ: ${productHandoverStatus}`;
                            }
                        }
                    }

                    events.push({
                        id: `${contract.id}-returnPrinted`,
                        date: printedProductInfo.returnDate,
                        title: `Trả Ảnh in`,
                        customerName: customerName || 'Khách lẻ',
                        zaloGroupName,
                        staff: receptionStaffDetails,
                        type: 'Bàn giao Ảnh in',
                        contractId: contract.id,
                        focusField: 'productHandoverInfo.printedProductInfo.statusAction',
                        status: displayStatus, // Use detailed status
                        isLateCompletion,
                        completionDetails: details,
                        location: 'Tại Studio'
                    });
                }
            }


            // 4. PSC (Phóng Sự Cưới) Events
            contract.items.forEach(item => {
                if (item.type === 'Gói Combo') {
                    const pkg = item.item as ComboPackage;
                    if (pkg.category === 'PSC' && item.pscDetails?.eventDate) {
                        const pscDetails = item.pscDetails;

                        // Collect all photographers
                        const photographerIds = pscDetails.photographers
                            .filter(p => p.staffId !== undefined)
                            .map(p => p.staffId!);
                        const staffList = getStaffDetails(photographerIds, staffMap);

                        // Determine completion status
                        // PSC doesn't have built-in completion tracking yet, so default to event-based
                        const { status, isLateCompletion } = determineEventStatus(pscDetails.eventDate, false);

                        // Build location text
                        let locationText = 'Chưa xác định';
                        if (pscDetails.locationType === 'groom_home') locationText = 'Nhà Trai';
                        else if (pscDetails.locationType === 'bride_home') locationText = 'Nhà Gái';
                        else if (pscDetails.locationType === 'venue') locationText = pscDetails.locationAddress || 'Nhà hàng/Địa điểm';
                        else if (pscDetails.locationType === 'other') locationText = pscDetails.locationAddress || 'Địa điểm khác';

                        // Build notes for photographer assignments
                        let assignmentNotes: string[] = [];
                        pscDetails.photographers.forEach((p, i) => {
                            const staff = p.staffId ? staffMap.get(p.staffId) : null;
                            const staffName = staff?.name || 'Chưa gán';
                            const timeStr = p.startTime && p.endTime ? `${p.startTime}-${p.endTime}` : 'Chưa chốt giờ';
                            const locStr = p.location || '';
                            assignmentNotes.push(`- Thợ ${i + 1}: ${staffName} [${timeStr}]${locStr ? ` tại ${locStr}` : ''}`);
                        });

                        // Get earliest start time for display
                        const earliestTime = pscDetails.photographers
                            .filter(p => p.startTime)
                            .sort((a, b) => (a.startTime || '').localeCompare(b.startTime || ''))[0]?.startTime;

                        events.push({
                            id: `${contract.id}-psc-${item.id}`,
                            date: pscDetails.eventDate,
                            startTime: earliestTime,
                            timeDisplay: !earliestTime ? 'Chưa chốt giờ' : undefined,
                            title: `Phóng Sự Cưới: ${customerName || 'Khách'}`,
                            customerName: customerName || 'Khách lẻ',
                            zaloGroupName,
                            staff: staffList,
                            type: 'Chụp PSC',
                            contractId: contract.id,
                            focusField: 'pscDetails',
                            status: status,
                            isLateCompletion,
                            missingRoles: staffList.length < (pkg.pscConfig?.photoCount || 1) ? ['Photo'] : undefined,
                            location: locationText,
                            notes: assignmentNotes.length > 0 ? `Phân công:\n${assignmentNotes.join('\n')}` : undefined
                        });
                    }
                }
            });

            // 5. Single Service Makeup Events
            contract.items.forEach(item => {
                if (item.type === 'Dịch vụ lẻ' && (item.item as SingleService).category === 'Makeup' && item.makeupDetail && item.executionDate) {
                    const makeupDetail = item.makeupDetail;
                    const staffId = makeupDetail.staffId;
                    const staffList = staffId ? getStaffDetails([staffId], staffMap) : [];

                    const isMakeupDone = item.completionStatus?.Makeup;
                    const { status, details, isLateCompletion } = determineEventStatus(item.executionDate, isMakeupDone);

                    const locationText = resolveAddress(makeupDetail.locationType, makeupDetail.otherLocationAddress, {}, contract.customerInfo);

                    // --- GROUPED MAKEUP EVENT LOGIC ---
                    // 1. Gather all staff involved (Main + Extras)
                    let allStaffIds = new Set<string>();
                    if (staffId) allStaffIds.add(String(staffId));

                    // 2. Build Detailed Notes for the Card
                    let assignmentDetails: string[] = [];

                    // Main Service Detail
                    const mainStaffName = staffList.length > 0 ? staffList.map(s => s.name).join(', ') : 'Chưa gán';
                    const mainTime = makeupDetail.startTime ? `${makeupDetail.startTime}-${makeupDetail.endTime}` : 'Chưa chốt giờ';
                    assignmentDetails.push(`- CD (Chính): ${mainStaffName} [${mainTime}]`);

                    // Extra Services Detail
                    if (makeupDetail.extraServices && makeupDetail.extraServices.length > 0) {
                        makeupDetail.extraServices.forEach((extra: any) => {
                            if (extra.staffId) allStaffIds.add(String(extra.staffId));

                            const eStaffList = extra.staffId ? getStaffDetails([extra.staffId], staffMap) : [];
                            const eStaffName = eStaffList.length > 0 ? eStaffList.map((s: any) => s.name).join(', ') : 'Chưa gán';

                            let extraTarget = extra.name || 'Khách phụ';
                            if (extra.target === 'bride_mother') extraTarget = 'Mẹ Cô Dâu';
                            else if (extra.target === 'groom_mother') extraTarget = 'Mẹ Chú Rể';

                            const eTime = extra.startTime ? `${extra.startTime}-${extra.endTime}` : (makeupDetail.startTime ? `${makeupDetail.startTime} (theo chính)` : 'Chưa chốt');

                            assignmentDetails.push(`- ${extraTarget}: ${eStaffName} [${eTime}]`);
                        });
                    }

                    // 3. Resolve Final Staff List
                    const consolidatedStaff = getStaffDetails(Array.from(allStaffIds).map(Number), staffMap);

                    // 4. Construct Title
                    let eventTitle = `Makeup: ${customerName || 'Khách lẻ'}`;
                    if (makeupDetail.extraServices?.length > 0) {
                        eventTitle += ` (+${makeupDetail.extraServices.length} người)`;
                    }

                    // 5. Merge Notes
                    const combinedNotes = [
                        contract.notes ? `Ghi chú HĐ: ${contract.notes}` : '',
                        assignmentDetails.length > 0 ? `Chi tiết nhân sự:\n${assignmentDetails.join('\n')}` : ''
                    ].filter(Boolean).join('\n\n');

                    events.push({
                        id: `${contract.id}-singleMakeup-${item.id}`,
                        date: item.executionDate,
                        startTime: makeupDetail.startTime,
                        endTime: makeupDetail.endTime,
                        timeDisplay: !makeupDetail.startTime ? 'Chưa chốt giờ' : undefined,
                        title: eventTitle,
                        customerName: customerName || 'Khách lẻ',
                        zaloGroupName,
                        staff: consolidatedStaff,
                        type: 'Makeup',
                        contractId: contract.id,
                        focusField: '',
                        status: status,
                        isLateCompletion,
                        completionDetails: details,
                        missingRoles: consolidatedStaff.length === 0 ? ['Makeup'] : undefined, // Simplistic check
                        location: locationText,
                        notes: combinedNotes
                    });
                }
            });
        });

        // ... (Ad Hoc Events mapping) ...
        adHocEvents.forEach(event => {
            events.push({
                id: event.id,
                date: event.date,
                startTime: event.startTime,
                endTime: event.endTime,
                title: event.title,
                customerName: event.title, // Fallback
                zaloGroupName: '',
                staff: getStaffDetails(event.assignedStaffIds, staffMap),
                type: event.type,
                contractId: event.contractId || '',
                focusField: '', // No specific field
                location: 'Tại Studio'
            });
        });

        // ... (Leave Requests mapping) ...
        leaveRequests.forEach(req => {
            if (req.status === 'Đã duyệt') {
                const staff = staffMap.get(req.staffId);
                if (staff) {
                    events.push({
                        id: req.id,
                        date: req.startDate, // Start date mainly
                        title: `${staff.name} nghỉ phép`,
                        customerName: '',
                        zaloGroupName: '',
                        staff: [{ id: staff.id, name: staff.name, team: staff.team }],
                        type: 'Nghỉ Phép/Vắng',
                        contractId: '',
                        focusField: '',
                        status: 'Đã duyệt',
                        location: 'N/A'
                    });
                }
            }
        });

        // ... (Concept Shoots mapping) ...
        conceptShoots.forEach(shoot => {
            const staff = [];
            if (shoot.personnel.Photo) staff.push(staffMap.get(shoot.personnel.Photo));
            if (shoot.personnel.Makeup) staff.push(staffMap.get(shoot.personnel.Makeup));

            const validStaff = staff.filter(s => s !== undefined) as Staff[];

            events.push({
                id: shoot.id,
                date: shoot.shootDate,
                title: `Chụp Concept Mẫu: ${shoot.conceptGroup}`,
                customerName: 'Studio Concept',
                zaloGroupName: '',
                staff: validStaff.map(s => ({ id: s.id, name: s.name, team: s.team })),
                type: 'Chụp Concept Mẫu',
                contractId: 'Chụp mẫu', // Special ID
                focusField: '',
                location: 'Tại Studio'
            });
        });

        return events;
    }, [contracts, adHocEvents, leaveRequests, conceptShoots, staffList, staffMap]);

    const eventTypes = useMemo(() => {
        return Array.from(new Set(allEvents.map(e => e.type)));
    }, [allEvents]);

    return { allEvents, eventTypes };
};
