
import { Contract, EditHistoryRecord, SelectedContractItem, ComboPackage, SelectedItemCostume, StudioEventDayDetails, Staff } from '../types';
import { getVietnamTimeLogString } from './dateUtils';


const formatDateForHistory = (dateString?: string | null): string => {
    if (!dateString) return 'Trống';
    // If ISO string or YYYY-MM-DD
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return dateString;
    return date.toLocaleDateString('vi-VN');
};

const formatValue = (value: any): string => {
    if (value === null || value === undefined || value === '') return 'Trống';
    if (typeof value === 'boolean') return value ? 'Có' : 'Không';
    if (typeof value === 'number') return value.toLocaleString('vi-VN');
    return String(value);
};

const formatItemsList = (items: SelectedItemCostume[]): string => {
    if (!items || items.length === 0) return 'Trống';
    const grouped = items.reduce((acc, item) => {
        const key = item.inventoryItemId;
        if (!acc[key]) {
            acc[key] = { name: item.name, sizes: {} };
        }
        const sizeKey = item.size || 'N/A';
        acc[key].sizes[sizeKey] = (acc[key].sizes[sizeKey] || 0) + item.quantity;
        return acc;
    }, {} as Record<string, { name: string, sizes: Record<string, number> }>);

    return Object.values(grouped).map(group => {
        const sizeStr = Object.entries(group.sizes).map(([size, qty]) => `${qty} size ${size}`).join(', ');
        const totalQty = Object.values(group.sizes).reduce((sum, qty) => sum + qty, 0);
        return `${totalQty} x ${group.name} (${sizeStr})`;
    }).join('; ');
};

const formatStaff = (id: any, staffMap: Map<number, string>) => {
    if (!id || id === -1 || id === '') return 'Chưa chọn';
    return staffMap.get(Number(id)) || 'Nhân viên không tồn tại';
};

const locationTypeMap: Record<string, string> = {
    groom_home: 'Riêng nhà trai', bride_home: 'Riêng nhà gái', groom_to_bride: 'Nhà trai qua nhà gái',
    bride_to_groom: 'Nhà gái qua nhà trai', other: 'Địa điểm khác', studio: 'Tại Studio',
    home_groom: 'Tại nhà Chú rể', home_bride: 'Tại nhà Cô dâu', sync: 'Theo Makeup chính'
};
const formatLocation = (loc: string) => locationTypeMap[loc] || loc || 'Trống';

const compareValues = (
    field: string,
    oldVal: any,
    newVal: any,
    history: EditHistoryRecord[],
    userName: string,
    team: string,
    formatFn: (val: any) => string = formatValue
) => {
    const oldFmt = formatFn(oldVal);
    const newFmt = formatFn(newVal);
    if (oldFmt !== newFmt) {
        history.push({ date: getVietnamTimeLogString(), user: userName, team, field, oldValue: oldFmt || 'Chưa nhập', newValue: newFmt });
    }
};

