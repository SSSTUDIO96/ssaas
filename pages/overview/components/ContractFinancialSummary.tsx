
import React, { useMemo, useState } from 'react';
import { Contract } from '../../../types';
import { CurrencyDollarIcon, CalendarDaysIcon, CheckBadgeIcon, ClockIcon, BanknotesIcon, ExclamationTriangleIcon, ChevronDownIcon, ChevronUpIcon } from '../../contracts/components/shared/Icons';
import { generateContractRevenueBreakdown, generatePaymentSchedule } from '../../../utils/financialUtils';

const formatShortDate = (dateStr: string | null | undefined) => {
    if (!dateStr) return '';
    try {
        const d = new Date(dateStr);
        return d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
    } catch { return dateStr; }
};

const formatCurrency = (amount: number) => amount.toLocaleString('vi-VN') + ' đ';

const ContractFinancialSummary: React.FC<{ contract: Contract }> = ({ contract }) => {
    const [showTransactionHistory, setShowTransactionHistory] = useState(false);

    // Sắp xếp lịch sử thanh toán tăng dần theo thời gian
    const sortedPayments = useMemo(() => 
        [...contract.paymentHistory].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()),
    [contract.paymentHistory]);

    const totalPaid = sortedPayments.reduce((sum, p) => sum + p.amount, 0);
    const totalContractValue = contract.finalAmount;
    const remainingTotal = totalContractValue - totalPaid;
    const progress = totalContractValue > 0 ? Math.min(100, (totalPaid / totalContractValue) * 100) : 0;

    // 1. Generate Breakdown
    const breakdownItems = useMemo(() => {
        return generateContractRevenueBreakdown(contract);
    }, [contract]);

    const comboItems = breakdownItems.filter(i => i.type === 'combo');
    const extraItems = breakdownItems.filter(i => i.type === 'extra' || i.type === 'compensation_in');
    const discountItems = breakdownItems.filter(i => i.type === 'discount');

    // 2. LOGIC DÒNG CHẢY (WATERFLOW ALLOCATION)
    // Tính toán số tiền đã đóng "lấp đầy" các đợt thanh toán như thế nào
    const allocationSchedule = useMemo(() => {
        const rawSchedule = generatePaymentSchedule(
            contract.finalAmount,
            0, // Lấy kế hoạch gốc
            contract.items,
            contract.cachedConfig,
            contract.creationDate
        );

        let remainingWallet = totalPaid; // "Xô nước" tổng tiền khách đóng

        return rawSchedule.map(step => {
            const planAmount = step.amount;
            
            // Số tiền từ ví phân bổ vào đợt này (tối đa bằng planAmount)
            const allocatedAmount = Math.max(0, Math.min(remainingWallet, planAmount));
            
            // Trừ tiền trong ví đi
            remainingWallet -= allocatedAmount;

            // Tính trạng thái
            const remainingForStep = Math.max(0, planAmount - allocatedAmount);
            const isFullyPaid = remainingForStep <= 1000;
            const isPartial = !isFullyPaid && allocatedAmount > 0;
            const percentFilled = planAmount > 0 ? (allocatedAmount / planAmount) * 100 : 0;

            return {
                ...step,
                allocatedAmount,      // Số tiền thực tế đã "chảy" vào đợt này
                remainingForStep,     // Số tiền còn thiếu của đợt này
                isFullyPaid,
                isPartial,
                percentFilled
            };
        });
    }, [contract.finalAmount, contract.items, contract.cachedConfig, contract.creationDate, totalPaid]);

    return (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5 mb-6 animate-fade-in">
            <div className="flex items-center gap-2 mb-4 pb-3 border-b border-gray-100">
                <div className="p-2 bg-green-100 text-green-600 rounded-full">
                    <CurrencyDollarIcon className="w-5 h-5"/>
                </div>
                <h4 className="font-bold text-gray-800 text-lg">Tổng quan Tài chính</h4>
            </div>
            
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                {/* LEFT: Financial Breakdown */}
                <div className="lg:col-span-5 space-y-6">
                    <div className="bg-gray-50 p-4 rounded-lg border border-gray-100">
                        <h5 className="text-xs font-bold text-gray-500 uppercase mb-3">Cấu trúc Giá trị Hợp đồng</h5>
                        <div className="space-y-2 text-sm">
                            {comboItems.map((item, idx) => (
                                <div key={`combo-${idx}`} className="flex justify-between items-start">
                                    <span className="font-bold text-gray-800">{item.description}</span>
                                    <span className="font-mono font-semibold text-gray-800">{formatCurrency(item.amount)}</span>
                                </div>
                            ))}
                            
                            {extraItems.length > 0 && (
                                <div className="pt-2 mt-2 border-t border-dashed border-gray-200">
                                    <p className="text-xs font-semibold text-gray-500 mb-1">Phát sinh & Dịch vụ lẻ:</p>
                                    {extraItems.map((item, idx) => (
                                        <div key={`extra-${idx}`} className="flex justify-between items-start text-gray-600 pl-2">
                                            <span>• {item.description}</span>
                                            <span className="font-mono text-gray-700">{formatCurrency(item.amount)}</span>
                                        </div>
                                    ))}
                                </div>
                            )}

                            {discountItems.length > 0 && (
                                <div className="flex justify-between text-green-600 text-xs border-t border-dashed border-gray-200 pt-2 mt-2">
                                    <span>Giảm giá / Điều chỉnh:</span>
                                    <span className="font-mono font-bold">- {formatCurrency(Math.abs(contract.totalDiscount))}</span>
                                </div>
                            )}

                            <div className="pt-3 border-t-2 border-gray-200 flex justify-between items-center mt-2">
                                <span className="font-bold text-gray-800 text-base uppercase">Tổng giá trị HĐ:</span>
                                <span className="font-bold text-blue-700 text-xl font-mono">{formatCurrency(contract.finalAmount)}</span>
                            </div>
                        </div>
                    </div>

                    {/* Progress Bar */}
                    <div>
                        <div className="flex justify-between items-end mb-1 text-sm">
                            <span className="font-medium text-gray-600">Tiến độ thanh toán:</span>
                            <div className="text-right">
                                <span className={`${progress >= 100 ? 'text-green-600' : 'text-blue-600'} font-bold`}>{progress.toFixed(0)}%</span>
                            </div>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden shadow-inner">
                            <div className={`h-3 rounded-full transition-all duration-1000 ${progress >= 100 ? 'bg-green-500' : 'bg-blue-500'}`} style={{ width: `${progress}%` }}></div>
                        </div>
                        <div className="flex justify-between mt-2 items-center">
                            <span className="text-xs text-gray-500">Đã thu: <strong className="text-green-600 font-mono">{formatCurrency(totalPaid)}</strong></span>
                            {remainingTotal > 0 ? (
                                <span className="text-sm font-bold text-red-600 bg-red-50 px-2 py-0.5 rounded border border-red-100">
                                    Còn thiếu: {formatCurrency(remainingTotal)}
                                </span>
                            ) : remainingTotal < 0 ? (
                                <span className="text-sm font-bold text-purple-600 bg-purple-50 px-2 py-0.5 rounded border border-purple-100">
                                    Dư (Cần hoàn): {formatCurrency(Math.abs(remainingTotal))}
                                </span>
                            ) : (
                                <span className="text-sm font-bold text-green-600 flex items-center gap-1">
                                    <CheckBadgeIcon className="h-4 w-4"/> Hoàn tất
                                </span>
                            )}
                        </div>
                    </div>
                </div>

                {/* RIGHT: COMPARISON SCHEDULE (WATERFLOW LOGIC) */}
                <div className="lg:col-span-7 border border-blue-200 rounded-lg overflow-hidden flex flex-col bg-white">
                    <div className="bg-blue-50 px-4 py-3 border-b border-blue-200 flex justify-between items-center">
                        <div className="flex items-center gap-2">
                            <CalendarDaysIcon className="w-5 h-5 text-blue-600"/>
                            <span className="font-bold text-sm text-blue-800 uppercase">TIẾN ĐỘ THEO KẾ HOẠCH</span>
                        </div>
                        <div className="text-[10px] text-blue-600 bg-white px-2 py-0.5 rounded border border-blue-100 italic">
                             Tự động phân bổ
                        </div>
                    </div>
                    
                    <div className="flex-grow divide-y divide-gray-100">
                        {allocationSchedule.length > 0 ? allocationSchedule.map((step, idx) => (
                            <div key={idx} className="p-4 hover:bg-gray-50 transition-colors">
                                {/* Step Header */}
                                <div className="flex justify-between items-center mb-3">
                                    <div>
                                        <span className="font-bold text-gray-800 text-sm block">{step.name}</span>
                                        <span className="text-xs text-gray-500">{step.date ? `Hạn: ${formatShortDate(step.date)}` : (step.dateDescription || 'Chưa chốt hạn')}</span>
                                    </div>
                                    {step.isFullyPaid ? (
                                        <span className="text-[10px] font-bold bg-green-100 text-green-700 px-2 py-1 rounded border border-green-200 flex items-center gap-1">
                                            <CheckBadgeIcon className="h-3 w-3"/> Đã hoàn tất
                                        </span>
                                    ) : step.isPartial ? (
                                        <span className="text-[10px] font-bold bg-yellow-100 text-yellow-700 px-2 py-1 rounded border border-yellow-200 flex items-center gap-1">
                                            <ClockIcon className="h-3 w-3"/> Đang thanh toán
                                        </span>
                                    ) : (
                                        <span className="text-[10px] font-bold bg-gray-100 text-gray-500 px-2 py-1 rounded border border-gray-200">
                                            Chưa bắt đầu
                                        </span>
                                    )}
                                </div>

                                {/* Progress Bar & Amounts */}
                                <div className="relative pt-1">
                                    <div className="flex justify-between text-xs mb-1">
                                        <span className={`font-bold ${step.allocatedAmount > 0 ? 'text-blue-600' : 'text-gray-400'}`}>
                                            Đã vào: {formatCurrency(step.allocatedAmount)}
                                        </span>
                                        <span className="text-gray-500 font-medium">
                                            Mục tiêu: {formatCurrency(step.amount)}
                                        </span>
                                    </div>
                                    <div className="w-full bg-gray-200 rounded-full h-2 overflow-hidden">
                                        <div 
                                            className={`h-2 rounded-full transition-all duration-700 ${step.isFullyPaid ? 'bg-green-500' : 'bg-blue-500'}`} 
                                            style={{ width: `${step.percentFilled}%` }}
                                        ></div>
                                    </div>
                                    {!step.isFullyPaid && (
                                        <div className="text-right mt-1">
                                            <span className="text-[10px] text-red-500 font-bold bg-red-50 px-1.5 py-0.5 rounded border border-red-100 inline-flex items-center gap-1">
                                                <ExclamationTriangleIcon className="h-3 w-3"/> Thiếu: {formatCurrency(step.remainingForStep)}
                                            </span>
                                        </div>
                                    )}
                                </div>
                            </div>
                        )) : (
                            <p className="text-sm text-gray-400 italic text-center py-8">Chưa có lịch trình thanh toán được tạo.</p>
                        )}
                    </div>
                    
                    {/* Toggle Transaction History */}
                    <div className="bg-gray-50 border-t border-gray-200">
                         <button 
                            onClick={() => setShowTransactionHistory(!showTransactionHistory)}
                            className="w-full py-2 text-xs font-bold text-gray-600 hover:bg-gray-100 hover:text-blue-600 flex items-center justify-center gap-1 transition-colors"
                        >
                            {showTransactionHistory ? (
                                <><ChevronUpIcon className="h-3 w-3"/> Ẩn nhật ký giao dịch</>
                            ) : (
                                <><ChevronDownIcon className="h-3 w-3"/> Xem nhật ký giao dịch ({sortedPayments.length} lần)</>
                            )}
                        </button>
                        
                        {showTransactionHistory && (
                            <div className="border-t border-gray-200 bg-white animate-fade-in-up">
                                <table className="w-full text-xs text-left">
                                    <thead className="bg-gray-100 text-gray-500">
                                        <tr>
                                            <th className="p-2 pl-4">Ngày</th>
                                            <th className="p-2">Hình thức</th>
                                            <th className="p-2">Ghi chú</th>
                                            <th className="p-2 pr-4 text-right">Số tiền</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-100">
                                        {sortedPayments.length > 0 ? sortedPayments.map((p, i) => (
                                            <tr key={i} className="hover:bg-gray-50">
                                                <td className="p-2 pl-4 font-mono">{formatShortDate(p.date)}</td>
                                                <td className="p-2">{p.method}</td>
                                                <td className="p-2 text-gray-500 italic max-w-[150px] truncate" title={p.notes}>{p.notes}</td>
                                                <td className="p-2 pr-4 text-right font-bold text-green-600">+{formatCurrency(p.amount)}</td>
                                            </tr>
                                        )) : (
                                            <tr><td colSpan={4} className="p-4 text-center text-gray-400 italic">Chưa có giao dịch nào.</td></tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ContractFinancialSummary;
