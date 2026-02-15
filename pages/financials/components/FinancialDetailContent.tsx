
import React, { useState } from 'react';
import { DashboardModalType } from '../hooks/useFinancialDashboard';
import ActualExpenseList from './ActualExpenseList'; // Use shared component
import { useContracts } from '../../../contexts/AppContext'; // Import useContracts for lookup
import { getContractSuffix, extractContractNameSuffix } from '../../../utils/textUtils'; // Import helper

interface FinancialDetailContentProps {
    type: DashboardModalType;
    kpis: any;
    revenueDetails?: {
        actual: any[];
        estimated: any[];
    };
    expenseDetails?: {
        incurred: any[];
        paid: any[];
    }
    onViewContract?: (id: string) => void;
    onViewPO?: (id: string) => void; // Added Prop
    currentDate?: Date; // Added prop
}

const DetailTable: React.FC<{ items: { label: string; value: string | number }[], footer?: { label: string; value: number } }> = ({ items, footer }) => (
    <table className="w-full text-sm">
        <tbody>
            {items.map((item, index) => (
                <tr key={index} className="border-b border-app last:border-b-0">
                    <td className="py-2 pr-4 text-app-secondary">{item.label}</td>
                    <td className="py-2 text-right font-semibold font-mono text-app-primary">
                        {typeof item.value === 'number' ? (item.value < 0 ? `- ${Math.abs(item.value).toLocaleString('vi-VN')}` : item.value.toLocaleString('vi-VN')) + ' đ' : item.value}
                    </td>
                </tr>
            ))}
        </tbody>
        {footer && (
            <tfoot className="border-t-2 border-app">
                <tr className="font-bold text-base">
                    <td className="py-2 pr-4">{footer.label}</td>
                    <td className="py-2 text-right font-mono">{footer.value.toLocaleString('vi-VN')} đ</td>
                </tr>
            </tfoot>
        )}
    </table>
);

const RevenueDetailTable: React.FC<{ list: any[], type: 'actual' | 'estimated', onViewContract?: (id: string) => void }> = ({ list, type, onViewContract }) => {
    // We need contracts to lookup the correct suffix
    const { contracts } = useContracts();

    return (
        <div className="overflow-auto max-h-[60vh]">
            <table className="w-full text-sm text-left">
                <thead className="bg-gray-50 dark:bg-gray-800 sticky top-0 z-10">
                    <tr>
                        <th className="p-2 border-b">Ngày {type === 'estimated' ? 'dự kiến' : 'thanh toán'}</th>
                        <th className="p-2 border-b">Hợp đồng</th>
                        <th className="p-2 border-b">Nội dung</th>
                        <th className="p-2 border-b text-right">Số tiền</th>
                        {type === 'estimated' && <th className="p-2 border-b text-center">Trạng thái</th>}
                    </tr>
                </thead>
                <tbody>
                    {list.map((item, idx) => {
                        const contractId = item.sourceRefId || item.contractId;
                        let suffix = '';

                        if (contractId) {
                            const contract = contracts.find(c => c.id === contractId);
                            suffix = extractContractNameSuffix(contract);
                            // Fallback if not found via context but item has customer name
                            if (!suffix && item.customerName) suffix = item.customerName;
                        }

                        return (
                            <tr key={item.id || idx} className="border-b border-gray-100 hover:bg-gray-50 dark:border-gray-700 dark:hover:bg-gray-800/50">
                                <td className="p-2 text-gray-500 text-xs align-top">
                                    {new Date(item.date).toLocaleDateString('vi-VN')}
                                </td>
                                <td className="p-2 align-top">
                                    {contractId ? (
                                        <div>
                                            <button
                                                onClick={() => onViewContract && onViewContract(contractId)}
                                                className="font-mono font-bold text-blue-600 text-xs hover:underline cursor-pointer block"
                                            >
                                                {contractId}
                                            </button>
                                            {suffix && <div className="text-xs text-gray-500 italic mt-0.5">({suffix})</div>}
                                        </div>
                                    ) : <span className="font-bold text-blue-600 text-xs">--</span>}
                                </td>
                                <td className="p-2 text-xs text-gray-600 align-top">
                                    {/* Correctly display the installment description if available */}
                                    {item.description || item.notes || (type === 'estimated' ? 'Thanh toán đợt' : 'Thu tiền')}
                                </td>
                                <td className={`p-2 text-right font-mono font-bold align-top ${type === 'estimated' ? 'text-blue-500' : 'text-green-600'}`}>
                                    {(item.totalAmount || item.amount).toLocaleString('vi-VN')} đ
                                </td>
                                {type === 'estimated' && (
                                    <td className="p-2 text-center align-top">
                                        <span className={`text-[10px] px-2 py-0.5 rounded ${item.remainingAmount > 0 ? 'bg-yellow-100 text-yellow-800' : 'bg-green-100 text-green-800'}`}>
                                            {item.remainingAmount > 0 ? 'Còn nợ' : 'Đủ'}
                                        </span>
                                    </td>
                                )}
                            </tr>
                        )
                    })}
                    {list.length === 0 && (
                        <tr><td colSpan={5} className="p-4 text-center text-gray-400 italic">Không có dữ liệu.</td></tr>
                    )}
                </tbody>
            </table>
        </div>
    )
};

