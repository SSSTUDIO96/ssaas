
import { MessageTemplate, MessageContext } from './types';
import { formatDate } from './utils';
import { extraPhotoPrices, DEFAULT_EXTRA_PHOTO_PRICE } from '../../../../data/pricing/photoEditingPrices';
import { ComboCategory } from '../../../../types';

// --- HELPER: Extract Common Data ---
// This function prepares all potential variables that might be used in templates
const getCommonPhotoData = (ctx: MessageContext) => {
    // ... logic remains same to extract data ...
    const { pkg, mainPackageItem, studioInfo, customerInfo, contract } = ctx;

    const category = pkg?.category || 'Khác';
    const extraPrice = contract.cachedConfig?.edit.byCategory?.[category]?.price 
                       ?? extraPhotoPrices[category as ComboCategory] 
                       ?? DEFAULT_EXTRA_PHOTO_PRICE;

    const baseEditedCount = pkg?.productInfo.editedPhotos || 0;
    const extraEditedCount = mainPackageItem?.productHandoverInfo?.editedPhotoInfo.extraEditedCount || 0;
    const totalEditedCount = baseEditedCount + extraEditedCount;

    const shootDate = mainPackageItem?.shootDayInfo?.date ? formatDate(mainPackageItem.shootDayInfo.date) : '...';
    const editReturnDate = mainPackageItem?.productHandoverInfo?.editedPhotoInfo?.returnDate ? formatDate(mainPackageItem.productHandoverInfo.editedPhotoInfo.returnDate) : '...';

    const originalLink = mainPackageItem?.productHandoverInfo?.editedPhotoInfo?.originalPhotoLink || '[CHƯA CÓ LINK]';
    const editedLink = mainPackageItem?.productHandoverInfo?.editedPhotoInfo?.editedPhotoLink || '[CHƯA CÓ LINK]';
    const printLink = mainPackageItem?.productHandoverInfo?.editedPhotoInfo?.printPhotoLink || '[CHƯA CÓ LINK]';

    return {
        // Just return metadata needed for potential logic decisions (dates/links existence)
        // The actual text generation is deferred to the template engine
        hasPrints: (pkg?.productInfo.includedPrints.length || 0) > 0 || (mainPackageItem?.productHandoverInfo?.printedProductInfo?.addedProducts.length || 0) > 0,
        shootDate,
        editReturnDate,
        originalLink,
        editedLink,
        printLink,
        // Added for template use:
        extraPrice,
        baseEditedCount,
        category
    };
};

export const getPhotoMessages = (ctx: MessageContext): MessageTemplate[] => {
    const data = getCommonPhotoData(ctx);
    const messages: MessageTemplate[] = [];

    // Note: We provide a default content here as a fallback, but the main component will overwrite it
    // with the template from Settings if available.

    // 1. RAW LINK
    messages.push({
        id: 'photo_raw_link',
        targetDate: ctx.mainPackageItem?.shootDayInfo?.date,
        window: { before: -1, after: 365 },
        title: `1. Gửi Link Ảnh Gốc`,
        content: `{{studioName}} xin chào❤️
Ekip đã upload ảnh gốc của buổi chụp {{date}} rồi ạ.
📌 Link ảnh gốc: {{link}}
🔐 Mã hợp đồng: {{contractId}}
🎁 Gói chụp: {{packageName}}
✅ Số ảnh được sửa trong gói: {{editedCount}} ảnh (đã bao gồm cả ảnh in)
➕ Nếu {{vocative}} muốn sửa thêm ngoài gói: phát sinh {{extraPrice}} đ/ảnh (tính theo gói {{packageName}}).
✅ Cách gửi ảnh cần sửa cho Studio (chọn 1 trong 2 cách):
Cách 1 (ưu tiên): {{vocative}} chụp màn hình ảnh cần sửa (trong link) sao cho hiển thị đầy đủ mã số/ tên file.
Cách 2: {{vocative}} ghi giúp Studio 4 số cuối của ảnh ngay trên ảnh (hoặc nhắn danh sách 4 số cuối), ví dụ: 0123, 0456…
📌 Lưu ý lưu trữ: Link ảnh gốc trên Drive bên Studio chỉ lưu 60 ngày kể từ ngày gửi. {{vocative}} vui lòng tải về giúp Studio để tránh mất link ạ.
⏳ Thời gian trả ảnh đã sửa: Studio trả ảnh theo mốc đã ghi trên hợp đồng: {{editReturnDate}}
Khi {{vocative}} gửi xong danh sách ảnh cần sửa, Studio sẽ xác nhận lại số lượng ảnh (trong gói / phát sinh nếu có) và bắt đầu xử lý ngay ạ.
Cảm ơn {{vocative}} đã tin tưởng {{studioName}} ❤️`
    });

    // 2. EDITED LINK (Only if link exists)
    if (data.editedLink !== '[CHƯA CÓ LINK]') {
        messages.push({
            id: 'photo_return_edit',
            targetDate: ctx.mainPackageItem?.productHandoverInfo?.editedPhotoInfo?.returnDate,
            window: { before: 2, after: 30 },
            title: `2. Gửi Ảnh Đã Sửa`,
            content: `(Nội dung sẽ được lấy từ mẫu tin "photo_return_edit")`
        });
        
        // 3. APPROVE PRINT (Only if has prints)
        if (data.hasPrints) {
             messages.push({
                id: 'photo_approve_print', // Make sure this ID exists in settingsData/AutomationRules if you want it editable
                targetDate: ctx.mainPackageItem?.productHandoverInfo?.editedPhotoInfo?.returnDate,
                window: { before: -5, after: 60 },
                title: `3. Duyệt Ảnh Trước Khi In (Final)`,
                content: `(Nội dung sẽ được lấy từ mẫu tin "photo_approve_print")`
            });
        }
    }

    return messages;
};
