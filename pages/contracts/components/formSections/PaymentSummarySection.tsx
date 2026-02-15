
import React, { useMemo } from 'react';
import { SelectedContractItem, SurchargeRates, RevenueLineItem } from '../../../../types';
import { useSettings } from '../../../../contexts/AppContext';
import { generateContractRevenueBreakdown } from '../../../../utils/financialUtils';


interface PaymentSummarySectionProps {
    totalAmount: number;
    totalDiscount: number;
    finalAmount: number;
    items: SelectedContractItem[];
    fieldsetClassName: string;
    legendClassName: string;
    // Optional: Pass cached config from parent Contract if available
    cachedConfig?: SurchargeRates;
}

const PaymentSummarySection: React.FC<PaymentSummarySectionProps> = ({
    totalAmount,
    totalDiscount,
    finalAmount,
    items,
    fieldsetClassName,
    legendClassName,
    cachedConfig
}) => {
    // Get global settings
    const { surchargeRates: globalRates } = useSettings();
    // Use cached config if available (history), otherwise use global (new/editing)
    const rates = cachedConfig || globalRates;

    const breakdownItems = useMemo(() => {
        // Mock a contract object structure for the utility function
        const mockContract = { items, cachedConfig: rates };
        return generateContractRevenueBreakdown(mockContract);
    }, [items, rates]);

    const hasSurcharges = breakdownItems.some(i => i.type === 'extra' || i.type === 'compensation_in');
    const hasDiscounts = breakdownItems.some(i => i.type === 'discount');

    // Group items for display
    const groupedSurcharges = useMemo(() => {
        const groups: Record<string, RevenueLineItem[]> = {};
        breakdownItems.forEach(item => {
            if (item.type === 'extra' || item.type === 'compensation_in') {
                if (!groups[item.group]) groups[item.group] = [];
                groups[item.group].push(item);
            }
        });
        return groups;
    }, [breakdownItems]);

    const groupOrder = [
        'Sản phẩm ảnh & Hậu kỳ', 'Chụp ảnh Ngày tổ chức', 'Makeup & Làm tóc', 'Thuê thêm Trang phục', 'Phụ phí & Dịch vụ khác', 'Điều chỉnh giá', 'Phát sinh Trả đồ (Cọc & Phạt)'
    ];
    
    const sortedGroupNames = Object.keys(groupedSurcharges).sort((a, b) => {
        const indexA = groupOrder.indexOf(a);
        const indexB = groupOrder.indexOf(b);
        if (indexA === -1 && indexB === -1) return a.localeCompare(b);
        if (indexA === -1) return 1;
        if (indexB === -1) return -1;
        return indexA - indexB;
    });

    return (
        <fieldset className={fieldsetClassName}>
            <legend className={legendClassName}>Thanh toán</legend>
            <div className="space-y-4 text-sm max-w-lg mx-auto">
                <div>
                    <p className="text-app-secondary font-semibold mb-2">Hạng mục chính:</p>
                    <div className="pl-4 space-y-1">
                        {breakdownItems.filter(i => i.type === 'combo').length > 0 ? (
                            breakdownItems.filter(i => i.type === 'combo').map((item, idx) => (
                                <div key={`combo-${idx}`} className="flex justify-between">
                                    <span className="text-app-primary">{item.description}</span>
                                    <span className="font-mono text-app-primary">{item.amount.toLocaleString('vi-VN')} đ</span>
                                </div>
                            ))
                        ) : <p className="text-app-secondary italic">Chưa có gói chụp nào được chọn.</p>}
                    </div>
                </div>

                {hasSurcharges && (
                    <div className="pt-2">
                        <p className="text-app-secondary font-semibold mb-2">Hạng mục phát sinh & Dịch vụ lẻ:</p>
                         <div className="pl-4 space-y-3">
                            {sortedGroupNames.map(groupName => {
                                const isSpecial = groupName === 'Phát sinh Trả đồ (Cọc & Phạt)';
                                return (
                                    <div key={groupName}>
                                        <p className={`text-xs font-bold uppercase tracking-wider ${isSpecial ? 'text-red-600 bg-red-50 p-1 rounded w-fit' : 'text-gray-500 dark:text-gray-400'}`}>{groupName}</p>
                                        <div className="pl-2 border-l border-dashed border-app ml-1 space-y-1 mt-1">
                                            {groupedSurcharges[groupName].map((item, index) => (
                                                <div key={`surcharge-${groupName}-${index}`} className="flex justify-between items-center text-app-secondary">
                                                    <span className={`pr-4 ${isSpecial ? 'text-app-primary' : ''}`}>{item.description}</span>
                                                    <span className={`font-mono ml-4 whitespace-nowrap ${isSpecial ? 'text-red-600 font-bold' : ''}`}>+ {item.amount.toLocaleString('vi-VN')} đ</span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                )}
                
                {hasDiscounts && (
                    <div className="pt-2">
                        <p className="text-app-secondary font-semibold mb-2">Giảm giá & Điều chỉnh:</p>
                        <div className="pl-4 space-y-1">
                            {breakdownItems.filter(i => i.type === 'discount').map((item, index) => (
                                <div key={`discount-${index}`} className="flex justify-between text-app-secondary">
                                    <span className="pr-4 italic">{item.description}</span>
                                    <span className="font-mono ml-4 whitespace-nowrap text-red-500">- {Math.abs(item.amount).toLocaleString('vi-VN')} đ</span>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                <div className="space-y-2 pt-4 border-t border-app">
                    <div className="flex justify-between"><span className="text-app-secondary">Tổng tiền dịch vụ:</span><span className="font-mono text-app-primary">{totalAmount.toLocaleString('vi-VN')} đ</span></div>
                    
                    {hasDiscounts && (
                         <div className="flex justify-between">
                            <span className="text-app-secondary">Tổng giảm giá:</span>
                            <span className="font-mono text-red-500">- {totalDiscount.toLocaleString('vi-VN')} đ</span>
                        </div>
                    )}

                    <div className="flex justify-between font-bold text-lg pt-2 mt-2 border-t border-dashed border-app">
                        <span className="text-app-primary">Thành tiền:</span>
                        <span className="font-mono text-green-600">{finalAmount.toLocaleString('vi-VN')} đ</span>
                    </div>
                </div>
            </div>
        </fieldset>
    );
};

export default PaymentSummarySection;
