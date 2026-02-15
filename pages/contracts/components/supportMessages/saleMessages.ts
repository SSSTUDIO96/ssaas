
import { MessageTemplate, MessageContext } from './types';
import { formatDate } from './utils';

export const getSaleMessages = (ctx: MessageContext): MessageTemplate[] => {
    const { mainPackageItem, contract } = ctx;
    const messages: MessageTemplate[] = [];
    
    const shootDate = mainPackageItem?.shootDayInfo?.date;
    const engagementDate = mainPackageItem?.studioWeddingDetails?.engagementDay?.date;
    const engagementPickupDate = mainPackageItem?.studioWeddingDetails?.engagementDay?.pickupDate;
    const weddingDate = mainPackageItem?.studioWeddingDetails?.weddingDay?.date;
    const weddingPickupDate = mainPackageItem?.studioWeddingDetails?.weddingDay?.pickupDate;
    const productReturnDate = mainPackageItem?.productHandoverInfo?.printedProductInfo?.returnDate;

    // 1. PRE-SHOOT
    if (shootDate) {
        messages.push({
            id: 'sale_remind_shoot',
            targetDate: shootDate,
            window: { before: 1, after: 0 },
            title: `1. Nhắc lịch chụp (${formatDate(shootDate)})`,
            content: `(Nội dung từ mẫu "sale_remind_shoot")`
        });

        messages.push({
            id: 'sale_post_shoot',
            targetDate: shootDate,
            window: { before: -1, after: 2 },
            title: `2. Hỏi thăm sau buổi chụp`,
            content: `(Nội dung từ mẫu "sale_post_shoot")`
        });
    }

    // 2. ENGAGEMENT
    if (engagementDate) {
        if (engagementPickupDate) {
            messages.push({
                id: 'sale_remind_pickup_eng', // Ensure this ID is mapped if you want specific engagement reminder
                // Or map it to 'sale_remind_pickup' generically in the main component if logic permits
                targetDate: engagementPickupDate,
                window: { before: 1, after: 0 },
                title: `Nhắc lấy đồ Ăn Hỏi (${formatDate(engagementPickupDate)})`,
                content: `(Nội dung từ mẫu "sale_remind_pickup")`
            });
        }
        messages.push({
            id: 'sale_advice_eng',
            targetDate: engagementDate,
            window: { before: 1, after: 0 },
            title: `Dặn dò trước Ăn Hỏi (${formatDate(engagementDate)})`,
            content: `(Nội dung từ mẫu "sale_advice_eng")`
        });
        messages.push({
            id: 'sale_congrats_eng',
            targetDate: engagementDate,
            window: { before: -1, after: 3 },
            title: `Chúc mừng Lễ Ăn Hỏi`,
            content: `(Nội dung từ mẫu "sale_congrats_eng")`
        });
    }

    // 3. WEDDING
    if (weddingDate) {
        if (weddingPickupDate) {
            messages.push({
                id: 'sale_remind_pickup_wed',
                targetDate: weddingPickupDate,
                window: { before: 1, after: 0 },
                title: `Nhắc lấy đồ Cưới (${formatDate(weddingPickupDate)})`,
                content: `(Nội dung từ mẫu "sale_remind_pickup")`
            });
        }
        messages.push({
            id: 'sale_advice_wed',
            targetDate: weddingDate,
            window: { before: 1, after: 0 },
            title: `Dặn dò trước Ngày Cưới (${formatDate(weddingDate)})`,
            content: `(Nội dung từ mẫu "sale_advice_wed")`
        });
        messages.push({
            id: 'sale_congrats_wed',
            targetDate: weddingDate,
            window: { before: 0, after: 7 },
            title: `🎉 HAPPY WEDDING (${formatDate(weddingDate)})`,
            content: `(Nội dung từ mẫu "sale_congrats_wed")`
        });
    }

    // 4. FEEDBACK
    if (contract.status === 'Hoàn thành' || productReturnDate) {
        const feedbackDate = productReturnDate || new Date().toISOString();
         messages.push({
            id: 'sale_ask_feedback',
            targetDate: feedbackDate,
            window: { before: -3, after: 30 }, 
            title: `Thư cảm ơn & Xin đánh giá`,
            content: `(Nội dung từ mẫu "sale_ask_feedback")`
        });
    }

    return messages;
};
