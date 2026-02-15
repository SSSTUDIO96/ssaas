import { saveAs } from 'file-saver';
import JSZip from 'jszip';
import * as XLSX from 'xlsx';
import {
    Contract,
    CustomerProfile,
    InventoryItem,
    Expense,
    FixedPayment,
    PrintPayment,
    Staff,
    ComboPackage,
    SingleService,
    PrintProduct,
    GalleryAlbum,
    GoogleDriveBackupConfig
} from '../types';
import { getVietnamNowISOString, getFormattedNowString } from './dateUtils';
import { googleDriveService } from '../services/googleDriveService';

interface BackupData {
    contracts: Contract[];
    customers: CustomerProfile[];
    inventory: InventoryItem[];
    expenses: Expense[];
    fixedPayments: FixedPayment[];
    printPayments: PrintPayment[];
    withdrawals: any[];
    monthlyAdjustments: any[];
    balanceAdjustments: any[];
    staff: Staff[];
    packages: ComboPackage[];
    singleServices: SingleService[];
    printProducts: PrintProduct[];
    galleryAlbums: GalleryAlbum[];
    settings: any;
    purchaseOrders?: any[];
}

// 1. Helper to prepare ZIP object (Shared logic)
const prepareBackupZip = (data: BackupData) => {
    const zip = new JSZip();
    const nowStr = getFormattedNowString();
    const folderName = `Backup_StudioPro_${nowStr}`;
    const root = zip.folder(folderName);

    if (!root) return { zip, nowStr }; // Should not happen

    // 1. JSON FULL BACKUP (Raw Data)
    const jsonContent = JSON.stringify(data, null, 2);
    root.file('system_backup_full.json', jsonContent);

    // 2. EXCEL EXPORTS
    const excelFolder = root.folder('Excel_Reports');
    if (excelFolder) {
        // --- A. CONTRACTS ---
        const contractRows = data.contracts.map(c => ({
            'Mã HĐ': c.id,
            'Ngày Tạo': new Date(c.creationDate).toLocaleDateString('vi-VN'),
            'Khách Hàng': c.customerInfo.name,
            'SĐT': c.customerInfo.phone,
            'Tổng Tiền': c.totalAmount,
            'Giảm Giá': c.totalDiscount,
            'Thực Thu': c.finalAmount,
            'Đọc Cọc': c.deposit,
            'Đã Thanh Toán': c.paymentHistory.reduce((sum, p) => sum + p.amount, 0),
            'Còn Lại': c.finalAmount - c.paymentHistory.reduce((sum, p) => sum + p.amount, 0),
            'Trạng Thái': c.status,
            'Sale Phụ Trách': data.staff.find(s => s.id === (c.items[0]?.shootDayInfo?.personnel?.Sale || 0))?.name || ''
        }));
        createExcelFile(excelFolder, 'Danh_Sach_Hop_Dong', contractRows);

        // --- B. CUSTOMERS ---
        const customerRows = data.customers.map(c => ({
            'Họ Tên': c.name,
            'SĐT': c.phone,
            'Nguồn Khách': c.source,
            'Chi Tiết Nguồn': c.sourceDetail || '',
            'Địa Chỉ': c.address || '',
            'Ngày Sinh': (c as any).dob || '',
            'Ngày Tạo': c.receivedDate ? new Date(c.receivedDate).toLocaleDateString('vi-VN') : ''
        }));
        createExcelFile(excelFolder, 'Danh_Sach_Khach_Hang', customerRows);

        // --- C. INVENTORY ---
        const inventoryRows = data.inventory.map(i => {
            const totalQty = i.variants ? i.variants.reduce((s, v) => s + v.quantity, 0) : 0;
            return {
                'Mã SP': i.id,
                'Tên Đồ': i.name,
                'Danh Mục': i.category,
                'Phân Loại': i.subCategory || '',
                'Giá Thuê': i.rentalPrice,
                'Giá Gốc': i.details?.costPrice || 0,
                'Tổng Nhập': totalQty,
                'Dòng sản phẩm': i.itemType || '',
                'Nhà Cung Cấp': i.details?.supplierId || ''
            };
        });
        createExcelFile(excelFolder, 'Kho_Trang_Phuc', inventoryRows);

        // --- D. PURCHASE ORDERS (NHẬP KHO) ---
        const poRows = (data.purchaseOrders || []).map((po: any) => ({
            'Mã Đơn': po.id,
            'Ngày Nhập': po.date ? new Date(po.date).toLocaleDateString('vi-VN') : '',
            'Nhà Cung Cấp': po.supplierId,
            'Tổng Số Lượng': po.items.reduce((s: number, i: any) => s + i.quantity, 0),
            'Tổng Tiền': po.totalAmount,
            'Đã Thanh Toán': po.paidAmount,
            'Còn Nợ': po.totalAmount - po.paidAmount,
            'Trạng Thái': po.status,
            'Ghi Chú': po.notes
        }));
        createExcelFile(excelFolder, 'Danh_Sach_Don_Nhap_Hang', poRows);

        // --- E. FINANCIALS (EXPENSES, FIXED, WITHDRAWALS) ---
        const expenseRows = data.expenses.map(e => ({
            'Mã Chi': e.id,
            'Ngày': new Date(e.date).toLocaleDateString('vi-VN'),
            'Số Tiền': e.amount,
            'Danh Mục': e.category,
            'Mô Tả': e.description,
            'Người Chi': data.staff.find(s => s.id === e.payerId)?.name || e.payerId,
            'Trạng Thái': e.status
        }));
        createExcelFile(excelFolder, 'So_Quy_Chi_Tieu', expenseRows);

        // --- F. PERSONNEL & SALARY BASIC ---
        const staffRows = data.staff.map(s => ({
            'ID': s.id,
            'Tên': s.name,
            'Chức Vụ': s.title,
            'Phòng Ban': s.team,
            'Lương Cứng': s.salary?.base || 0,
            'Phụ Cấp': s.salary?.allowance || 0,
            'SĐT': s.phone
        }));
        createExcelFile(excelFolder, 'Nhan_Su', staffRows);

        // --- G. WORK COMPLETION & SALARY (CHAM CONG) ---
        let workRows: any[] = [];
        data.contracts.forEach(c => {
            const mainItem = c.items[0];
            const date = mainItem?.shootDayInfo?.date || c.creationDate;

            if (mainItem?.shootDayInfo?.personnel?.Sale) {
                workRows.push({
                    'Ngày': new Date(date).toLocaleDateString('vi-VN'),
                    'Mã HĐ': c.id,
                    'Khách Hàng': c.customerInfo.name,
                    'Loại Việc': 'Sale',
                    'Nhân Sự': data.staff.find(s => s.id === mainItem.shootDayInfo.personnel.Sale)?.name || '',
                    'Trạng Thái': 'Hoàn thành',
                    'Ghi Chú': ''
                });
            }

            // Photo/Makeup Tasks from Shoot Day
            // (Simplified logic: extracting form flat staff IDs)
            // In real app, we might iterate detailed schedules. Here we check the main 'personnel' object
            const p: any = mainItem?.shootDayInfo?.personnel || {};
            if (p.Photography) {
                const name = typeof p.Photography === 'object' ? Object.values(p.Photography).map((id: any) => data.staff.find(s => s.id === id)?.name).filter(Boolean).join(', ') : data.staff.find(s => s.id === p.Photography)?.name;
                workRows.push({
                    'Ngày': new Date(date).toLocaleDateString('vi-VN'),
                    'Mã HĐ': c.id,
                    'Khách Hàng': c.customerInfo.name,
                    'Loại Việc': 'Chụp Ảnh',
                    'Nhân Sự': name,
                    'Trạng Thái': (mainItem?.shootDayInfo?.completionStatus as any)?.photography ? 'Hoàn thành' : 'Chưa xong',
                    'Ghi Chú': ''
                });
            }
            if (p.Makeup) {
                const name = typeof p.Makeup === 'object' ? Object.values(p.Makeup).map((id: any) => data.staff.find(s => s.id === id)?.name).filter(Boolean).join(', ') : data.staff.find(s => s.id === p.Makeup)?.name;
                workRows.push({
                    'Ngày': new Date(date).toLocaleDateString('vi-VN'),
                    'Mã HĐ': c.id,
                    'Khách Hàng': c.customerInfo.name,
                    'Loại Việc': 'Makeup',
                    'Nhân Sự': name,
                    'Trạng Thái': (mainItem?.shootDayInfo?.completionStatus as any)?.makeup ? 'Hoàn thành' : 'Chưa xong',
                    'Ghi Chú': ''
                });
            }
        });
        createExcelFile(excelFolder, 'Bang_Cham_Cong_Viec', workRows);


        // --- H. DETAILED ALL CONTRACTS (TONG HOP) ---
        const detailedContracts = data.contracts.map(c => {
            const mainItem = c.items[0]; // Assuming 1 main package per contract
            const weddingDetails = mainItem?.studioWeddingDetails || {};
            const shootInfo = mainItem?.shootDayInfo;
            const handover = mainItem?.productHandoverInfo;

            const itemName = mainItem?.item && 'name' in mainItem.item ? mainItem.item.name : '';
            const salePrice = mainItem?.item && 'salePrice' in mainItem.item ? (mainItem.item as any).salePrice : 0;
            const category = mainItem?.item && 'category' in mainItem.item ? (mainItem.item as any).category : '';

            const getStaffNames = (ids: any) => {
                if (!ids) return '';
                if (typeof ids === 'number') return data.staff.find(s => s.id === ids)?.name || '';
                if (typeof ids === 'object') {
                    return Object.values(ids).map((id: any) => data.staff.find(s => s.id === id)?.name).filter(Boolean).join(', ');
                }
                return '';
            };

            const getCostumeList = (details: any) => {
                if (!details?.costumes) return '';
                let list: string[] = [];
                Object.keys(details.costumes).forEach(key => {
                    const group = details.costumes[key];
                    if (group?.items) {
                        group.items.forEach((i: any) => list.push(`${i.name} (${i.id})`));
                    }
                });
                if (details.costumes.extraRentals) {
                    details.costumes.extraRentals.forEach((i: any) => list.push(`${i.name} (${i.id})`));
                }
                return list.join('; ');
            };

            return {
                'Mã HĐ': c.id,
                'Khách Hàng': c.customerInfo.name,
                'SĐT KH': c.customerInfo.phone,
                'Nhóm Zalo': c.zaloGroup?.name || '',
                'Gói Dịch Vụ': itemName,
                'Ngày Tạo HĐ': new Date(c.creationDate).toLocaleDateString('vi-VN'),
                'Giá Gói': salePrice,
                'Phát Sinh': c.totalAmount - salePrice,
                'Tổng Tiền': c.totalAmount,
                'Đã Thanh Toán': c.paymentHistory.reduce((s, p) => s + p.amount, 0),
                'Còn Lại': c.finalAmount - c.paymentHistory.reduce((s, p) => s + p.amount, 0),
                'Ngày Chụp': shootInfo?.date ? new Date(shootInfo.date).toLocaleDateString('vi-VN') : '',
                'Ekip Chụp': getStaffNames(shootInfo?.personnel),
                'Trang Phục Chụp': shootInfo && (category === 'Chụp Ảnh' || category === 'Trọn Gói') ? 'Theo gói' : '',

                'Ngày Ăn Hỏi': (weddingDetails as any).engagementDay?.date ? new Date((weddingDetails as any).engagementDay.date).toLocaleDateString('vi-VN') : '',
                'Ekip Ăn Hỏi': [
                    (weddingDetails as any).engagementDay?.makeup?.staffId ? `Makeup: ${getStaffNames((weddingDetails as any).engagementDay.makeup.staffId)}` : '',
                    (weddingDetails as any).engagementDay?.photography?.staffId ? `Photo: ${getStaffNames((weddingDetails as any).engagementDay.photography.staffId)}` : '',
                    (weddingDetails as any).engagementDay?.receptionStaffId ? `Lễ Tân: ${getStaffNames((weddingDetails as any).engagementDay.receptionStaffId)}` : ''
                ].filter(Boolean).join(' | '),
                'Trang Phục Ăn Hỏi': getCostumeList((weddingDetails as any).engagementDay),

                'Ngày Cưới': (weddingDetails as any).weddingDay?.date ? new Date((weddingDetails as any).weddingDay.date).toLocaleDateString('vi-VN') : '',
                'Ekip Cưới': [
                    (weddingDetails as any).weddingDay?.makeup?.staffId ? `Makeup: ${getStaffNames((weddingDetails as any).weddingDay.makeup.staffId)}` : '',
                    (weddingDetails as any).weddingDay?.photography?.staffId ? `Photo: ${getStaffNames((weddingDetails as any).weddingDay.photography.staffId)}` : '',
                    (weddingDetails as any).weddingDay?.receptionStaffId ? `Lễ Tân: ${getStaffNames((weddingDetails as any).weddingDay.receptionStaffId)}` : ''
                ].filter(Boolean).join(' | '),
                'Trang Phục Cưới': getCostumeList((weddingDetails as any).weddingDay),

                'Hẹn Trả Ảnh Sửa': handover?.editedPhotoInfo?.returnDate ? new Date(handover.editedPhotoInfo.returnDate).toLocaleDateString('vi-VN') : '',
                'Hẹn Trả Ảnh In': handover?.printedProductInfo?.returnDate ? new Date(handover.printedProductInfo.returnDate).toLocaleDateString('vi-VN') : '',
                'Trạng Thái Chung': c.status
            };
        });
        createExcelFile(excelFolder, 'Chi_Tiet_Tong_Hop', detailedContracts);
    }
    return { zip, nowStr };
};

