
import React, { useState, useMemo } from 'react';
import { ContractProfitabilityData } from '../useFinancialData'; 
import { useContractProfitability } from '../hooks/useContractProfitability'; 
import { XMarkIcon } from '../../contracts/components/shared/Icons';
import { useContracts } from '../../../contexts/AppContext';
import { formatContractDisplayId } from '../../../utils/textUtils';

const DetailSection: React.FC<{ title: string; children: React.ReactNode; className?: string }> = ({ title, children, className }) => (
    <div className={`p-4 bg-gray-50 dark:bg-gray-800/50 rounded-lg border border-app ${className}`}>
        <h4 className="font-bold text-sm text-app-primary mb-3 border-b border-app pb-2 uppercase tracking-wide">{title}</h4>
        <div className="space-y-2">
            {children}
        </div>
    </div>
);

const TotalStatCard: React.FC<{ label: string; value: string | React.ReactNode; colorClass: string }> = ({ label, value, colorClass }) => (
    <div className={`p-4 bg-app-card rounded-lg shadow border-l-4 ${colorClass}`}>
        <p className="text-sm text-app-secondary">{label}</p>
        <p className="text-2xl font-bold text-app-primary">{value}</p>
    </div>
);

const ContractFinancialDetailModal: React.FC<{ 
    data: ContractProfitabilityData; 
    onClose: () => void;
    onViewContract: (id: string) => void;
}> = ({ data, onClose, onViewContract }) => {
    // We need contract details to get the suffix.
    const { contracts } = useContracts();
    const contract = contracts.find(c => c.id === data.contractId);

    const groupedRevenue = useMemo(() => {
        const groups: Record<string, typeof data.revenueBreakdown> = {};
        const groupOrder = ['Hạng mục chính', 'Sản phẩm ảnh & Hậu kỳ', 'Chụp ảnh Ngày tổ chức', 'Makeup & Làm tóc', 'Thuê thêm Trang phục', 'Phụ phí & Dịch vụ khác', 'Điều chỉnh giá', 'Phát sinh Trả đồ (Cọc & Phạt)', 'Giảm giá & Điều chỉnh'];
        data.revenueBreakdown.forEach(item => {
            const groupName = item.group || 'Khác';
            if (!groups[groupName]) groups[groupName] = [];
            groups[groupName].push(item);
        });
        return Object.entries(groups).sort((a, b) => {
            const idxA = groupOrder.indexOf(a[0]);
            const idxB = groupOrder.indexOf(b[0]);
            if (idxA === -1 && idxB === -1) return a[0].localeCompare(b[0]);
            if (idxA === -1) return 1;
            if (idxB === -1) return -1;
            return idxA - idxB;
        });
    }, [data.revenueBreakdown]);

    return (
        <div className="fixed inset-0 bg-black bg-opacity-70 z-[100] flex justify-center items-center p-4" onClick={onClose}>
            <div className="bg-app-card rounded-xl shadow-2xl w-full max-w-5xl max-h-[90vh] flex flex-col overflow-hidden" onClick={e => e.stopPropagation()}>
                <div className="p-5 border-b border-app flex justify-between items-center bg-gray-100 dark:bg-gray-800">
                    <div>
                        <h3 className="text-xl font-bold text-app-primary flex items-center gap-2">
                            Chi tiết Lợi nhuận Hợp đồng
                            <button 
                                onClick={() => onViewContract(data.contractId)}
                                className="text-sm font-bold text-blue-600 bg-white dark:bg-gray-700 px-2 py-1 rounded border border-blue-200 hover:underline hover:bg-blue-50"
                                title="Mở chi tiết hợp đồng"
                            >
                                {formatContractDisplayId(contract, data.contractId)}
                            </button>
                        </h3>
                        <p className="text-sm text-app-secondary mt-1">Khách hàng: <strong>{data.customerName}</strong></p>
                    </div>
                    <button onClick={onClose} className="p-2 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-full transition-colors"><XMarkIcon className="h-6 w-6 text-gray-500" /></button>
                </div>
                <div className="p-6 overflow-y-auto bg-white dark:bg-gray-900">
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        <DetailSection title="1. Chi tiết Doanh thu" className="border-blue-200 bg-blue-50/50">
                            <div className="space-y-4">
                                {groupedRevenue.map(([groupName, items]) => (
                                    <div key={groupName}>
                                        <p className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-1">{groupName}</p>
                                        <div className="pl-2 border-l-2 border-blue-200 space-y-1">
                                            {items.map((line, i) => (
                                                <div key={i} className="flex justify-between text-sm">
                                                    <span className={`pr-4 ${line.type === 'combo' ? 'font-bold text-gray-800 dark:text-gray-200' : 'text-gray-600 dark:text-gray-400'}`}>{line.description}</span>
                                                    <span className={`font-mono whitespace-nowrap ${line.amount < 0 ? 'text-red-500' : line.type === 'compensation_in' ? 'text-green-600 font-bold' : 'text-blue-600'}`}>{line.amount < 0 ? '- ' : '+'}{Math.abs(line.amount).toLocaleString('vi-VN')} đ</span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                ))}
                            </div>
                            <div className="flex justify-between text-base font-bold border-t-2 border-blue-200 mt-4 pt-2"><span className="text-blue-800">Tổng Doanh Thu (Sau CK)</span><span className="font-mono text-blue-700">{data.revenue.toLocaleString('vi-VN')} đ</span></div>
                        </DetailSection>
                        <DetailSection title="2. Chi tiết Lương Nhân sự" className="border-yellow-200 bg-yellow-50/50">
                             <table className="w-full text-sm">
                                <thead className="border-b border-gray-300"><tr className="text-left text-gray-500"><th className="py-1 font-medium">Nhóm / Hạng mục</th><th className="py-1 text-right font-medium">Dự kiến (Max)</th><th className="py-1 text-right font-medium">Thực tế</th></tr></thead>
                                <tbody>
                                    {data.salaryComparison.map((roleGroup) => (
                                        <React.Fragment key={roleGroup.role}>
                                            <tr className="font-bold text-gray-800 dark:text-white bg-white/50">
                                                <td className="py-1.5 pt-3">{roleGroup.role}</td>
                                                <td className="py-1.5 pt-3 text-right text-gray-400">{roleGroup.estimated.toLocaleString('vi-VN')}</td>
                                                <td className={`py-1.5 pt-3 text-right ${roleGroup.actual !== roleGroup.estimated ? 'text-red-500' : 'text-green-600'}`}>{roleGroup.actual.toLocaleString('vi-VN')}</td>
                                            </tr>
                                            {roleGroup.details.map((detail, idx) => (
                                                <tr key={`${roleGroup.role}-${idx}`} className="border-b border-dashed border-gray-200 last:border-0">
                                                    <td className="py-1 pl-2 text-gray-600 dark:text-gray-400 text-xs">- {detail.item}{detail.note && <span className="text-orange-500 italic ml-1">({detail.note})</span>}</td>
                                                    <td className="py-1 text-right font-mono text-gray-400 text-xs">{detail.estimated > 0 ? detail.estimated.toLocaleString('vi-VN') : '-'}</td>
                                                    <td className={`py-1 text-right font-mono text-xs ${detail.actual !== detail.estimated ? 'text-red-500 font-bold' : 'text-gray-800 dark:text-gray-300'}`}>{detail.actual > 0 ? detail.actual.toLocaleString('vi-VN') : '-'}</td>
                                                </tr>
                                            ))}
                                        </React.Fragment>
                                    ))}
                                </tbody>
                                <tfoot><tr className="border-t-2 border-yellow-200 font-bold text-base"><td className="pt-2 text-yellow-800">Tổng Lương</td><td className="pt-2 text-right text-gray-400 text-sm">{data.totalSalaryEstimated.toLocaleString('vi-VN')} đ</td><td className="pt-2 text-right text-red-600">{data.totalSalaryActual.toLocaleString('vi-VN')} đ</td></tr></tfoot>
                            </table>
                        </DetailSection>
                         <DetailSection title="3. Chi phí In ấn" className="border-purple-200 bg-purple-50/50">
                            {data.printBreakdown.length > 0 ? data.printBreakdown.map((line, i) => (
                                <div key={i} className="flex justify-between text-sm py-1 border-b border-dashed border-gray-200 last:border-0"><span className="pr-2 text-gray-600 dark:text-gray-400">{line.quantity} x {line.name}</span><span className="font-mono whitespace-nowrap text-purple-600">{line.totalCost.toLocaleString('vi-VN')} đ</span></div>
                            )) : <p className="text-sm italic text-gray-400">Không có chi phí in.</p>}
                            <div className="flex justify-between text-base font-bold border-t-2 border-purple-200 mt-2 pt-2"><span className="text-purple-800">Tổng Chi Phí In</span><span className="font-mono text-purple-700">{data.printCost.toLocaleString('vi-VN')} đ</span></div>
                        </DetailSection>
                        <DetailSection title="4. Chi phí Khác & Hoàn tiền" className="border-red-200 bg-red-50/50">
                            {data.otherExpenseBreakdown.length > 0 ? data.otherExpenseBreakdown.map((line, i) => (
                                <div key={i} className={`flex justify-between text-sm py-1 border-b border-dashed border-gray-200 last:border-0 ${line.type === 'compensation_out' ? 'bg-red-100 p-1 rounded font-bold' : ''}`}><span className={`pr-2 ${line.type === 'compensation_out' ? 'text-red-700' : 'text-gray-600'}`}>{line.description}</span><span className="font-mono whitespace-nowrap text-red-600">{line.amount.toLocaleString('vi-VN')} đ</span></div>
                            )) : <p className="text-sm italic text-gray-400">Không có chi phí khác.</p>}
                            <div className="flex justify-between text-base font-bold border-t-2 border-red-200 mt-2 pt-2"><span className="text-red-800">Tổng Chi Khác</span><span className="font-mono text-red-700">{(data.otherExpenseCost + data.compensationCost).toLocaleString('vi-VN')} đ</span></div>
                        </DetailSection>
                    </div>
                </div>
                <div className="p-4 bg-gray-100 dark:bg-gray-800 border-t border-app flex justify-between items-center">
                    <div className="text-sm text-gray-500">
                        Trạng thái: <span className="font-semibold text-gray-700 dark:text-gray-300">{data.status}</span>
                        <span className="mx-2">|</span>
                        Tiến độ: <span className="font-semibold text-blue-600">{data.productStatus}</span>
                    </div>
                    <div className="flex items-center gap-6"><div className="text-right"><p className="text-xs text-gray-500 uppercase font-bold">Tỷ suất lợi nhuận</p><p className={`text-xl font-bold ${data.profitMargin > 20 ? 'text-green-600' : 'text-yellow-600'}`}>{data.profitMargin.toFixed(1)}%</p></div><div className="text-right bg-white dark:bg-gray-700 px-4 py-2 rounded-lg border border-app shadow-sm"><p className="text-xs text-gray-500 uppercase font-bold">Lợi nhuận ròng</p><p className={`text-2xl font-bold ${data.profit > 0 ? 'text-green-600' : 'text-red-600'}`}>{data.profit.toLocaleString('vi-VN')} đ</p></div></div>
                </div>
            </div>
        </div>
    );
};

const ContractProfitability: React.FC<{ onViewContract: (id: string) => void }> = ({ onViewContract }) => {
    // Call the new hook
    const contractProfitability = useContractProfitability();
    const { contracts } = useContracts();
    
    const [filters, setFilters] = useState({ startDate: '', endDate: '', status: 'all' });
    const [selectedContract, setSelectedContract] = useState<ContractProfitabilityData | null>(null);

    const handleFilterChange = (filterName: keyof typeof filters, value: string) => {
        setFilters(prev => ({ ...prev, [filterName]: value }));
    };

    const filteredData = useMemo(() => {
        return contractProfitability.filter(item => {
            const itemDate = new Date(item.completionDate);
            if (filters.startDate && itemDate < new Date(filters.startDate)) return false;
            if (filters.endDate && itemDate > new Date(filters.endDate)) return false;
            if (filters.status !== 'all' && item.status !== filters.status) return false;
            return true;
        });
    }, [contractProfitability, filters]);

    const totals = useMemo(() => {
        return filteredData.reduce((acc, item) => {
            acc.revenue += item.revenue;
            acc.comboRevenue += item.comboRevenue; // Track total combo revenue
            acc.incurredRevenue += item.incurredRevenue; // Track total incurred revenue
            acc.salaryCost += item.totalSalaryActual; 
            acc.printCost += item.printCost;
            acc.otherExpenseCost += item.otherExpenseCost;
            acc.compensationCost += item.compensationCost;
            acc.totalCost += (item.totalSalaryActual + item.printCost + item.otherExpenseCost + item.compensationCost);
            acc.profit += item.profit;
            return acc;
        }, { revenue: 0, comboRevenue: 0, incurredRevenue: 0, salaryCost: 0, printCost: 0, otherExpenseCost: 0, compensationCost: 0, totalCost: 0, profit: 0 });
    }, [filteredData]);

    const averageProfitMargin = useMemo(() => {
        if (totals.revenue === 0) return 0;
        return (totals.profit / totals.revenue) * 100;
    }, [totals]);
    
    const inputClass = "block w-full rounded-md border-app bg-app-card shadow-sm focus:border-[var(--color-accent-500)] focus:ring-[var(--color-accent-500)] sm:text-sm p-2 text-app-primary";

    return (
        <div className="space-y-6">
            {selectedContract && <ContractFinancialDetailModal data={selectedContract} onClose={() => setSelectedContract(null)} onViewContract={onViewContract} />}
            <h3 className="text-xl font-semibold text-app-primary">Báo cáo Lợi nhuận theo Hợp đồng</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-4 gap-4">
                <TotalStatCard label="Tổng Doanh thu" value={`${(totals.revenue / 1000000).toFixed(1)} tr`} colorClass="border-blue-500" />
                <TotalStatCard label="Tổng Chi phí" value={`${(totals.totalCost / 1000000).toFixed(1)} tr`} colorClass="border-red-500" />
                <TotalStatCard label="Tổng Lợi nhuận" value={`${(totals.profit / 1000000).toFixed(1)} tr`} colorClass={totals.profit >= 0 ? "border-green-500" : "border-red-500"} />
                <TotalStatCard label="Tỷ suất LN TB" value={<>{averageProfitMargin.toFixed(1)}<span className="text-base">%</span></>} colorClass={averageProfitMargin > 20 ? "border-green-500" : "border-yellow-500"} />
            </div>
            
             <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-4 gap-4">
                <div className="p-3 bg-white dark:bg-gray-800 rounded border border-gray-200 dark:border-gray-700">
                    <p className="text-xs text-gray-500 uppercase">Lương SP</p>
                    <p className="font-bold text-yellow-600">{(totals.salaryCost / 1000000).toFixed(1)} tr</p>
                </div>
                 <div className="p-3 bg-white dark:bg-gray-800 rounded border border-gray-200 dark:border-gray-700">
                    <p className="text-xs text-gray-500 uppercase">CP In ấn</p>
                    <p className="font-bold text-purple-600">{(totals.printCost / 1000000).toFixed(1)} tr</p>
                </div>
                 <div className="p-3 bg-white dark:bg-gray-800 rounded border border-gray-200 dark:border-gray-700">
                    <p className="text-xs text-gray-500 uppercase">CP Khác</p>
                    <p className="font-bold text-orange-500">{(totals.otherExpenseCost / 1000000).toFixed(1)} tr</p>
                </div>
                 <div className="p-3 bg-white dark:bg-gray-800 rounded border border-gray-200 dark:border-gray-700">
                    <p className="text-xs text-gray-500 uppercase">Hoàn/Đền</p>
                    <p className="font-bold text-red-600">{(totals.compensationCost / 1000000).toFixed(1)} tr</p>
                </div>
            </div>
            
            <div className="bg-app-card p-4 rounded-lg border border-app">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="md:col-span-2">
                        <label className="text-sm font-medium text-app-secondary mb-1">Khoảng thời gian (ngày hoàn thành)</label>
                        <div className="flex items-center space-x-2">
                            <input type="date" value={filters.startDate} onChange={e => handleFilterChange('startDate', e.target.value)} className={inputClass} />
                            <span>-</span>
                            <input type="date" value={filters.endDate} onChange={e => handleFilterChange('endDate', e.target.value)} className={inputClass} />
                        </div>
                    </div>
                    <div>
                        <label className="text-sm font-medium text-app-secondary mb-1">Trạng thái Hợp đồng</label>
                        <select value={filters.status} onChange={e => handleFilterChange('status', e.target.value)} className={inputClass}>
                            <option value="all">Tất cả</option>
                            <option value="Hoàn thành">Hoàn thành</option>
                            <option value="Đang thực hiện">Đang thực hiện</option>
                            <option value="Đã hủy">Đã hủy</option>
                        </select>
                    </div>
                </div>
            </div>

            <div className="overflow-x-auto border border-app rounded-lg shadow-sm">
                <table className="w-full text-sm text-left text-app-secondary">
                    <thead className="text-xs uppercase bg-app-bg/50">
                        <tr>
                            <th className="px-4 py-3">Mã HĐ</th>
                            <th className="px-4 py-3">Khách hàng</th>
                            <th className="px-4 py-3">Tiến trình</th>
                            
                            {/* Updated Columns */}
                            <th className="px-4 py-3 text-right text-blue-700 bg-blue-50/50">DT Gói</th>
                            <th className="px-4 py-3 text-right text-orange-700 bg-orange-50/50">DT P.Sinh</th>
                            <th className="px-4 py-3 text-right font-bold">Tổng DT</th>

                            <th className="px-4 py-3 text-right">CP Lương</th>
                            <th className="px-4 py-3 text-right">CP In</th>
                            <th className="px-4 py-3 text-right font-bold text-red-600 bg-red-50 dark:bg-red-900/10">Tổng CP</th>
                            <th className="px-4 py-3 text-right">Lợi nhuận</th>
                            <th className="px-4 py-3 text-right">Tỷ suất (%)</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-app">
                        {filteredData.map(item => {
                            const itemTotalCost = item.totalSalaryActual + item.printCost + item.otherExpenseCost + item.compensationCost;
                            const contract = contracts.find(c => c.id === item.contractId);
                            
                            return (
                                <tr key={item.contractId} className="hover:bg-app-hover cursor-pointer transition-colors" onClick={() => setSelectedContract(item)}>
                                    <td className="px-4 py-3">
                                        <button onClick={(e) => { e.stopPropagation(); onViewContract(item.contractId); }} className="font-mono font-semibold text-blue-600 hover:underline">
                                            {formatContractDisplayId(contract, item.contractId)}
                                        </button>
                                    </td>
                                    <td className="px-4 py-3 font-medium text-app-primary">{item.customerName}</td>
                                    <td className="px-4 py-3">
                                        <div className="flex flex-col">
                                            <span className={`text-xs font-bold ${item.status === 'Hoàn thành' ? 'text-green-600' : 'text-blue-500'}`}>{item.status}</span>
                                            <span className="text-[10px] text-gray-500">{item.productStatus}</span>
                                        </div>
                                    </td>
                                    
                                    {/* Split Revenue Display */}
                                    <td className="px-4 py-3 text-right font-mono text-blue-600 bg-blue-50/30">{item.comboRevenue.toLocaleString('vi-VN')}</td>
                                    <td className="px-4 py-3 text-right font-mono text-orange-600 bg-orange-50/30">{item.incurredRevenue.toLocaleString('vi-VN')}</td>
                                    <td className="px-4 py-3 text-right font-mono font-bold text-app-primary">{item.revenue.toLocaleString('vi-VN')}</td>

                                    <td className="px-4 py-3 text-right font-mono text-red-500">{item.totalSalaryActual.toLocaleString('vi-VN')}</td>
                                    <td className="px-4 py-3 text-right font-mono text-red-500">{item.printCost.toLocaleString('vi-VN')}</td>
                                    <td className="px-4 py-3 text-right font-mono text-red-600 font-bold bg-red-50/50 dark:bg-red-900/10">{itemTotalCost.toLocaleString('vi-VN')}</td>
                                    <td className={`px-4 py-3 text-right font-mono font-bold text-lg ${item.profit > 0 ? 'text-green-600' : 'text-red-600'}`}>{item.profit.toLocaleString('vi-VN')}</td>
                                    <td className={`px-4 py-3 text-right font-mono font-semibold ${item.profitMargin > 20 ? 'text-green-600' : 'text-yellow-600'}`}>{item.profitMargin.toFixed(1)}%</td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
                 {filteredData.length === 0 && <p className="text-center p-8 italic text-gray-500">Không có dữ liệu lợi nhuận nào khớp với bộ lọc.</p>}
            </div>
        </div>
    );
};

export default ContractProfitability;
