
import { Contract, ComboPackage, Staff, StudioEventDayDetails, SelectedItemCostume } from '../../../../types';
import { TimelineEventObj, TimelineServiceGroup, TimelineServiceItem } from './types';
import { getVietnamToday } from '../../../../utils/dateUtils';
import { initialSingleServices } from '../../../../data/pricing/singleServices';

export const getContractTimelineEvents = (
    contract: Contract, 
    staffList: Staff[], 
    onViewContract: () => void
): TimelineEventObj[] => {
    const list: TimelineEventObj[] = [];
    const today = getVietnamToday();
    today.setHours(0, 0, 0, 0);

    const getStaffName = (id?: number) => {
        if (!id) return 'Chưa phân công';
        return staffList.find(s => s.id === id)?.name || 'Nhân viên ẩn';
    };

    // --- 0. SỰ KIỆN: KÝ KẾT HỢP ĐỒNG (Luôn đầu tiên) ---
    const creatorId = contract.paymentHistory[0]?.recipientId;
    const creatorName = getStaffName(creatorId);
    
    list.push({
        id: 'contract-creation',
        date: new Date(contract.creationDate),
        title: 'Ký kết Hợp đồng',
        type: 'creation',
        status: 'completed',
        staffInfo: creatorName !== 'Chưa phân công' ? [{ role: 'Người tạo', name: creatorName }] : [],
        location: 'Tại Studio',
        details: [
            `Mã HĐ: ${contract.id}`,
            `Khách hàng: ${contract.customerInfo.name}`,
            `Trạng thái: ${contract.status}`
        ],
        action: onViewContract,
        actionLabel: 'Xem chi tiết Hợp đồng'
    });

    const mainItem = contract.items.find(i => i.type === 'Gói Combo');
    if (!mainItem) return list;
    const pkg = mainItem.item as ComboPackage;

    // Helper to determine status
    const determineStatus = (date: Date, isDone: boolean | undefined): TimelineEventObj['status'] => {
        if (isDone) return 'completed';
        const tDate = new Date(date); tDate.setHours(0,0,0,0);
        if (tDate.getTime() === today.getTime()) return 'active';
        if (tDate < today) return 'missed';
        return 'pending';
    };

    const generalReceptionId = mainItem.shootDayInfo?.personnel?.['Lễ Tân'] || contract.paymentHistory[0]?.recipientId;
    const generalReceptionName = getStaffName(generalReceptionId);

    // --- A. SHOOT DAY ---
    if (mainItem.shootDayInfo?.date) {
        const date = new Date(mainItem.shootDayInfo.date);
        const comp = mainItem.shootDayInfo.completionStatus;
        const isDone = comp?.Photo || comp?.Makeup;
        
        const staff = [];
        const photo = getStaffName(mainItem.shootDayInfo.personnel.Photo);
        const makeup = getStaffName(mainItem.shootDayInfo.personnel.Makeup);
        const reception = getStaffName(mainItem.shootDayInfo.personnel['Lễ Tân']);

        if (photo !== 'Chưa phân công') staff.push({ role: 'Nhiếp ảnh', name: photo });
        if (makeup !== 'Chưa phân công') staff.push({ role: 'Makeup', name: makeup });
        if (reception !== 'Chưa phân công') staff.push({ role: 'Lễ tân', name: reception });

        const conceptDetails = mainItem.shootDayInfo.concepts.map((c, i) => {
            const name = c.conceptId === 'custom' ? c.customConceptDescription : c.conceptId;
            return `Concept ${i + 1}: ${name || 'Chưa chọn'}`;
        });

        list.push({
            id: 'shoot',
            date: date,
            title: `Chụp Ảnh ${pkg.category}`,
            type: 'shoot',
            status: determineStatus(date, isDone),
            staffInfo: staff,
            startTime: mainItem.shootDayInfo.startTime,
            endTime: mainItem.shootDayInfo.endTime,
            location: 'Tại Studio',
            details: [
                `Tổng số concept: ${mainItem.shootDayInfo.concepts.length}`,
                ...conceptDetails
            ]
        });
    }

    // --- B. EVENT DAYS (Engagement & Wedding) ---
    if (mainItem.studioWeddingDetails) {
        const { engagementDay, weddingDay } = mainItem.studioWeddingDetails;

        const processDay = (day: StudioEventDayDetails, title: string, type: 'engagement' | 'wedding', dayLabel: string, pkgEventConfig: any) => {
            // Helper to list costumes
            const getCostumeList = (forReturn: boolean = false) => {
                const items: { name: string; note?: string }[] = [];
                
                const processGroup = (group: any, label: string, isExtra: boolean = false) => {
                    const list: SelectedItemCostume[] = Array.isArray(group) ? group : (group?.items || []);
                    
                    list.forEach(item => {
                         let note = '';
                         if (isExtra) note = '(Thuê thêm)';
                         else if (label.includes('Váy') && pkgEventConfig?.maxBrideDressValue && (item.rentalPrice || 0) > pkgEventConfig.maxBrideDressValue) {
                             const diff = (item.rentalPrice || 0) - pkgEventConfig.maxBrideDressValue;
                             note = `(Nâng cấp +${diff.toLocaleString('vi-VN')}đ)`;
                         } else {
                             note = '(Trong gói)';
                         }
                         
                         if (forReturn) {
                             const lastLog = item.returnLog?.[item.returnLog.length - 1];
                             if (lastLog) {
                                 if (lastLog.condition === 'nguyen-ven') note += ' - Đã trả (OK)';
                                 else if (lastLog.condition === 'ban-nhe') note += ' - Đã trả (Bẩn)';
                                 else if (lastLog.condition === 'hu-hong') note += ' - Hư hỏng';
                                 else if (lastLog.condition === 'mat') note += ' - Mất';
                                 else if (lastLog.condition === 'thieu') note += ' - Thiếu';
                             } else {
                                 note += ' - Chưa trả';
                             }
                         }

                         items.push({ name: `${item.quantity}x ${item.name} (${label})`, note });
                    });
                };

                processGroup(day.costumes.bride, dayLabel === 'Ăn Hỏi' ? 'Áo dài CD' : 'Váy Cưới');
                processGroup(day.costumes.groom, dayLabel === 'Ăn Hỏi' ? 'Áo dài CR' : 'Vest CR');
                processGroup(day.costumes.bridesmaids, 'Bê lễ Nữ');
                processGroup(day.costumes.groomsmen, 'Bê lễ Nam');
                processGroup(day.costumes.extraRentals, 'Đồ khác', true);
                
                return items;
            };

            // 1. Pickup
            if (day.pickupDate) {
                const pDate = new Date(day.pickupDate);
                const isPickedUp = day.costumes?.bride?.status === 'Đã lấy' || day.costumes?.bride?.status === 'Đã trả';
                const recepName = getStaffName(day.receptionStaffId) || generalReceptionName;

                list.push({
                    id: `${type}-pickup`,
                    date: pDate,
                    title: `Lấy đồ ${dayLabel}`,
                    type: 'pickup',
                    status: determineStatus(pDate, isPickedUp),
                    staffInfo: recepName !== 'Chưa phân công' ? [{ role: 'Lễ tân', name: recepName }] : [],
                    location: 'Tại Studio',
                    details: ['Danh sách sản phẩm:'],
                    itemsList: getCostumeList(false)
                });
            }

            // 2. Main Event (Separated into General/Makeup AND Photography)
            if (day.date) {
                const date = new Date(day.date);
                const comp = day.completionStatus;
                const isMakeupDone = comp?.Makeup;
                const isPhotoDone = comp?.Photo;
                
                const serviceGroups: TimelineServiceGroup[] = [];

                // --- GROUP 1: MAKEUP (Attached to Main Event) ---
                const makeupItems: TimelineServiceItem[] = [];
                if (day.makeup.useService) {
                    // Main Makeup (Bride)
                    const isInPkg = pkgEventConfig?.makeupSessions > 0;
                    const loc = day.makeup.locationType === 'studio' ? 'Tại Studio' : (day.makeup.locationType === 'home_bride' ? 'Tại nhà Gái' : (day.makeup.locationType === 'home_groom' ? 'Tại nhà Trai' : `Địa điểm khác: ${day.makeup.otherLocationAddress || '...'}`));
                    
                    makeupItems.push({
                        label: 'Cô Dâu',
                        staffName: getStaffName(day.makeup.staffId),
                        location: loc,
                        type: isInPkg ? 'package' : 'extra'
                    });

                    // Extra Makeup
                    day.makeup.extraServices?.forEach(es => {
                        const sInfo = initialSingleServices.find(s => s.id === es.serviceId);
                        const serviceName = sInfo ? sInfo.name.replace('Trang điểm', 'Makeup') : 'Dịch vụ thêm';
                        const targetLabel = es.target === 'bride_mother' ? 'Mẹ Cô dâu' : (es.target === 'groom_mother' ? 'Mẹ Chú rể' : serviceName);
                        
                        const esLocType = es.locationType === 'sync' ? day.makeup.locationType : es.locationType;
                        const esLoc = esLocType === 'studio' ? 'Tại Studio' : (esLocType === 'home_bride' ? 'Tại nhà Gái' : (esLocType === 'home_groom' ? 'Tại nhà Trai' : 'Địa điểm khác'));
                        
                        makeupItems.push({
                            label: targetLabel,
                            staffName: getStaffName(es.staffId),
                            location: esLoc,
                            type: 'extra',
                            cost: (sInfo?.price || 0) * (es.quantity || 1)
                        });

                        // Assignments (Family makeup)
                        es.assignments?.forEach((ass, idx) => {
                             makeupItems.push({
                                label: `Người nhà ${idx + 1}`,
                                staffName: getStaffName(ass.staffId),
                                location: esLoc, 
                                type: 'extra',
                            });
                        });
                    });

                    if (makeupItems.length > 0) {
                        serviceGroups.push({ title: 'MAKEUP & LÀM TÓC', icon: 'makeup', items: makeupItems });
                    }
                }

                // --- MAIN EVENT CARD (Wedding/Engagement + Makeup) ---
                list.push({
                    id: type,
                    date: date,
                    title: title,
                    type: type,
                    status: determineStatus(date, isMakeupDone), // Main event status tracks Makeup/General
                    staffInfo: [], 
                    startTime: day.makeup.startTime,
                    endTime: day.makeup.endTime,
                    location: 'Tư gia / Nhà hàng',
                    details: [], 
                    serviceGroups: serviceGroups
                });

                // --- GROUP 2: PHOTOGRAPHY (SEPARATE EVENT) ---
                // Tách riêng lịch chụp ảnh thành 1 sự kiện độc lập trên Timeline để dễ theo dõi
                if (day.photography.useService) {
                     const photoItems: TimelineServiceItem[] = [];
                     const isInPkg = pkgEventConfig?.photography;
                     
                     let locLabel = 'Chưa xác định';
                     if (day.photography.locationType?.includes('home')) locLabel = 'Tại Tư gia';
                     else if (day.photography.locationType === 'groom_to_bride') locLabel = 'Nhà Trai -> Nhà Gái';
                     else if (day.photography.locationType === 'bride_to_groom') locLabel = 'Nhà Gái -> Nhà Trai';
                     else if (day.photography.locationType === 'other') locLabel = `Địa điểm: ${day.photography.otherLocationAddress || 'Khác'}`;
                     
                     photoItems.push({
                         label: 'Chụp Sự Kiện',
                         staffName: getStaffName(day.photography.staffId),
                         location: locLabel,
                         type: isInPkg ? 'package' : 'extra'
                     });

                     list.push({
                        id: `${type}-photo`,
                        date: date, // Same date
                        title: `Chụp Ảnh: ${dayLabel}`, // Explicit Title
                        type: 'shoot', // Use 'shoot' icon for consistency
                        status: determineStatus(date, isPhotoDone),
                        staffInfo: [{ role: 'Nhiếp ảnh', name: getStaffName(day.photography.staffId) }],
                        startTime: day.photography.startTime,
                        endTime: day.photography.endTime,
                        location: locLabel,
                        details: [
                            `Loại hình: ${isInPkg ? 'Trong gói' : 'Thuê thêm'}`,
                            `Di chuyển: ${day.photography.travelDistanceKm || 0}km (dự kiến)`
                        ],
                        // No serviceGroups needed as it's a single focused item
                    });
                }
            }

            // 3. Return
            if (day.returnDate) {
                const rDate = new Date(day.returnDate);
                const isReturned = day.costumes?.bride?.status === 'Đã trả'; // Approximate
                const recepName = getStaffName(day.receptionStaffId) || generalReceptionName;

                list.push({
                    id: `${type}-return`,
                    date: rDate,
                    title: `Trả đồ ${dayLabel}`,
                    type: 'return',
                    status: determineStatus(rDate, isReturned),
                    staffInfo: recepName !== 'Chưa phân công' ? [{ role: 'Lễ tân', name: recepName }] : [],
                    location: 'Tại Studio',
                    details: ['Kiểm tra tình trạng đồ trả:'],
                    itemsList: getCostumeList(true)
                });
            }
        };

        processDay(engagementDay, 'Lễ Ăn Hỏi', 'engagement', 'Ăn Hỏi', pkg.eventDays?.engagement);
        processDay(weddingDay, 'Lễ Cưới', 'wedding', 'Cưới', pkg.eventDays?.wedding);
    }

    // --- C. HANDOVER ---
    if (mainItem.productHandoverInfo) {
        const { editedPhotoInfo, productHandoverStatus, printedProductInfo } = mainItem.productHandoverInfo;
        const staff = getStaffName(mainItem.productHandoverInfo.assignedStaffId);
        
        // Trả file sửa
        if (editedPhotoInfo.returnDate) {
             const date = new Date(editedPhotoInfo.returnDate);
             const isDone = productHandoverStatus === 'Bàn giao khách hàng ok' || productHandoverStatus === 'Đã nhận kiểm tra ok';
             
             // Extract Link
             const link = editedPhotoInfo.editedPhotoLink;
             
             list.push({
                id: 'handover-file',
                date: date,
                title: 'Trả File Ảnh Sửa',
                type: 'handover',
                status: determineStatus(date, isDone),
                staffInfo: staff !== 'Chưa phân công' ? [{ role: 'Hậu kỳ', name: staff }] : [],
                location: 'Online (Qua Drive)',
                details: [
                    `Tiến độ: ${productHandoverStatus || 'Đang xử lý'}`,
                    `Số ảnh sửa: ${pkg.productInfo.editedPhotos + (editedPhotoInfo.extraEditedCount || 0)} ảnh`
                ],
                // NEW: Add link if available
                externalLink: (link && link !== '[CHƯA CÓ LINK]') ? link : undefined,
                externalLinkLabel: 'Mở Link Ảnh Sửa'
            });
        }

        // Trả sản phẩm in
        const hasPrints = (pkg.productInfo.includedPrints?.length || 0) > 0 || (printedProductInfo.addedProducts?.length || 0) > 0;
        if (hasPrints && printedProductInfo.returnDate) {
             const date = new Date(printedProductInfo.returnDate);
             const isDone = productHandoverStatus === 'Bàn giao khách hàng ok';
             
             const printList = [
                 ...pkg.productInfo.includedPrints.map(p => ({ name: `${p.quantity}x ${p.name}`, note: 'Trong gói' })),
                 ...printedProductInfo.addedProducts.map(p => ({ name: `${p.quantity}x ${p.name}`, note: p.upgradeFromId ? 'Nâng cấp' : 'In thêm' }))
             ];

             list.push({
                id: 'handover-print',
                date: date,
                title: 'Trả Sản Phẩm In',
                type: 'handover',
                status: determineStatus(date, isDone),
                staffInfo: [{ role: 'Lễ tân', name: generalReceptionName || 'Lễ tân' }],
                location: 'Tại Studio',
                details: [`Tiến độ: ${productHandoverStatus || 'Đang xử lý'}`, 'Danh sách sản phẩm:'],
                itemsList: printList
            });
        }
    }

    return list.sort((a, b) => a.date.getTime() - b.date.getTime());
};
