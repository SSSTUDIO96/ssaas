
import { MessageTemplate, MessageContext } from './types';
import { formatDate } from './utils';

export const getMakeupMessages = (ctx: MessageContext): MessageTemplate[] => {
    const { mainPackageItem } = ctx;
    const studioWeddingDetails = mainPackageItem?.studioWeddingDetails;

    const messages: MessageTemplate[] = [];

    // Advice for Engagement Day
    if (studioWeddingDetails?.engagementDay?.date) {
        messages.push({
            id: 'makeup_advice_engagement',
            targetDate: studioWeddingDetails.engagementDay.date,
            window: { before: 2, after: 0 },
            title: `Dặn dò Makeup - Ngày Ăn Hỏi (${formatDate(studioWeddingDetails.engagementDay.date)})`,
            content: `(Nội dung từ mẫu "makeup_advice")`
        });
    }

    // Advice for Wedding Day
    if (studioWeddingDetails?.weddingDay?.date) {
        messages.push({
            id: 'makeup_advice_wedding',
            targetDate: studioWeddingDetails.weddingDay.date,
            window: { before: 2, after: 0 },
            title: `Dặn dò Makeup - Ngày Cưới (${formatDate(studioWeddingDetails.weddingDay.date)})`,
            content: `(Nội dung từ mẫu "makeup_advice")`
        });
    }

    return messages;
};
