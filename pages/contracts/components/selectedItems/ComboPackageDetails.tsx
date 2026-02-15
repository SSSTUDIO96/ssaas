


import React from 'react';
import { ComboPackage } from '../../../../types';

interface ComboPackageDetailsProps {
    pkg: ComboPackage;
}

const renderEventDayList = (title: string, details: any) => {
    if (!details) return null;
    
    const items = [];
    if ('makeupSessions' in details && details.makeupSessions > 0) {
        let makeupText = `Makeup: ${details.makeupSessions} lần`;
        if ('makeupLocation' in details) {
            if (details.makeupLocation === 'Tại studio') makeupText += ' tại studio';
            else {
                makeupText += ` tại nhà`;
                if(details.maxTravelDistance) makeupText += ` (tối đa ${details.maxTravelDistance}km)`
            }
        }
        items.push(makeupText);
    }
    if ('photography' in details && details.photography) items.push('Chụp ảnh');
    if ('brideAoDai' in details && details.brideAoDai > 0) items.push(`Áo dài CD: ${details.brideAoDai}`);
    if ('groomAoDai' in details && details.groomAoDai > 0) items.push(`Áo dài CR: ${details.groomAoDai}`);
    if ('groomsmenAoDai' in details && details.groomsmenAoDai > 0) items.push(`Áo dài bê lễ Nam: ${details.groomsmenAoDai} (tối đa)`);
    if ('bridesmaidsAoDai' in details && details.bridesmaidsAoDai > 0) items.push(`Áo dài bê lễ Nữ: ${details.bridesmaidsAoDai} (tối đa)`);
    if ('brideDress' in details && details.brideDress > 0) items.push(`Váy cưới: ${details.brideDress}`);
    if ('groomSuit' in details && details.groomSuit > 0) items.push(`Vest CR: ${details.groomSuit}`);

    if (items.length === 0) return null;

    return (
         <div>
            <strong className="text-app-primary">{title}:</strong>
            <ul className="list-disc list-inside pl-4 mt-1">
                {items.map((item, index) => <li key={index}>{item}</li>)}
            </ul>
        </div>
    );
};


const ComboPackageDetails: React.FC<ComboPackageDetailsProps> = ({ pkg }) => {
    return (
        <div className="mt-3 pt-3 border-t border-app/50 text-xs text-app-secondary space-y-3">
            <div>
                <strong className="text-app-primary">Thông tin hôm chụp:</strong>
                <ul className="list-disc list-inside pl-4 mt-1 space-y-0.5">
                    <li>Thời gian: {pkg.shootInfo.duration} giờ</li>
                    {pkg.shootInfo.concepts && <li>Số concept: {pkg.shootInfo.concepts}</li>}
                    {pkg.shootInfo.costumes && <li>Số lượng trang phục: {pkg.shootInfo.costumes}</li>}
                    {pkg.shootInfo.maxMembers && <li>Số thành viên tối đa: {pkg.shootInfo.maxMembers}</li>}
                    {pkg.description && <li>{pkg.description}</li>}
                </ul>
            </div>
            <div>
                <strong className="text-app-primary">Hạng mục sản phẩm:</strong>
                <ul className="list-disc list-inside pl-4 mt-1 space-y-0.5">
                    <li>Số lượng ảnh sửa: {pkg.productInfo.editedPhotos}</li>
                    {pkg.productInfo.includedPrints.map(p => (
                        <li key={p.id}>{p.quantity} x {p.name}</li>
                    ))}
                </ul>
            </div>
            
            {(pkg.eventDays && (pkg.eventDays.engagement || pkg.eventDays.wedding)) && (
                <div>
                    <strong className="text-app-primary">Quà tặng ngày tổ chức:</strong>
                    <div className="pl-4 mt-1 space-y-2">
                        {renderEventDayList('Ngày ăn hỏi', pkg.eventDays.engagement)}
                        {renderEventDayList('Ngày cưới', pkg.eventDays.wedding)}
                    </div>
                </div>
            )}
        </div>
    );
};

export default ComboPackageDetails;