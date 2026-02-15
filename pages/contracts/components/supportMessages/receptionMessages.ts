
import { MessageTemplate, MessageContext } from './types';
import { formatDate } from './utils';

export const getReceptionMessages = (ctx: MessageContext): MessageTemplate[] => {
    const { mainPackageItem, pkg } = ctx;
    const messages: MessageTemplate[] = [];
    
    const studioWeddingDetails = mainPackageItem?.studioWeddingDetails;
    const engagementDay = studioWeddingDetails?.engagementDay;
    const weddingDay = studioWeddingDetails?.weddingDay;
    const printReturnDate = mainPackageItem?.productHandoverInfo?.printedProductInfo?.returnDate;
    
    // Check if there are any printed products
    const includedPrints = pkg?.productInfo.includedPrints || [];
    const addedPrints = mainPackageItem?.productHandoverInfo?.printedProductInfo?.addedProducts || [];
    const hasPrints = includedPrints.length > 0 || addedPrints.length > 0;

    // Reminder: Return
    const createReturnMsg = (dayName: string, dateStr?: string, idSuffix: string = '') => {
        if (!dateStr) return null;
        return {
            id: `reception_return_${idSuffix}`, // e.g. reception_return_eng
            targetDate: dateStr,
            window: { before: 1, after: 3 },
            title: `Nhắc lịch Trả đồ (${dayName}) - ${formatDate(dateStr)}`,
            content: `(Nội dung từ mẫu "reception_return")`
        };
    };

    if (engagementDay) {
        // Pickup is handled by Sale typically for reminder, or we can add reception_pickup here
        // Using return reminder
        const msg2 = createReturnMsg('Ăn hỏi', engagementDay.returnDate, 'eng');
        if (msg2) messages.push(msg2);
    }

    if (weddingDay) {
        if (weddingDay.returnDate !== engagementDay?.returnDate) {
             const msg = createReturnMsg('Cưới', weddingDay.returnDate, 'wed');
             if(msg) messages.push(msg);
        }
    }

    // Notification: Products Ready
    if (printReturnDate && hasPrints) {
        messages.push({
           id: 'reception_product_ready',
           targetDate: printReturnDate,
           window: { before: 2, after: 30 },
           title: `Thông báo Sản phẩm In đã có`,
           content: `(Nội dung từ mẫu "reception_product_ready")`
       });
   }

    return messages;
};