const ExpenseDetailTable: React.FC<{ list: any[], type: 'incurred' | 'paid', onViewContract?: (id: string) => void }> = ({ list, type, onViewContract }) => (
    <div className="overflow-auto max-h-[60vh]">
        <table className="w-full text-sm text-left">
            <thead className="bg-gray-50 dark:bg-gray-800 sticky top-0 z-10">
                <tr>
                    <th className="p-2 border-b">Ngày {type === 'incurred' ? 'tạo phiếu' : 'thanh toán'}</th>
                    <th className="p-2 border-b">Hạng mục</th>
                    <th className="p-2 border-b">Nội dung / Nguồn gốc</th>
                    <th className="p-2 border-b text-right">Số tiền</th>
                    {type === 'paid' && <th className="p-2 border-b text-center">Hình thức</th>}
                    {type === 'incurred' && <th className="p-2 border-b text-center">Trạng thái</th>}
                </tr>
            </thead>
            <tbody>
                {list.map((item, idx) => {
                    const date = item.date;
                    const amount = type === 'incurred' ? item.totalAmount : item.amount;
                    const contractId = item.sourceRefId || item.contractId;
                    const description = item.description || item.notes;

                    return (
                        <tr key={item.id || idx} className="border-b border-gray-100 hover:bg-gray-50 dark:border-gray-700 dark:hover:bg-gray-800/50">
                            <td className="p-2 text-gray-500 text-xs">
                                {new Date(date).toLocaleDateString('vi-VN')}
                            </td>
                            <td className="p-2">
                                <span className="bg-gray-100 dark:bg-gray-700 px-2 py-0.5 rounded text-[10px] uppercase font-bold text-gray-600 dark:text-gray-300">
                                    {item.category || 'Chi phí'}
                                </span>
                            </td>
                            <td className="p-2 text-xs text-gray-600">
                                <p className="font-semibold text-app-primary">{description}</p>
                                {contractId && contractId.includes('.') && (
                                    <button
                                        onClick={() => onViewContract && onViewContract(contractId)}
                                        className="text-[10px] text-blue-500 hover:underline cursor-pointer"
                                    >
                                        HĐ: {contractId}
                                    </button>
                                )}
                            </td>
                            <td className={`p-2 text-right font-mono font-bold ${type === 'incurred' ? 'text-orange-600' : 'text-red-600'}`}>
                                {amount.toLocaleString('vi-VN')} đ
                            </td>
                            {type === 'paid' && (
                                <td className="p-2 text-center text-[10px] text-gray-500">
                                    {item.method || 'Tiền mặt'}
                                </td>
                            )}
                            {type === 'incurred' && (
                                <td className="p-2 text-center">
                                    <span className={`text-[10px] px-2 py-0.5 rounded ${item.remainingAmount > 0 ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>
                                        {item.remainingAmount > 0 ? `Nợ ${item.remainingAmount.toLocaleString()}` : 'Đã trả đủ'}
                                    </span>
                                </td>
                            )}
                        </tr>
                    )
                })}
                {list.length === 0 && (
                    <tr><td colSpan={6} className="p-4 text-center text-gray-400 italic">Không có dữ liệu.</td></tr>
                )}
            </tbody>
        </table>
    </div>
);


export const FinancialDetailContent: React.FC<FinancialDetailContentProps> = ({ type, kpis, revenueDetails, expenseDetails, onViewContract, onViewPO, currentDate }) => {
    const [revenueTab, setRevenueTab] = useState<'actual' | 'estimated'>('actual');
    const [expenseTab, setExpenseTab] = useState<'paid' | 'incurred'>('paid');

    if (!type || !kpis) return null;

    if (type === 'revenue' && revenueDetails) {
        return (
            <div>
                <div className="flex border-b border-app mb-4">
                    <button
                        onClick={() => setRevenueTab('actual')}
                        className={`flex-1 py-2 text-sm font-bold border-b-2 transition-colors ${revenueTab === 'actual' ? 'border-green-500 text-green-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
                    >
                        Thu Thực Tế (Cash In)
                    </button>
                    <button
                        onClick={() => setRevenueTab('estimated')}
                        className={`flex-1 py-2 text-sm font-bold border-b-2 transition-colors ${revenueTab === 'estimated' ? 'border-blue-500 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
                    >
                        Doanh Thu Dự Kiến (Sales)
                    </button>
                </div>
                <RevenueDetailTable
                    list={revenueTab === 'actual' ? revenueDetails.actual : revenueDetails.estimated}
                    type={revenueTab}
                    onViewContract={onViewContract}
                />
            </div>
        );
    }

    if (type === 'cost_breakdown' && expenseDetails) {
        return (
            <div className="space-y-6">
                <div className="flex border-b border-app mb-4">
                    <button
                        onClick={() => setExpenseTab('paid')}
                        className={`flex-1 py-2 text-sm font-bold border-b-2 transition-colors ${expenseTab === 'paid' ? 'border-red-500 text-red-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
                    >
                        Thực Chi (Dòng tiền ra)
                    </button>
                    <button
                        onClick={() => setExpenseTab('incurred')}
                        className={`flex-1 py-2 text-sm font-bold border-b-2 transition-colors ${expenseTab === 'incurred' ? 'border-orange-500 text-orange-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
                    >
                        Chi Phí Phát Sinh (Hóa đơn/Lương/PO)
                    </button>
                </div>

                {expenseTab === 'paid' && (
                    <>
                        <div className="pt-2">
                            <h5 className="font-bold text-sm text-gray-500 mb-3 uppercase">Danh sách giao dịch chi tiết</h5>
                            <ActualExpenseList
                                onViewContract={onViewContract || (() => { })}
                                onViewPO={onViewPO} // Pass it down
                                limitToMonth={currentDate}
                            />
                        </div>
                    </>
                )}

                {expenseTab === 'incurred' && (
                    <>
                        <div className="p-4 bg-orange-50 dark:bg-orange-900/20 rounded-lg border border-orange-100 dark:border-orange-800 mb-4">
                            <p className="text-sm text-orange-800 dark:text-orange-200">
                                <strong>Phát sinh</strong> bao gồm tất cả các khoản chi phí được ghi nhận trong tháng (Hóa đơn mua hàng, Lương nhân viên, Chi phí cố định...), bất kể đã thanh toán hay chưa.
                            </p>
                            <p className="text-lg font-bold text-orange-700 dark:text-orange-300 mt-1">
                                Tổng giá trị: {kpis.totalIncurredCostsThisMonth.toLocaleString('vi-VN')} đ
                            </p>
                        </div>
                        <ExpenseDetailTable
                            list={expenseDetails.incurred}
                            type={expenseTab}
                            onViewContract={onViewContract}
                        />
                    </>
                )}
            </div>
        );
    }

    if (type === 'cash_flow') {
        return (
            <DetailTable
                items={[
                    { label: 'Tổng Thu (Vào)', value: kpis.actualRevenueThisMonth },
                    { label: 'Tổng Chi (Ra)', value: -kpis.totalCostsThisMonth },
                ]}
                footer={{ label: 'Lợi nhuận thực tế (Trong kỳ)', value: kpis.actualProfitThisMonth }}
            />
        );
    }

    if (type === 'balance') {
        return (
            <DetailTable
                items={[
                    { label: 'Số dư Đầu kỳ', value: kpis.openingBalance },
                    { label: 'Lợi nhuận thực tế (Trong kỳ)', value: kpis.actualProfitThisMonth },
                    { label: 'Tổng tiền đã rút (Lợi nhuận)', value: -kpis.withdrawalsThisMonth },
                ]}
                footer={{ label: 'Số dư Cuối kỳ (Thực tế)', value: kpis.closingBalance }}
            />
        );
    }

    return null;
};