export const generateContractEditHistory = (
    original: Contract,
    updated: Contract,
    userName: string = 'Admin',
    userTeam: string = 'System',
    staffList: Staff[] = []
): EditHistoryRecord[] => {
    const staffMap = new Map(staffList.map(s => [s.id, s.name]));
    const fmtStaff = (id: any) => formatStaff(id, staffMap);
    const history: EditHistoryRecord[] = [];

    // 1. General Information (Usually Reception/Sale)
    compareValues('Tên Khách hàng', original.customerInfo.name, updated.customerInfo.name, history, userName, userTeam);
    compareValues('SĐT Khách hàng', original.customerInfo.phone, updated.customerInfo.phone, history, userName, userTeam);
    compareValues('Địa chỉ', original.customerInfo.address, updated.customerInfo.address, history, userName, userTeam);
    compareValues('Link Google Map', original.customerInfo.mapLink, updated.customerInfo.mapLink, history, userName, userTeam);
    compareValues('Tên nhóm Zalo', original.zaloGroup?.name, updated.zaloGroup?.name, history, userName, userTeam);
    compareValues('Trạng thái HĐ', original.status, updated.status, history, userName, userTeam);

    // 2. Financial Changes (Auto-generated based on total)
    compareValues('Tổng tiền dịch vụ', original.totalAmount, updated.totalAmount, history, userName, userTeam, (v) => v.toLocaleString('vi-VN') + 'đ');
    compareValues('Thành tiền (Sau giảm giá)', original.finalAmount, updated.finalAmount, history, userName, userTeam, (v) => v.toLocaleString('vi-VN') + 'đ');

    // 2b. Payment History (All teams can view, usually Sale/Reception edits)
    if (original.paymentHistory.length !== updated.paymentHistory.length) {
        const diff = updated.paymentHistory.length - original.paymentHistory.length;
        if (diff > 0) {
            const newPayment = updated.paymentHistory[updated.paymentHistory.length - 1];
            history.push({
                date: getVietnamTimeLogString(), user: userName, team: userTeam,
                field: 'Thanh toán',
                oldValue: '...',
                newValue: `Thêm: ${newPayment.amount.toLocaleString('vi-VN')}đ (${newPayment.method})`
            });
        } else {
            history.push({
                date: getVietnamTimeLogString(), user: userName, team: userTeam,
                field: 'Thanh toán',
                oldValue: '...',
                newValue: `Xóa thanh toán`
            });
        }
    }

    // 3. Detailed Item Comparison
    const originalMainItem = original.items.find(i => i.type === 'Gói Combo');
    const updatedMainItem = updated.items.find(i => i.type === 'Gói Combo');

    if (originalMainItem && updatedMainItem) {
        // --- Shoot Day (Photo/Makeup/Reception) ---
        compareValues('Ngày chụp', originalMainItem.shootDayInfo?.date, updatedMainItem.shootDayInfo?.date, history, userName, userTeam, formatDateForHistory);
        compareValues('Giờ chụp', originalMainItem.shootDayInfo?.startTime, updatedMainItem.shootDayInfo?.startTime, history, userName, userTeam);

        // Log changes in Personnel
        compareValues('Nhân sự Photo (chụp)', originalMainItem.shootDayInfo?.personnel.Photo, updatedMainItem.shootDayInfo?.personnel.Photo, history, userName, userTeam, fmtStaff);
        compareValues('Nhân sự Makeup (chụp)', originalMainItem.shootDayInfo?.personnel.Makeup, updatedMainItem.shootDayInfo?.personnel.Makeup, history, userName, userTeam, fmtStaff);
        compareValues('Nhân sự Sale (chụp)', originalMainItem.shootDayInfo?.personnel.Sale, updatedMainItem.shootDayInfo?.personnel.Sale, history, userName, userTeam, fmtStaff);
        compareValues('Nhân sự Lễ tân (chụp)', originalMainItem.shootDayInfo?.personnel['Lễ Tân'], updatedMainItem.shootDayInfo?.personnel['Lễ Tân'], history, userName, userTeam, fmtStaff);

        // --- Product Handover (Post-Production/Reception) ---
        const origHandover = originalMainItem.productHandoverInfo;
        const updHandover = updatedMainItem.productHandoverInfo;

        if (origHandover && updHandover) {
            compareValues('Tiến trình sản phẩm', origHandover.productHandoverStatus, updHandover.productHandoverStatus, history, userName, userTeam);
            compareValues('Ngày trả file sửa', origHandover.editedPhotoInfo.returnDate, updHandover.editedPhotoInfo.returnDate, history, userName, userTeam, formatDateForHistory);
            compareValues('Số lượng ảnh sửa thêm', origHandover.editedPhotoInfo.extraEditedCount, updHandover.editedPhotoInfo.extraEditedCount, history, userName, userTeam);

            compareValues('Ngày trả ảnh in', origHandover.printedProductInfo.returnDate, updHandover.printedProductInfo.returnDate, history, userName, userTeam, formatDateForHistory);
            compareValues('Nhân sự Hậu kỳ', origHandover.assignedStaffId, updHandover.assignedStaffId, history, userName, userTeam, fmtStaff);

            // Drive Links
            compareValues('Link ảnh gốc', origHandover.editedPhotoInfo?.originalPhotoLink, updHandover.editedPhotoInfo?.originalPhotoLink, history, userName, userTeam);
            compareValues('Link ảnh sửa', origHandover.editedPhotoInfo?.editedPhotoLink, updHandover.editedPhotoInfo?.editedPhotoLink, history, userName, userTeam);
            compareValues('Link ảnh in', origHandover.editedPhotoInfo?.printPhotoLink, updHandover.editedPhotoInfo?.printPhotoLink, history, userName, userTeam);

            // Detailed Print Products Comparison (Frames & Added Products)
            const origIncluded = origHandover.printedProductInfo.includedProducts;
            const updIncluded = updHandover.printedProductInfo.includedProducts;

            // Check for frame code changes on included products
            origIncluded.forEach(origP => {
                const updP = updIncluded.find(p => p.id === origP.id);
                if (updP && origP.selectedFrameCode !== updP.selectedFrameCode) {
                    history.push({
                        date: getVietnamTimeLogString(), user: userName, team: userTeam,
                        field: `Mã khung (${origP.originalName || origP.name})`,
                        oldValue: origP.selectedFrameCode || 'Chưa chọn',
                        newValue: updP.selectedFrameCode || 'Chưa chọn'
                    });
                }
            });

            const formatAddedProducts = (items: any[]) => items?.map(p => {
                let desc = `${p.quantity} x ${p.name}`;
                if (p.selectedFrameCode) desc += ` (Khung: ${p.selectedFrameCode})`;
                return desc;
            }).join('; ') || 'Trống';

            compareValues('Sản phẩm in thêm/nâng cấp',
                origHandover.printedProductInfo.addedProducts,
                updHandover.printedProductInfo.addedProducts,
                history,
                userName,
                userTeam,
                formatAddedProducts
            );
        }


        // --- Event Days (Reception/Makeup/Photo) ---
        if (originalMainItem.studioWeddingDetails && updatedMainItem.studioWeddingDetails) {
            const days: ('engagementDay' | 'weddingDay')[] = ['engagementDay', 'weddingDay'];
            days.forEach(dayKey => {
                const dayName = dayKey === 'engagementDay' ? 'Ăn hỏi' : 'Cưới';
                const origDay = originalMainItem.studioWeddingDetails![dayKey];
                const updDay = updatedMainItem.studioWeddingDetails![dayKey];

                // General
                compareValues(`Ngày ${dayName}`, origDay.date, updDay.date, history, userName, userTeam, formatDateForHistory);
                compareValues(`Ngày lấy đồ (${dayName})`, origDay.pickupDate, updDay.pickupDate, history, userName, userTeam, formatDateForHistory);
                compareValues(`Ngày trả đồ (${dayName})`, origDay.returnDate, updDay.returnDate, history, userName, userTeam, formatDateForHistory);

                // Makeup
                compareValues(`Địa điểm Makeup (${dayName})`, origDay.makeup.locationType, updDay.makeup.locationType, history, userName, userTeam, formatLocation);
                if (origDay.makeup.locationType === 'other' || origDay.makeup.locationType?.startsWith('home')) {
                    compareValues(`Đ/c Makeup (${dayName})`, origDay.makeup.otherLocationAddress, updDay.makeup.otherLocationAddress, history, userName, userTeam);
                }
                compareValues(`Nhân sự Makeup (${dayName})`, origDay.makeup.staffId, updDay.makeup.staffId, history, userName, userTeam, fmtStaff);
                compareValues(`Giờ Makeup (${dayName})`, origDay.makeup.startTime, updDay.makeup.startTime, history, userName, userTeam);

                // Photography
                compareValues(`Địa điểm Chụp (${dayName})`, origDay.photography.locationType, updDay.photography.locationType, history, userName, userTeam, formatLocation);
                if (origDay.photography.locationType === 'other') {
                    compareValues(`Đ/c Chụp (${dayName})`, origDay.photography.otherLocationAddress, updDay.photography.otherLocationAddress, history, userName, userTeam);
                }
                compareValues(`Nhân sự Photo (${dayName})`, origDay.photography.staffId, updDay.photography.staffId, history, userName, userTeam, fmtStaff);
                compareValues(`Giờ Chụp (${dayName})`, origDay.photography.startTime, updDay.photography.startTime, history, userName, userTeam);

                // Drive Links Photo Event
                compareValues(`Link Gốc (${dayName})`, origDay.photography.driveLinks?.original, updDay.photography.driveLinks?.original, history, userName, userTeam);
                compareValues(`Link Sửa (${dayName})`, origDay.photography.driveLinks?.edited, updDay.photography.driveLinks?.edited, history, userName, userTeam);


                // Costumes
                const costumeRoles: { key: 'bride' | 'groom' | 'bridesmaids' | 'groomsmen', name: string }[] = [
                    { key: 'bride', name: `Cô dâu (${dayName})` },
                    { key: 'groom', name: `Chú rể (${dayName})` },
                    { key: 'bridesmaids', name: `Bê lễ Nữ (${dayName})` },
                    { key: 'groomsmen', name: `Bê lễ Nam (${dayName})` },
                ];

                costumeRoles.forEach(role => {
                    const origGroup = origDay.costumes[role.key];
                    const updGroup = updDay.costumes[role.key];
                    if (origGroup || updGroup) {
                        compareValues(`Trạng thái trang phục ${role.name}`, origGroup?.status, updGroup?.status, history, userName, userTeam);
                        compareValues(`Ghi chú trang phục ${role.name}`, origGroup?.notes, updGroup?.notes, history, userName, userTeam);
                        compareValues(`Danh sách trang phục ${role.name}`, origGroup?.items, updGroup?.items, history, userName, userTeam, formatItemsList);
                    }
                });

                compareValues(`Danh sách Thuê thêm (${dayName})`, origDay.costumes.extraRentals, updDay.costumes.extraRentals, history, userName, userTeam, formatItemsList);
                compareValues(`Ghi chú Thuê thêm (${dayName})`, origDay.costumes.extraRentalsNotes, updDay.costumes.extraRentalsNotes, history, userName, userTeam);
            });
        }
    }
    return history;
};