// 2. Manual Backup (Download)
export const generateBackupZip = async (data: BackupData) => {
    const { zip, nowStr } = prepareBackupZip(data);
    const content = await zip.generateAsync({ type: 'blob' });
    saveAs(content, `Backup_Studio_${nowStr}.zip`);
};

// 3. Auto Backup (Upload to Drive)
export const performAutoBackup = async (data: BackupData, config: GoogleDriveBackupConfig) => {
    if (!config.enabled || !config.destinationFolderId) return;

    try {
        console.log("Starting Auto-Backup...");
        const { zip, nowStr } = prepareBackupZip(data);
        const fileName = `Backup_Auto_${nowStr}.zip`;
        const content = await zip.generateAsync({ type: 'blob' });

        // A. Handle Folder Structure (Year/Month)
        const now = new Date();
        const year = now.getFullYear().toString();
        const month = (now.getMonth() + 1).toString().padStart(2, '0');

        let yearFolderId = await googleDriveService.checkFolderExists(year, config.destinationFolderId);
        if (!yearFolderId) {
            yearFolderId = await googleDriveService.createFolder(year, config.destinationFolderId);
        }

        let monthFolderId = await googleDriveService.checkFolderExists(month, yearFolderId);
        if (!monthFolderId) {
            monthFolderId = await googleDriveService.createFolder(month, yearFolderId);
        }

        // B. Upload
        await googleDriveService.uploadFile(content, fileName, monthFolderId);
        console.log("Auto-Backup Uploaded Successfully!");
        return true;
    } catch (error) {
        console.error("Auto-Backup Failed:", error);
        return false;
    }
};

// Helper to create simple Excel file from JSON array
const createExcelFile = (folder: JSZip, fileName: string, data: any[]) => {
    if (data.length === 0) return;

    const ws = XLSX.utils.json_to_sheet(data);

    // Auto-width columns (simple estimation)
    const colWidths = Object.keys(data[0]).map(key => ({
        wch: Math.max(key.length, 20)
    }));
    ws['!cols'] = colWidths;

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Sheet1");

    // Write to buffer
    const excelBuffer = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    folder.file(`${fileName}.xlsx`, excelBuffer);
};
