import React, { useState } from 'react';
import { ExpenseCategory } from '../../../types';
import { ArrowDownIcon } from '../../contracts/components/shared/Icons';
import AssetOverview from './AssetOverview';
import DateRangeFilter, { FilterState } from './DateRangeFilter';
import { useInvestmentData } from '../hooks/useInvestmentData';

const ExclamationTriangleIcon = (props: React.SVGProps<SVGSVGElement>) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
    </svg>
);

const Investment: React.FC = () => {
    // Default Filter: Month (Current Month)
    const today = new Date();
    const [filter, setFilter] = useState<FilterState>({
        type: 'month',
        year: today.getFullYear(),
        month: today.getMonth()
    });

    const {
        hasBudget,
        investmentCostThisMonth,
        profitPrevMonth,
        debtPrevMonth,
        adjustedProfitPrevMonth,
        baseBudgetThisMonth,
        budgetPrevMonth,
        investmentCostPrevMonth,
        carryOverAmount,
        finalBudgetThisMonth,
        isBudgetExceeded,
        investmentDetails,
        currentRange
    } = useInvestmentData({ filter });

    const formatMoney = (amount: number) => {
        if (isNaN(amount) || amount === null || amount === undefined) return '0 đ';
        return Math.abs(amount).toLocaleString('vi-VN') + ' đ';
    };

    // Explicitly use the passed adjusted profit
    const adjustedProfit = adjustedProfitPrevMonth;

    return (
        <div className="space-y-8 animate-fade-in">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                    <h3 className="text-xl font-semibold text-app-primary">Quản lý Tài sản & Đầu tư</h3>
                    {hasBudget && (
                        <span className="text-xs text-gray-500 italic bg-gray-100 dark:bg-gray-800 px-3 py-1 rounded-full border border-gray-200 dark:border-gray-700 mt-2 inline-block">
                            Nguyên tắc: Hạn mức = 20% (Lợi nhuận - Nợ tồn) kỳ trước (+/- Dư nợ cũ)
                        </span>
                    )}
                </div>
                <DateRangeFilter currentFilter={filter} onChange={setFilter} />
            </div>

            {/* --- CALCULATOR CARD (Only show if data allows budget calc) --- */}
            {hasBudget && (
                <>
                    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-md border border-gray-200 dark:border-gray-700 overflow-hidden">
                        <div className="p-4 border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50 flex justify-between items-center">
                            <h4 className="font-bold text-gray-700 dark:text-gray-200 uppercase text-sm">Bảng tính Hạn mức Kỳ này</h4>
                            <div className="text-xs font-mono text-gray-500">Đơn vị: VND</div>
                        </div>

                        <div className="p-6 grid grid-cols-1 lg:grid-cols-11 gap-8 items-center">

                            {/* COLUMN 1: Previous Month Result */}
                            <div className="lg:col-span-5 space-y-4 p-4 bg-gray-50 dark:bg-gray-800/50 rounded-lg border border-gray-100 dark:border-gray-700">
                                <h5 className="text-xs font-bold text-gray-500 uppercase mb-2">Kỳ trước (Kết dư)</h5>
                                <div className="flex justify-between items-center text-sm">
                                    <span className="text-gray-500">Hạn mức được cấp (20% LN T-2):</span>
                                    <span className="font-medium text-gray-800 dark:text-gray-200">{formatMoney(budgetPrevMonth)}</span>
                                </div>
                                <div className="flex justify-between items-center text-sm">
                                    <span className="text-gray-500">Đã chi tiêu thực tế:</span>
                                    <span className="font-medium text-red-600">- {formatMoney(investmentCostPrevMonth)}</span>
                                </div>
                                <div className="border-t border-dashed border-gray-300 dark:border-gray-600 pt-2 flex justify-between items-center">
                                    <span className="text-sm font-bold text-gray-700 dark:text-gray-300">Chênh lệch (Chuyển tiếp):</span>
                                    <span className={`font-bold text-base ${carryOverAmount >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                                        {carryOverAmount >= 0 ? '+' : '-'} {formatMoney(carryOverAmount)}
                                    </span>
                                </div>
                            </div>

                            {/* ARROW ICON */}
                            <div className="hidden lg:flex justify-center lg:col-span-1">
                                <div className="bg-blue-50 dark:bg-blue-900/30 p-2 rounded-full shadow-sm">
                                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-6 h-6 text-blue-500">
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
                                    </svg>
                                </div>
                            </div>

                            {/* COLUMN 2: Current Month Calculation */}
                            <div className="lg:col-span-5 space-y-4 p-4 bg-blue-50/50 dark:bg-blue-900/10 rounded-lg border border-blue-100 dark:border-blue-800 relative">
                                <h5 className="text-xs font-bold text-blue-500 uppercase mb-2">Kỳ này (Tổng hợp)</h5>

                                <div className="space-y-1">
                                    <div className="flex justify-between items-center text-sm">
                                        <span className="text-gray-500 font-semibold">Lợi nhuận ròng kỳ trước:</span>
                                        <span className={`font-bold ${profitPrevMonth >= 0 ? 'text-gray-800 dark:text-gray-200' : 'text-red-500'}`}>
                                            {profitPrevMonth >= 0 ? '' : '- '}
                                            {formatMoney(profitPrevMonth)}
                                        </span>
                                    </div>
                                    <div className="flex justify-between items-center text-sm">
                                        <span className="text-gray-500 font-semibold">Trừ nợ chưa thanh toán:</span>
                                        <span className="font-bold text-red-500">
                                            - {formatMoney(debtPrevMonth)}
                                        </span>
                                    </div>
                                    <div className="flex justify-between items-center text-xs pt-1 border-t border-blue-200/50">
                                        <span className="text-blue-700 italic">Lợi nhuận khả dụng:</span>
                                        <span className={`font-bold ${adjustedProfit >= 0 ? 'text-blue-700' : 'text-red-600'}`}>
                                            {adjustedProfit >= 0 ? '' : '- '}
                                            {formatMoney(adjustedProfit)}
                                        </span>
                                    </div>
                                </div>

                                <div className="flex justify-between items-center text-sm pt-2">
                                    <span className="text-gray-500">Định mức cơ bản (20% Khả dụng):</span>
                                    <span className="font-bold text-blue-600">+ {formatMoney(baseBudgetThisMonth)}</span>
                                </div>
                                <div className="flex justify-between items-center text-sm">
                                    <span className="text-gray-500">Cộng dồn từ kỳ trước:</span>
                                    <span className={`font-bold ${carryOverAmount >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                                        {carryOverAmount >= 0 ? '+' : '-'} {formatMoney(carryOverAmount)}
                                    </span>
                                </div>
                                <div className="p-3 bg-white dark:bg-gray-800 rounded-lg border border-blue-200 dark:border-blue-800 mt-2 shadow-sm">
                                    <div className="flex justify-between items-center">
                                        <span className="text-sm font-bold text-blue-800 dark:text-blue-300 uppercase">TỔNG HẠN MỨC KỲ NÀY:</span>
                                        {/* Display Negative Budget if in Debt */}
                                        <span className={`font-bold text-xl ${finalBudgetThisMonth >= 0 ? 'text-blue-700 dark:text-blue-200' : 'text-red-600'}`}>
                                            {finalBudgetThisMonth >= 0 ? '' : '- '}
                                            {formatMoney(finalBudgetThisMonth)}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* --- STATUS THIS MONTH --- */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="p-5 bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 flex flex-col justify-between">
                            <div>
                                <p className="text-xs font-bold text-gray-500 uppercase tracking-wide">Đã chi tiêu (Kỳ này)</p>
                                <h4 className="text-3xl font-bold text-gray-800 dark:text-white mt-2">{formatMoney(investmentCostThisMonth)}</h4>
                            </div>
                            <div className="mt-4">
                                <div className="flex justify-between text-xs mb-1">
                                    <span className="text-gray-500">Tiến độ sử dụng</span>
                                    <span className={`font-bold ${isBudgetExceeded ? 'text-red-600' : 'text-green-600'}`}>
                                        {finalBudgetThisMonth > 0
                                            ? Math.round((investmentCostThisMonth / finalBudgetThisMonth) * 100)
                                            : (investmentCostThisMonth > 0 ? 'Vượt quá' : '0')}%
                                    </span>
                                </div>
                                <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2.5 overflow-hidden">
                                    <div
                                        className={`h-2.5 rounded-full ${isBudgetExceeded ? 'bg-red-500' : 'bg-green-500'} transition-all duration-500`}
                                        style={{ width: `${Math.min(100, finalBudgetThisMonth > 0 ? (investmentCostThisMonth / finalBudgetThisMonth) * 100 : (investmentCostThisMonth > 0 ? 100 : 0))}%` }}
                                    ></div>
                                </div>
                            </div>
                        </div>

                        <div className={`p-5 rounded-xl border-l-4 shadow-sm flex items-start gap-4 ${isBudgetExceeded ? 'bg-red-50 border-red-500 dark:bg-red-900/20' : 'bg-green-50 border-green-500 dark:bg-green-900/20'}`}>
                            <div className={`p-2 rounded-full ${isBudgetExceeded ? 'bg-red-100 text-red-600' : 'bg-green-100 text-green-600'}`}>
                                {isBudgetExceeded ? <ExclamationTriangleIcon className="h-6 w-6" /> : <ArrowDownIcon className="h-6 w-6" />}
                            </div>
                            <div>
                                <h4 className={`text-lg font-bold ${isBudgetExceeded ? 'text-red-800 dark:text-red-200' : 'text-green-800 dark:text-green-200'}`}>
                                    {isBudgetExceeded ? 'Cảnh báo: Vượt hạn mức!' : 'Trong hạn mức cho phép'}
                                </h4>
                                <p className={`text-sm mt-1 ${isBudgetExceeded ? 'text-red-700' : 'text-green-700'}`}>
                                    {isBudgetExceeded
                                        ? `Bạn đã chi vượt quá ${formatMoney(investmentCostThisMonth - finalBudgetThisMonth)}. Số tiền này sẽ tiếp tục bị trừ vào hạn mức kỳ sau.`
                                        : `Bạn còn dư ${formatMoney(Math.max(0, finalBudgetThisMonth - investmentCostThisMonth))} để đầu tư thêm trong kỳ này.`
                                    }
                                </p>
                            </div>
                        </div>
                    </div>
                </>
            )}

            <div className="bg-app-card rounded-lg border border-app shadow-sm overflow-hidden">
                <div className="p-4 border-b border-app bg-gray-50 dark:bg-gray-900/50">
                    <h4 className="font-bold text-gray-700 dark:text-gray-300">Chi tiết các khoản Đầu tư đã chi (Kỳ này)</h4>
                </div>
                {investmentDetails.length > 0 ? (
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm text-left">
                            <thead className="text-xs uppercase bg-white dark:bg-gray-800 text-gray-500 border-b border-app">
                                <tr>
                                    <th className="px-6 py-3">Ngày</th>
                                    <th className="px-6 py-3">Mô tả chi tiết</th>
                                    <th className="px-6 py-3">Hạng mục</th>
                                    <th className="px-6 py-3 text-right">Số tiền</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-app">
                                {investmentDetails.map((item, index) => (
                                    <tr key={index} className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                                        <td className="px-6 py-3 whitespace-nowrap font-mono text-gray-600 dark:text-gray-400">
                                            {new Date(item.date).toLocaleDateString('vi-VN')}
                                        </td>
                                        <td className="px-6 py-3 font-medium text-app-primary">{item.description}</td>
                                        <td className="px-6 py-3">
                                            <span className="bg-gray-100 dark:bg-gray-700 px-2 py-1 rounded text-xs font-bold text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-gray-600">
                                                {item.category}
                                            </span>
                                        </td>
                                        <td className="px-6 py-3 text-right font-mono font-bold text-red-600">
                                            {formatMoney(item.amount)}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                ) : (
                    <div className="p-8 text-center text-gray-400 italic">
                        Chưa có khoản chi đầu tư nào trong kỳ này.
                    </div>
                )}
            </div>

            {/* --- ASSET OVERVIEW SECTION (MERGED) --- */}
            <div className="pt-8 border-t border-app-primary/10">
                <AssetOverview startDate={currentRange.start} endDate={currentRange.end} />
            </div>
        </div>
    );
};

export default Investment;
