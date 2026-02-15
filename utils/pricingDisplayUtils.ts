
import { ComboPackage } from '../types';

export const generateShootDetails = (pkg: ComboPackage): string[] => {
    const details: string[] = [];
    if (pkg.shootInfo?.duration) {
        details.push(`${pkg.shootInfo.duration} giờ (Makeup + Chụp)`);
    }

    const conceptCount = pkg.shootInfo?.concepts || 1;
    details.push(`${conceptCount} Concept`);

    const costumes = pkg.shootInfo?.costumes || 1;
    details.push(`${costumes} Trang phục`);

    if (pkg.shootInfo?.maxMembers) {
        details.push(`Tối đa ${pkg.shootInfo.maxMembers} người`);
    }

    return details;
};

export const generateProductDetails = (pkg: ComboPackage): string[] => {
    const details: string[] = [];
    if (pkg.productInfo?.editedPhotos) {
        details.push(`${pkg.productInfo.editedPhotos} Ảnh chỉnh sửa`);
    }

    if (pkg.productInfo?.includedPrints) {
        pkg.productInfo.includedPrints.forEach(p => {
            details.push(`${p.quantity} x ${p.name}`);
        });
    }

    return details;
};

export const generateEventDetails = (pkg: ComboPackage, dayType: 'engagement' | 'wedding'): string[] => {
    const eventConfig = pkg.eventDays?.[dayType];
    if (!eventConfig) return [];

    const details: string[] = [];

    // Engagement Logic
    if (dayType === 'engagement') {
        if (eventConfig.makeupSessions && eventConfig.makeupSessions > 0) {
            let makeupStr = `Makeup: ${eventConfig.makeupSessions} lần`;
            if (eventConfig.makeupLocation === 'Tại studio') {
                makeupStr += ' tại Studio (Về nhà Phí 20k/1km)';
            } else {
                makeupStr += ' tại nhà (số km tính từ Studio tới vị trí Makeup)';
                if (eventConfig.maxTravelDistance) {
                    makeupStr += ` (Hỗ trợ ${eventConfig.maxTravelDistance}km, vượt tính 20k/1km)`;
                }
            }
            makeupStr += " * Không dùng trừ 200k";
            details.push(makeupStr);
        }

        if (eventConfig.photography) details.push('Chụp ảnh phóng sự');
        if (eventConfig.brideAoDai && eventConfig.brideAoDai > 0) details.push(`Áo dài CD: ${eventConfig.brideAoDai} bộ`);
        if (eventConfig.groomAoDai && eventConfig.groomAoDai > 0) details.push(`Áo dài CR: ${eventConfig.groomAoDai} bộ`);
        if (eventConfig.bridesmaidsAoDai && eventConfig.bridesmaidsAoDai > 0) details.push(`Bê lễ Nữ: ${eventConfig.bridesmaidsAoDai} bộ`);
        if (eventConfig.groomsmenAoDai && eventConfig.groomsmenAoDai > 0) details.push(`Bê lễ Nam: ${eventConfig.groomsmenAoDai} bộ`);

    } else {
        // Wedding Logic
        if (eventConfig.makeupSessions && eventConfig.makeupSessions > 0) {
            let makeupStr = `Makeup: ${eventConfig.makeupSessions} lần`;
            if (eventConfig.makeupLocation === 'Tại studio') {
                makeupStr += ' tại Studio (Về nhà Phí 20k/1km)';
            } else {
                makeupStr += ' tại nhà (số km tính từ Studio tới vị trí Makeup)';
                if (eventConfig.maxTravelDistance) {
                    makeupStr += ` (Hỗ trợ ${eventConfig.maxTravelDistance}km, vượt tính 20k/1km)`;
                }
            }
            makeupStr += " * Không dùng trừ 200k";
            details.push(makeupStr);
        }

        if (eventConfig.photography) details.push('Chụp ảnh phóng sự');

        if (eventConfig.brideDress && eventConfig.brideDress > 0) {
            let dressStr = `Váy cưới: ${eventConfig.brideDress} bộ`;
            if (eventConfig.maxBrideDressValue) {
                dressStr += ` (Giá trị thuê tối đa ${(eventConfig.maxBrideDressValue / 1000000).toLocaleString()}tr)`;
            }
            details.push(dressStr);
        }

        if (eventConfig.groomSuit && eventConfig.groomSuit > 0) details.push(`Vest CR: ${eventConfig.groomSuit} bộ`);
        if (eventConfig.brideAoDai && eventConfig.brideAoDai > 0) details.push(`Áo dài CD: ${eventConfig.brideAoDai} bộ`);
    }

    return details;
};
